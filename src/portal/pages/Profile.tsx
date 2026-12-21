import { Avatar, checkPhone, Field, useForm } from "../../admin/ui";
import { shrink } from "../../lib/images";
import { BASE, ask, explain, supabase } from "../../lib/supabase";
import { checkPassword, Problem, useSend } from "../Auth";
import { Head, usePortal } from "../ui";
import { SignOut } from "../PortalApp";

const MAIL = [
  ["email_bookings", "Bookings", "Confirmed, moved or cancelled sessions."],
  ["email_galleries", "Galleries and downloads", "New photos, selection updates and deadlines."],
  ["email_messages", "Messages", "Replies from Harikishan."],
] as const;

export function Profile() {
  const { user, profile, avatar, refreshProfile, say } = usePortal();
  const details = useSend();
  const picture = useSend();
  const f = useForm({ full_name: profile.full_name, phone: profile.phone }, (v) => ({ full_name: v.full_name.trim() ? undefined : "Enter your name.", phone: checkPhone(v.phone) }));
  const save = async (changes: Partial<typeof profile>) => { await ask(supabase.from("profiles").update(changes).eq("id", user.id)); refreshProfile(); };

  const upload = (file: File) => picture.send(async () => {
    const { blob } = await shrink(file, 400, 0.85, true).catch(() => { throw new Error("bad_image"); });
    const path = `${user.id}/${crypto.randomUUID()}.jpg`; // a new name, so the old picture is never shown from cache
    await ask(supabase.storage.from("avatars").upload(path, blob, { contentType: "image/jpeg" }));
    await save({ avatar_path: path });
    if (profile.avatar_path) await supabase.storage.from("avatars").remove([profile.avatar_path]);
    say("Picture updated.");
  });

  return (
    <div className="ptl-profile">
      <Head title="My profile" />
      <section className="ptl-section">
        <div className="ptl-profile__picture">
          <Avatar name={profile.full_name || profile.email} src={avatar} large />
          <div>
            <label className="btn btn--ghost">
              {picture.busy ? "Uploading…" : avatar ? "Change picture" : "Add a picture"}
              <input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp" disabled={picture.busy} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) upload(file); }} />
            </label>
            {avatar && <button type="button" className="ptl-link" disabled={picture.busy} onClick={() => picture.send(async () => { const old = profile.avatar_path!; await save({ avatar_path: null }); await supabase.storage.from("avatars").remove([old]); say("Picture removed."); })}>Remove</button>}
          </div>
        </div>
        <Problem>{picture.error}</Problem>
        <form className="ptl-form" noValidate onSubmit={f.submit((v) => details.send(async () => { await save({ full_name: v.full_name.trim(), phone: v.phone.trim() }); say("Details saved."); }))}>
          <Field label="Full name" error={f.errors.full_name}>{(p) => <input {...p} autoComplete="name" maxLength={120} value={f.values.full_name} onChange={(e) => f.set("full_name", e.target.value)} />}</Field>
          <Field label="Phone" error={f.errors.phone}>{(p) => <input {...p} type="tel" autoComplete="tel" value={f.values.phone} onChange={(e) => f.set("phone", e.target.value)} />}</Field>
          <Field label="Email" hint="This is how you sign in. Send a message to change it.">{(p) => <input {...p} value={profile.email} readOnly />}</Field>
          <Problem>{details.error}</Problem>
          <div><button className="btn btn--solid" disabled={details.busy}>{details.busy ? "Saving…" : "Save details"}</button></div>
        </form>
      </section>
      <section className="ptl-section">
        <h2>Emails</h2>
        <p className="ptl-quiet">Everything also appears under the bell, whatever you choose here.</p>
        <ul className="ptl-switches">
          {MAIL.map(([key, label, hint]) => (
            <li key={key}><label><input type="checkbox" role="switch" checked={profile[key]} onChange={(e) => save({ [key]: e.target.checked }).catch((err) => say(explain(err), "error"))} /><span><strong>{label}</strong><small>{hint}</small></span></label></li>
          ))}
        </ul>
      </section>
      <Password />
      <section className="ptl-section ptl-menu"><SignOut /></section>
    </div>
  );
}

function Password() {
  const { user, profile, say } = usePortal();
  const { busy, error, send } = useSend();
  const hasPassword = user.identities?.some((i) => i.provider === "email") ?? true;
  const f = useForm({ old: "", fresh: "" }, (v) => ({ old: v.old ? undefined : "Enter your current password.", fresh: checkPassword(v.fresh) }));
  return (
    <section className="ptl-section">
      <h2>Password</h2>
      {hasPassword ? (
        <form className="ptl-form" noValidate onSubmit={f.submit((v) => send(async () => {
          // Signing in again proves it is really them, and not someone at an unlocked computer.
          const check = await supabase.auth.signInWithPassword({ email: user.email!, password: v.old });
          if (check.error) throw new Error(check.error.message === "Invalid login credentials" ? "Your current password is not right." : check.error.message);
          const { error } = await supabase.auth.updateUser({ password: v.fresh });
          if (error) throw error;
          f.setValues({ old: "", fresh: "" });
          say("Password changed.");
        }))}>
          <Field label="Current password" error={f.errors.old}>{(p) => <input {...p} type="password" autoComplete="current-password" value={f.values.old} onChange={(e) => f.set("old", e.target.value)} />}</Field>
          <Field label="New password" error={f.errors.fresh} hint="At least 8 characters.">{(p) => <input {...p} type="password" autoComplete="new-password" value={f.values.fresh} onChange={(e) => f.set("fresh", e.target.value)} />}</Field>
          <Problem>{error}</Problem>
          <div><button className="btn btn--ghost" disabled={busy}>{busy ? "Saving…" : "Change password"}</button></div>
        </form>
      ) : (
        <>
          <p className="ptl-quiet">You sign in with Google, so there is no password here. You can add one if you want another way in.</p>
          <Problem>{error}</Problem>
          <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => send(async () => {
            const { error } = await supabase.auth.resetPasswordForEmail(profile.email, { redirectTo: `${window.location.origin}${BASE}/reset` });
            if (error) throw error;
            say("Check your email for the link.");
          })}>Email me a link to add one</button>
        </>
      )}
    </section>
  );
}
