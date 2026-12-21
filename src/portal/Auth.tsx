import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { checkEmail, checkPhone, Field, useForm } from "../admin/ui";
import { photoUrl } from "../data/photos";
import { SUPABASE_KEY, SUPABASE_URL } from "../lib/config";
import { navigate, useUrl } from "../lib/router";
import { BASE, DEMO, explain, supabase } from "../lib/supabase";
import { safeNext } from "../lib/useSession";

// An expired email link comes back with the reason after the #. Read it once, before anything clears it.
const linkError = new URLSearchParams(window.location.hash.slice(1)).get("error_description");

const expired = linkError && "That link has expired or was already used. Sign in, or ask for a new one.";

export const checkPassword = (v: string) => (v.length >= 8 ? undefined : "Use at least 8 characters.");
const back = (path: string) => window.location.origin + path;

export function AuthPage({ mode }: { mode: "login" | "register" | "forgot" | "reset" }) {
  return (
    <div className="ptl-auth">
      <div className="ptl-auth__photo"><img src={photoUrl("valley-at-dawn.jpg")} alt="" /></div>
      <div className="ptl-auth__side">
        <a className="ptl-brand" href="/">HK Photo Lounge</a>
        <main id="main" tabIndex={-1}>
          {DEMO && <p className="ptl-demo"><strong>Demo</strong><span>Signing in is simulated and no emails are sent.</span> <button type="button" className="ptl-link" onClick={() => supabase.auth.signInWithPassword({ email: "", password: "" })}>Open the sample account</button></p>}
          {mode === "login" && <Login />}
          {mode === "register" && <Register />}
          {mode === "forgot" && <Forgot />}
          {mode === "reset" && <Reset />}
        </main>
      </div>
    </div>
  );
}

/** One button press at a time, with its error shown above the form. */
export function useSend() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const send = async (work: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try { await work(); } catch (e) { setError(explain(e)); } finally { setBusy(false); }
  };
  return { busy, error, send, setError };
}
export const Problem = ({ children }: { children: ReactNode }) => (children ? <p className="ptl-problem" role="alert">{children}</p> : null);

/** Shown only when Google is switched on in Supabase, so nobody meets a button that fails. */
function Google({ next }: { next: string }) {
  const [on, setOn] = useState(false);
  const { error, send } = useSend();
  useEffect(() => {
    if (DEMO) return;
    const stop = new AbortController();
    fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY! }, signal: stop.signal })
      .then((r) => r.json()).then((s) => setOn(!!s.external?.google)).catch(() => {});
    return () => stop.abort();
  }, []);
  if (!on) return null;
  return (
    <>
      <Problem>{error}</Problem>
      <button type="button" className="btn btn--ghost ptl-google" onClick={() => send(async () => {
        const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: back(next) } });
        if (error) throw error;
      })}>
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.5Z"/><path fill="#34A853" d="M12 23.5c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v3A11.5 11.5 0 0 0 12 23.5Z"/><path fill="#FBBC05" d="M5.6 14.2a6.9 6.9 0 0 1 0-4.4v-3H1.8a11.5 11.5 0 0 0 0 10.4l3.8-3Z"/><path fill="#EA4335" d="M12 5.1c1.7 0 3.2.6 4.4 1.7l3.3-3.3A11.5 11.5 0 0 0 1.8 6.8l3.8 3C6.5 7.1 9 5.1 12 5.1Z"/></svg>
        Continue with Google
      </button>
      <p className="ptl-or">or use your email</p>
    </>
  );
}

function Login() {
  const query = useUrl().searchParams;
  const next = safeNext(query.get("next"));
  const { busy, error, send } = useSend();
  const f = useForm({ email: "", password: "" }, (v) => ({ email: checkEmail(v.email), password: v.password ? undefined : "Enter your password." }));
  return (
    <>
      <h1>Sign in</h1>
      <p className="ptl-auth__lede">Your bookings, galleries and messages.</p>
      <Google next={next} />
      <form className="ptl-form" noValidate onSubmit={f.submit((v) => send(async () => {
        const { error } = await supabase.auth.signInWithPassword({ email: v.email.trim(), password: v.password });
        if (error) throw error;
        navigate(next, true);
      }))}>
        <Problem>{error || expired}</Problem>
        <Field label="Email" error={f.errors.email}>{(p) => <input {...p} type="email" autoComplete="email" value={f.values.email} onChange={(e) => f.set("email", e.target.value)} />}</Field>
        <Field label="Password" error={f.errors.password}>{(p) => <input {...p} type="password" autoComplete="current-password" value={f.values.password} onChange={(e) => f.set("password", e.target.value)} />}</Field>
        <button className="btn btn--solid" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
      <p className="ptl-auth__more"><a href={`${BASE}/forgot`}>Forgot your password?</a></p>
      <p className="ptl-auth__more">New here? <a href={`${BASE}/register${query.size ? `?${query}` : ""}`}>Create an account</a></p>
    </>
  );
}

function Register() {
  const query = useUrl().searchParams;
  const next = safeNext(query.get("next"));
  const { busy, error, send } = useSend();
  const [sentTo, setSentTo] = useState("");
  const f = useForm({ name: "", email: "", phone: "", password: "" }, (v) => ({
    name: v.name.trim() ? undefined : "Enter your name.", email: checkEmail(v.email), phone: checkPhone(v.phone), password: checkPassword(v.password),
  }));
  if (sentTo) return <Sent title="Check your email" to={sentTo} again={() => supabase.auth.resend({ type: "signup", email: sentTo, options: { emailRedirectTo: back(next) } })}>Open the link in it to finish creating your account.</Sent>;
  return (
    <>
      <h1>Create an account</h1>
      <p className="ptl-auth__lede">Book sessions, open your private galleries and choose your photos.</p>
      <Google next={next} />
      <form className="ptl-form" noValidate onSubmit={f.submit((v) => send(async () => {
        const email = v.email.trim();
        const { data, error } = await supabase.auth.signUp({ email, password: v.password, options: { data: { full_name: v.name.trim(), phone: v.phone.trim() }, emailRedirectTo: back(next) } });
        if (error) throw error;
        if (data.session) navigate(next, true); // email confirmation is switched off
        else setSentTo(email);
      }))}>
        <Problem>{error}</Problem>
        <Field label="Full name" error={f.errors.name}>{(p) => <input {...p} autoComplete="name" maxLength={120} value={f.values.name} onChange={(e) => f.set("name", e.target.value)} />}</Field>
        <Field label="Email" error={f.errors.email}>{(p) => <input {...p} type="email" autoComplete="email" value={f.values.email} onChange={(e) => f.set("email", e.target.value)} />}</Field>
        <Field label="Phone (optional)" error={f.errors.phone}>{(p) => <input {...p} type="tel" autoComplete="tel" value={f.values.phone} onChange={(e) => f.set("phone", e.target.value)} />}</Field>
        <Field label="Password" error={f.errors.password} hint="At least 8 characters.">{(p) => <input {...p} type="password" autoComplete="new-password" value={f.values.password} onChange={(e) => f.set("password", e.target.value)} />}</Field>
        <button className="btn btn--solid" disabled={busy}>{busy ? "Creating…" : "Create account"}</button>
      </form>
      <p className="ptl-auth__more">Already have an account? <a href={`${BASE}/login${query.size ? `?${query}` : ""}`}>Sign in</a></p>
    </>
  );
}

function Forgot() {
  const { busy, error, send } = useSend();
  const [sentTo, setSentTo] = useState("");
  const f = useForm({ email: "" }, (v) => ({ email: checkEmail(v.email) }));
  const mail = (email: string) => supabase.auth.resetPasswordForEmail(email, { redirectTo: back(`${BASE}/reset`) });
  // The same answer either way, so this page cannot be used to find out who has an account.
  if (sentTo) return <Sent title="Check your email" to={sentTo} again={() => mail(sentTo)}>If that address has an account, the link in the message lets you choose a new password.</Sent>;
  return (
    <>
      <h1>Reset your password</h1>
      <p className="ptl-auth__lede">We will email you a link to choose a new one.</p>
      <form className="ptl-form" noValidate onSubmit={f.submit((v) => send(async () => {
        const { error } = await mail(v.email.trim());
        if (error) throw error;
        setSentTo(v.email.trim());
      }))}>
        <Problem>{error}</Problem>
        <Field label="Email" error={f.errors.email}>{(p) => <input {...p} type="email" autoComplete="email" value={f.values.email} onChange={(e) => f.set("email", e.target.value)} />}</Field>
        <button className="btn btn--solid" disabled={busy}>{busy ? "Sending…" : "Email me a link"}</button>
      </form>
      <p className="ptl-auth__more"><a href={`${BASE}/login`}>Back to sign in</a></p>
    </>
  );
}

/** Reached from the emailed link, which signs the person in first. */
function Reset() {
  const { busy, error, send } = useSend();
  const [password, setPassword] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    send(async () => {
      const weak = checkPassword(password);
      if (weak) throw new Error(`Password too short. ${weak}`);
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      navigate(BASE, true);
    });
  };
  return (
    <>
      <h1>Choose a new password</h1>
      <form className="ptl-form" noValidate onSubmit={submit}>
        <Problem>{error || expired}</Problem>
        <Field label="New password" hint="At least 8 characters.">{(p) => <input {...p} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />}</Field>
        <button className="btn btn--solid" disabled={busy}>{busy ? "Saving…" : "Save password"}</button>
      </form>
    </>
  );
}

function Sent({ title, to, again, children }: { title: string; to: string; again: () => Promise<{ error: unknown }>; children: ReactNode }) {
  const { busy, error, send } = useSend();
  const [done, setDone] = useState(false);
  return (
    <>
      <h1>{title}</h1>
      <p className="ptl-auth__lede" role="status">We wrote to <strong>{to}</strong>. {children}</p>
      <Problem>{error}</Problem>
      <p className="ptl-auth__more">
        {done ? "Sent again. It can take a minute to arrive." : <>Nothing there? Check your spam folder, or <button type="button" className="ptl-link" disabled={busy} onClick={() => send(async () => { const { error } = await again(); if (error) throw error; setDone(true); })}>send it again</button>.</>}
      </p>
      <p className="ptl-auth__more"><a href={`${BASE}/login`}>Back to sign in</a></p>
    </>
  );
}
