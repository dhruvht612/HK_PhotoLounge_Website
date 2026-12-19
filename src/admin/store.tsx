import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  initialContent, initialSettings, mockActivities, mockBookings, mockClients, mockGalleries,
  mockInquiries, mockInvoices, mockNotifications, mockSelections,
} from './data/mock';
import type { Activity, Booking, Client, DB, Gallery, Inquiry, Invoice } from './data/types';
import { id, nowISO, todayISO } from './lib/format';

type Collection = 'clients' | 'galleries' | 'bookings' | 'selections' | 'invoices' | 'inquiries' | 'notifications';
type Item<K extends Collection> = DB[K][number];

/**
 * Derived fields, recomputed after every change so nothing can drift:
 * client id lists, the client name copied onto bookings, and date-driven statuses.
 */
export function relink(db: DB): DB {
  const today = todayISO();
  const ids = (rows: { id: string; clientId: string }[], clientId: string) => rows.filter((r) => r.clientId === clientId).map((r) => r.id);
  const names = new Map(db.clients.map((c) => [c.id, c.name]));
  return {
    ...db,
    clients: db.clients.map((c) => ({ ...c, galleryIds: ids(db.galleries, c.id), bookingIds: ids(db.bookings, c.id), invoiceIds: ids(db.invoices, c.id) })),
    bookings: db.bookings.map((b) => ({ ...b, clientName: names.get(b.clientId) ?? b.clientName })),
    invoices: db.invoices.map((i) =>
      i.status === 'Pending' && i.dueDate < today ? { ...i, status: 'Overdue' } : i.status === 'Overdue' && i.dueDate >= today ? { ...i, status: 'Pending' } : i,
    ),
    galleries: db.galleries.map((g) =>
      g.status === 'Published' && g.expirationDate && g.expirationDate < today
        ? { ...g, status: 'Expired' }
        : g.status === 'Expired' && (!g.expirationDate || g.expirationDate >= today)
          ? { ...g, status: 'Published' }
          : g,
    ),
  };
}

export const seed = (): DB =>
  relink({
    clients: mockClients, galleries: mockGalleries, bookings: mockBookings, selections: mockSelections,
    invoices: mockInvoices, inquiries: mockInquiries, activities: mockActivities, notifications: mockNotifications,
    content: initialContent, contentDraft: initialContent, settings: initialSettings,
  });

/** Deleting a client takes everything that belongs to them with it. */
export const withoutClient = (db: DB, clientId: string): DB => ({
  ...db,
  clients: db.clients.filter((c) => c.id !== clientId),
  galleries: db.galleries.filter((x) => x.clientId !== clientId),
  bookings: db.bookings.filter((x) => x.clientId !== clientId),
  selections: db.selections.filter((x) => x.clientId !== clientId),
  invoices: db.invoices.filter((x) => x.clientId !== clientId),
});

export const withoutGallery = (db: DB, galleryId: string): DB => ({
  ...db,
  galleries: db.galleries.filter((g) => g.id !== galleryId),
  selections: db.selections.filter((s) => s.galleryId !== galleryId),
});

export interface Toast { id: string; text: string; tone: 'ok' | 'error' }
export interface ConfirmRequest { title: string; body: ReactNode; action: string; onConfirm: () => void }
export type FormRequest =
  | { type: 'client'; item?: Client; preset?: Partial<Client>; onSaved?: (c: Client) => void }
  | { type: 'gallery'; item?: Gallery; preset?: Partial<Gallery> }
  | { type: 'booking'; item?: Booking; preset?: Partial<Booking>; onSaved?: (b: Booking) => void }
  | { type: 'invoice'; item?: Invoice; preset?: Partial<Invoice> }
  | { type: 'inquiry'; item?: Inquiry };

interface Ctx {
  db: DB;
  update: (fn: (db: DB) => DB) => void;
  add: <K extends Collection>(key: K, item: Item<K>) => void;
  patch: <K extends Collection>(key: K, itemId: string, changes: Partial<Item<K>>) => void;
  remove: (key: Collection, itemId: string) => void;
  log: (type: Activity['type'], text: string, meta?: string) => void;
  toasts: Toast[];
  toast: (text: string, tone?: Toast['tone']) => void;
  dismiss: (toastId: string) => void;
  confirming: ConfirmRequest | null;
  confirm: (c: ConfirmRequest | null) => void;
  form: FormRequest | null;
  openForm: (f: FormRequest | null) => void;
}

const AdminContext = createContext<Ctx | null>(null);

export function useAdmin(): Ctx {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used inside AdminProvider');
  return ctx;
}

/** In-memory demo store. A browser refresh restores the sample data. */
export function AdminProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>(seed);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confirming, confirm] = useState<ConfirmRequest | null>(null);
  const [form, openForm] = useState<FormRequest | null>(null);
  const timers = useRef(new Map<string, number>());

  const update = useCallback((fn: (d: DB) => DB) => setDb((d) => relink(fn(d))), []);

  const dismiss = useCallback((toastId: string) => {
    window.clearTimeout(timers.current.get(toastId));
    timers.current.delete(toastId);
    setToasts((t) => t.filter((x) => x.id !== toastId));
  }, []);

  const toast = useCallback((text: string, tone: Toast['tone'] = 'ok') => {
    const toastId = id('t');
    setToasts((t) => [...t.slice(-2), { id: toastId, text, tone }]);
    timers.current.set(toastId, window.setTimeout(() => dismiss(toastId), 5000));
  }, [dismiss]);

  const actions = useMemo(() => ({
    add: <K extends Collection>(key: K, item: Item<K>) => update((d) => ({ ...d, [key]: [item, ...d[key]] })),
    patch: <K extends Collection>(key: K, itemId: string, changes: Partial<Item<K>>) =>
      update((d) => ({ ...d, [key]: d[key].map((x) => (x.id === itemId ? { ...x, ...changes } : x)) })),
    remove: (key: Collection, itemId: string) => update((d) => ({ ...d, [key]: (d[key] as { id: string }[]).filter((x) => x.id !== itemId) })),
    log: (type: Activity['type'], text: string, meta = '') =>
      update((d) => ({ ...d, activities: [{ id: id('a'), type, text, meta, date: nowISO() }, ...d.activities] })),
  }), [update]);

  const value = useMemo<Ctx>(
    () => ({ db, update, ...actions, toasts, toast, dismiss, confirming, confirm, form, openForm }),
    [db, update, actions, toasts, toast, dismiss, confirming, form],
  );
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}
