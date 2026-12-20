import { createContext, useContext, type ReactNode } from 'react';
import { explain, type Load, type Row } from '../../lib/supabase';
import { useAdmin } from '../store';
import { Button, Empty } from '../ui';

interface Live {
  notes: Row<'notifications'>[];
  /** Goes up whenever a client does something. Use it as a useLoad dependency. */
  news: number;
}
export const LiveContext = createContext<Live>({ notes: [], news: 0 });
export const useLive = () => useContext(LiveContext);

export const BOOKING = { confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled', rescheduled: 'Rescheduled' } as const;
export const GALLERY = { draft: 'Draft', published: 'Published', archived: 'Archived' } as const;
export const SELECTION = { draft: 'Choosing', submitted: 'Submitted', in_review: 'In review', approved: 'Approved', completed: 'Completed' } as const;

export type Person = Pick<Row<'profiles'>, 'full_name' | 'email'>;
export const nameOf = (p: Person | null) => p?.full_name || p?.email || 'Unknown client';

export function Show<T>({ from, children }: { from: Load<T>; children: (data: T) => ReactNode }) {
  if (from.data !== undefined) return <>{children(from.data)}</>;
  if (from.error) return <Empty icon="info" title="This did not load" action={<Button onClick={from.reload}>Try again</Button>}>{from.error}</Empty>;
  return <p className="adm-lede" role="status">Loading…</p>;
}

/** Runs a change, then says how it went. Resolves to whether it worked. */
export function useDo() {
  const { toast } = useAdmin();
  return async (work: () => Promise<unknown>, done: string) => {
    try {
      await work();
      toast(done);
      return true;
    } catch (e) {
      toast(explain(e), 'error');
      return false;
    }
  };
}
