import { useEffect, useRef, useState, type FormEvent } from "react";
import { SESSION_TYPES, SITE, type SessionType } from "../data/site";

interface Props {
  session: SessionType;
  onSession: (s: SessionType) => void;
  /** Bumps when "Ask about a session" is used, so the form can take focus. */
  focusSignal: number;
}

type Status = "idle" | "sending" | "sent" | "mailto" | "error";
interface Errors {
  name?: string;
  email?: string;
  phone?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+()\-.\s\d]{7,20}$/;

/** Optional. Set VITE_FORM_ENDPOINT to a Formspree-style URL to post inquiries directly. */
const ENDPOINT = import.meta.env.VITE_FORM_ENDPOINT as string | undefined;

export function Contact({ session, onSession, focusSignal }: Props) {
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<Errors>({});
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [details, setDetails] = useState("");
  const [trap, setTrap] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    // Wait for the smooth scroll to start, then move focus into the form.
    const t = window.setTimeout(() => nameRef.current?.focus({ preventScroll: true }), 500);
    return () => window.clearTimeout(t);
  }, [focusSignal]);

  const validate = (): Errors => {
    const e: Errors = {};
    if (!name.trim()) e.name = "Enter your name.";
    if (!email.trim()) e.email = "Enter your email so I can reply.";
    else if (!EMAIL_RE.test(email.trim())) e.email = "Check the email address. It should look like name@example.com.";
    if (phone.trim() && !PHONE_RE.test(phone.trim())) e.phone = "Use digits, spaces, + or ( ) - only.";
    return e;
  };

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (trap) return; // bots fill the hidden field
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      const firstKey = (["name", "email", "phone"] as const).find((k) => e[k]);
      document.getElementById(`f-${firstKey}`)?.focus();
      return;
    }

    const payload = { name: name.trim(), email: email.trim(), phone: phone.trim(), session, details: details.trim() };

    if (!ENDPOINT) {
      // No backend configured: hand the inquiry to the visitor's email app, addressed to the studio.
      const body = [
        `Name: ${payload.name}`,
        `Email: ${payload.email}`,
        payload.phone && `Phone: ${payload.phone}`,
        `Type of session: ${payload.session}`,
        "",
        payload.details || "(no details yet)",
      ]
        .filter((l) => l !== "")
        .join("\n");
      const href = `mailto:${SITE.email}?subject=${encodeURIComponent(`Inquiry: ${payload.session}`)}&body=${encodeURIComponent(body)}`;
      window.location.href = href;
      setStatus("mailto");
      return;
    }

    setStatus("sending");
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(String(res.status));
      setStatus("sent");
      setName("");
      setEmail("");
      setPhone("");
      setDetails("");
    } catch {
      setStatus("error");
    }
  };

  const clear = (k: keyof Errors) => setErrors((p) => (p[k] ? { ...p, [k]: undefined } : p));

  return (
    <section id="contact" className="contact" aria-labelledby="contact-title">
      <div className="wrap contact__grid">
        <div className="contact__left">
          <p className="eyebrow section-kicker">Inquiries</p>
          <h2 id="contact-title" className="h-l">
            Let's Create
            <br />
            Something
            <br />
            Timeless.
          </h2>
          <p className="body-l contact__intro">
            Tell me about the moment you want to preserve. I’ll help shape a session that feels natural, thoughtful, and true to
            you.
          </p>
          <dl className="contact__list">
            <div>
              <dt>Phone</dt>
              <dd>
                <a href={SITE.phoneHref}>{SITE.phone}</a>
              </dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>
                <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
              </dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>{SITE.location}</dd>
            </div>
          </dl>
          <a
            className="btn btn--solid contact__book"
            href="#contact-form"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById("contact-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
              window.setTimeout(() => nameRef.current?.focus({ preventScroll: true }), 400);
            }}
          >
            Book a session
          </a>
        </div>

        <form id="contact-form" className="form" onSubmit={onSubmit} noValidate aria-labelledby="form-title">
          <div className="form__head">
            <p className="eyebrow">Book a Session</p>
            <h3 id="form-title" className="title-m">
              Tell me about the day.
            </h3>
            <p className="caption">I reply personally by email or phone.</p>
          </div>

          <div className="field">
            <label htmlFor="f-name">Name</label>
            <input
              id="f-name"
              ref={nameRef}
              name="name"
              autoComplete="name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clear("name");
              }}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "e-name" : undefined}
              required
            />
            {errors.name && (
              <p id="e-name" className="field__error">
                {errors.name}
              </p>
            )}
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="f-email">Email</label>
              <input
                id="f-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clear("email");
                }}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? "e-email" : undefined}
                required
              />
              {errors.email && (
                <p id="e-email" className="field__error">
                  {errors.email}
                </p>
              )}
            </div>
            <div className="field">
              <label htmlFor="f-phone">Phone</label>
              <input
                id="f-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  clear("phone");
                }}
                aria-invalid={!!errors.phone}
                aria-describedby={errors.phone ? "e-phone" : undefined}
              />
              {errors.phone && (
                <p id="e-phone" className="field__error">
                  {errors.phone}
                </p>
              )}
            </div>
          </div>

          <div className="field">
            <label htmlFor="f-session">Type of session</label>
            <select id="f-session" name="session" value={session} onChange={(e) => onSession(e.target.value as SessionType)}>
              {SESSION_TYPES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="f-details">Date, place and anything I should know</label>
            <textarea id="f-details" name="details" rows={5} value={details} onChange={(e) => setDetails(e.target.value)} />
          </div>

          <div className="hp" aria-hidden="true">
            <label>
              Leave this empty
              <input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
            </label>
          </div>

          <button type="submit" className="btn btn--solid form__submit" disabled={status === "sending"}>
            {status === "sending" ? "Sending…" : "Send inquiry"}
          </button>

          <div className="form__status" role="status" aria-live="polite">
            {status === "sent" && <p>Thank you. Your inquiry has been sent, and I will reply by email or phone.</p>}
            {status === "mailto" && (
              <p>
                Your email app should open with the inquiry ready to send. If it does not, write to{" "}
                <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
              </p>
            )}
            {status === "error" && (
              <p className="is-error">
                The inquiry did not go through. Email <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or call{" "}
                <a href={SITE.phoneHref}>{SITE.phone}</a>.
              </p>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
