import { createContext, useContext, useId, useLayoutEffect, useRef, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { I, type IconName } from "../admin/icons";
import type { Load, Row } from "../lib/supabase";

export { I };

interface PortalCtx {
  user: User;
  profile: Row<"profiles">;
  avatar: string;
  notes: Row<"notifications">[];
  /** Goes up when something changes on the studio's side. Use it as a useLoad dependency. */
  news: number;
  refreshProfile: () => void;
  say: (text: string, tone?: "ok" | "error") => void;
}
export const PortalContext = createContext<PortalCtx | null>(null);
export const usePortal = () => useContext(PortalContext)!;

export function Head({ title, lede, back, children }: { title: string; lede?: ReactNode; back?: { href: string; label: string }; children?: ReactNode }) {
  return (
    <header className="ptl-head">
      <div>
        {back && <a className="ptl-back" href={back.href}><I.chevronLeft size={16} /> {back.label}</a>}
        <h1>{title}</h1>
        {lede && <p>{lede}</p>}
      </div>
      {children && <div className="ptl-head__actions">{children}</div>}
    </header>
  );
}

/** Loading, failed or ready, the same way on every page. */
export function Show<T>({ from, children, loading }: { from: Load<T>; children: (data: T) => ReactNode; loading?: ReactNode }) {
  if (from.data !== undefined) return <>{children(from.data)}</>;
  if (from.error) {
    return (
      <div className="ptl-empty" role="alert">
        <h2>This did not load</h2>
        <p>{from.error}</p>
        <button type="button" className="btn btn--ghost" onClick={from.reload}>Try again</button>
      </div>
    );
  }
  return <div role="status">{loading ?? <div className="ptl-wait" />}<span className="sr-only">Loading</span></div>;
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="ptl-empty">
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

/** Native dialog: the browser keeps focus inside and returns it afterwards. */
export function Dialog({ title, onClose, children, className = "" }: { title: string; onClose: () => void; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useLayoutEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} className={`ptl-dialog ${className}`} aria-labelledby={id} onCancel={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); onClose(); } }}>
      <div className="ptl-dialog__bar">
        <h2 id={id}>{title}</h2>
        <button type="button" className="ptl-icon" aria-label="Close" onClick={onClose}><I.close /></button>
      </div>
      {children}
    </dialog>
  );
}

export const BOOKING_STATUS: Record<string, string> = { confirmed: "Confirmed", completed: "Completed", cancelled: "Cancelled", rescheduled: "Rescheduled" };
export const SELECTION_STATUS: Record<string, string> = { draft: "Choosing", submitted: "Submitted", in_review: "In review", approved: "Approved", completed: "Completed" };

export const Status = ({ is, label }: { is: string; label: string }) => <span className={`ptl-status is-${is}`}>{label}</span>;

export function IconButton({ icon, label, on, ...rest }: { icon: IconName; label: string; on?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const Icon = I[icon];
  return <button type="button" className={`ptl-icon ${on ? "is-on" : ""}`} aria-label={label} aria-pressed={on} title={label} {...rest}><Icon /></button>;
}
