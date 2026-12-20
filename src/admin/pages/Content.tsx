import { useEffect, useRef, useState } from 'react';
import type { ContentState } from '../data/types';
import { I } from '../icons';
import { useAdmin } from '../store';
import { Button, checkEmail, checkPhone, Field, Img, PageHead, Tabs, type Errors } from '../ui';

type Tab = 'Hero' | 'About' | 'Services' | 'Testimonials' | 'Contact';
const TABS: Tab[] = ['Hero', 'About', 'Services', 'Testimonials', 'Contact'];
type ListKey = 'services' | 'testimonials' | 'socials';

const isUrl = (v: string) => { try { return /^https?:$/.test(new URL(v).protocol); } catch { return false; } };

/** Every problem in the draft, keyed by field, so publishing can jump to the right tab. */
function validate(c: ContentState): Record<Tab, Errors> {
  const need = (v: string, message: string) => (v.trim() ? undefined : message);
  const each = <T,>(rows: T[], check: (row: T, i: number) => Errors): Errors => Object.assign({}, ...rows.map(check));
  return {
    Hero: { heroTitle: need(c.heroTitle, 'Enter a headline.'), heroSubtitle: need(c.heroSubtitle, 'Enter the intro line.'), heroImage: isUrl(c.heroImage) || c.heroImage.startsWith('blob:') ? undefined : 'Enter a full image address starting with https://, or choose a file.' },
    About: { aboutTitle: need(c.aboutTitle, 'Enter a heading.'), aboutText: need(c.aboutText, 'Enter the about text.') },
    Services: each(c.services, (s, i) => ({ [`services.${i}`]: s.name.trim() && s.description.trim() ? undefined : 'Enter a name and a description.' })),
    Testimonials: each(c.testimonials, (t, i) => ({ [`testimonials.${i}`]: t.quote.trim() && t.name.trim() ? undefined : 'Enter the quote and who said it.' })),
    Contact: {
      contactEmail: checkEmail(c.contactEmail), contactPhone: need(c.contactPhone, 'Enter a phone number.') ?? checkPhone(c.contactPhone), contactLocation: need(c.contactLocation, 'Enter a location.'),
      ...each(c.socials, (s, i) => ({ [`socials.${i}`]: s.label.trim() && isUrl(s.url) ? undefined : 'Enter a name and a full link starting with https://.' })),
    },
  };
}
const hasErrors = (e: Errors) => Object.values(e).some(Boolean);

export function Content() {
  const { db, update, confirm, log, toast } = useAdmin();
  const [tab, setTab] = useState<Tab>('Hero');
  const [device, setDevice] = useState<'Desktop' | 'Phone'>('Desktop');
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // The draft lives in the store, so leaving this page does not lose it.
  const c = db.contentDraft;
  const dirty = JSON.stringify(c) !== JSON.stringify(db.content);
  const problems = validate(c);
  const errors: Errors = checked ? problems[tab] : {};
  const set = (changes: Partial<ContentState>) => update((d) => ({ ...d, contentDraft: { ...d.contentDraft, ...changes } }));

  const publish = () => {
    setChecked(true);
    const bad = TABS.find((t) => hasErrors(problems[t]));
    if (bad) {
      setTab(bad);
      toast(`Fix the highlighted fields in ${bad} first.`, 'error');
      return;
    }
    setSaving(true);
    timer.current = window.setTimeout(() => {
      update((d) => ({ ...d, content: c }));
      log('gallery', 'Website content published', 'Demo preview');
      toast('Published to the demo preview. The live site is unchanged.');
      setSaving(false);
      setChecked(false);
    }, 700);
  };
  const discard = () => confirm({
    title: 'Discard your changes?', body: <p>Everything since the last publish will be lost.</p>, action: 'Discard changes',
    onConfirm: () => { update((d) => ({ ...d, contentDraft: d.content })); setChecked(false); toast('Changes discarded.'); },
  });

  const text = (key: 'heroEyebrow' | 'heroTitle' | 'heroSubtitle' | 'heroImage' | 'aboutTitle' | 'aboutText' | 'contactEmail' | 'contactPhone' | 'contactLocation', label: string, long = false) => (
    <Field label={label} error={errors[key]}>
      {(p) => (long ? <textarea {...p} value={c[key]} onChange={(e) => set({ [key]: e.target.value })} /> : <input {...p} value={c[key]} onChange={(e) => set({ [key]: e.target.value })} />)}
    </Field>
  );
  const list = <K extends ListKey>(key: K) => {
    const rows = c[key] as ContentState[K][number][];
    const save = (next: typeof rows) => set({ [key]: next } as Partial<ContentState>);
    return {
      edit: (i: number, changes: Partial<ContentState[K][number]>) => save(rows.map((r, n) => (n === i ? { ...r, ...changes } : r))),
      add: (row: ContentState[K][number]) => { save([...rows, row]); setChecked(false); },
      tools: (i: number, name: string) => (
        <div className="adm-item__tools">
          <button type="button" className="adm-icon" aria-label={`Move ${name || 'item'} up`} disabled={i === 0} onClick={() => save(swap(rows, i, i - 1))}><I.chevronDown size={16} style={{ transform: 'rotate(180deg)' }} /></button>
          <button type="button" className="adm-icon" aria-label={`Move ${name || 'item'} down`} disabled={i === rows.length - 1} onClick={() => save(swap(rows, i, i + 1))}><I.chevronDown size={16} /></button>
          <button type="button" className="adm-icon" aria-label={`Remove ${name || 'item'}`} onClick={() => confirm({ title: `Remove ${name || 'this item'}?`, body: <p>It stays on the site until you publish.</p>, action: 'Remove', onConfirm: () => save(rows.filter((_, n) => n !== i)) })}><I.trash size={16} /></button>
        </div>
      ),
    };
  };
  const services = list('services'), testimonials = list('testimonials'), socials = list('socials');

  return (
    <>
      <PageHead title="Website" lede={dirty ? 'You have unpublished changes.' : 'Everything is published.'}>
        <Button disabled={!dirty || saving} onClick={discard}>Discard</Button>
        <Button kind="solid" disabled={!dirty || saving} onClick={publish}>{saving ? 'Publishing…' : 'Publish'}</Button>
      </PageHead>
      <p className="adm-notice"><I.info size={16} /> Demo editor. It updates the preview here and does not change the live website.</p>
      <div className="adm-split is-editor">
        <div className="adm-card">
          <Tabs label="Website section" value={tab} onChange={setTab} options={TABS.map((t) => ({ value: t }))} />
          <div className="adm-stack adm-tabpanel">
            {tab === 'Hero' && (
              <>
                {text('heroEyebrow', 'Small line above the headline')}
                {text('heroTitle', 'Headline')}
                {text('heroSubtitle', 'Intro', true)}
                {text('heroImage', 'Image address')}
                <label className="adm-btn adm-btn--ghost adm-file">
                  <I.image size={16} /> Choose a file instead
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return toast('Choose a JPEG, PNG or WebP file.', 'error');
                    set({ heroImage: URL.createObjectURL(file) });
                  }} />
                </label>
              </>
            )}
            {tab === 'About' && <>{text('aboutTitle', 'Heading')}{text('aboutText', 'Text', true)}</>}
            {tab === 'Services' && (
              <>
                {c.services.map((s, i) => (
                  <fieldset key={i} className="adm-item">
                    <legend className="sr-only">Service {i + 1}</legend>
                    <Field label="Name" error={errors[`services.${i}`]}>{(p) => <input {...p} value={s.name} onChange={(e) => services.edit(i, { name: e.target.value })} />}</Field>
                    <Field label="Description">{(p) => <input {...p} value={s.description} onChange={(e) => services.edit(i, { description: e.target.value })} />}</Field>
                    {services.tools(i, s.name)}
                  </fieldset>
                ))}
                <div><Button icon="plus" onClick={() => services.add({ name: '', description: '' })}>Add service</Button></div>
              </>
            )}
            {tab === 'Testimonials' && (
              <>
                {c.testimonials.map((t, i) => (
                  <fieldset key={i} className="adm-item">
                    <legend className="sr-only">Testimonial {i + 1}</legend>
                    <Field label="Quote" error={errors[`testimonials.${i}`]}>{(p) => <textarea {...p} value={t.quote} onChange={(e) => testimonials.edit(i, { quote: e.target.value })} />}</Field>
                    <div className="field-row">
                      <Field label="Name">{(p) => <input {...p} value={t.name} onChange={(e) => testimonials.edit(i, { name: e.target.value })} />}</Field>
                      <Field label="Context">{(p) => <input {...p} value={t.context} onChange={(e) => testimonials.edit(i, { context: e.target.value })} />}</Field>
                    </div>
                    {testimonials.tools(i, t.name)}
                  </fieldset>
                ))}
                <div><Button icon="plus" onClick={() => testimonials.add({ quote: '', name: '', context: '' })}>Add testimonial</Button></div>
              </>
            )}
            {tab === 'Contact' && (
              <>
                {text('contactEmail', 'Email')}
                {text('contactPhone', 'Phone')}
                {text('contactLocation', 'Location')}
                {c.socials.map((s, i) => (
                  <fieldset key={i} className="adm-item">
                    <legend className="sr-only">Social link {i + 1}</legend>
                    <div className="field-row">
                      <Field label="Network">{(p) => <input {...p} value={s.label} onChange={(e) => socials.edit(i, { label: e.target.value })} />}</Field>
                      <Field label="Link" error={errors[`socials.${i}`]}>{(p) => <input {...p} type="url" value={s.url} onChange={(e) => socials.edit(i, { url: e.target.value })} />}</Field>
                    </div>
                    {socials.tools(i, s.label)}
                  </fieldset>
                ))}
                <div><Button icon="plus" onClick={() => socials.add({ label: '', url: '' })}>Add link</Button></div>
              </>
            )}
          </div>
        </div>
        <section className="adm-card adm-preview" aria-label="Preview">
          <div className="adm-preview__bar">
            <h2 className="adm-h2">Preview</h2>
            <Tabs label="Preview size" value={device} onChange={setDevice} options={[{ value: 'Desktop' }, { value: 'Phone' }]} />
          </div>
          <div className={`adm-preview__frame ${device === 'Phone' ? 'is-phone' : ''}`}><Preview tab={tab} c={c} /></div>
        </section>
      </div>
    </>
  );
}

function swap<T>(rows: T[], a: number, b: number): T[] {
  const next = [...rows];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

/** A small stand-in for each public section, in the site's own type and colours. */
function Preview({ tab, c }: { tab: Tab; c: ContentState }) {
  switch (tab) {
    case 'Hero':
      return (
        <div className="adm-pv-hero">
          <Img src={c.heroImage} alt="" eager />
          <div>
            <p className="caption">{c.heroEyebrow}</p>
            <p className="adm-pv-title">{c.heroTitle}</p>
            <p>{c.heroSubtitle}</p>
            <span className="btn btn--solid">Book a session</span>
          </div>
        </div>
      );
    case 'About':
      return <div className="adm-pv-pad"><p className="adm-pv-title">{c.aboutTitle}</p><p className="body-l">{c.aboutText}</p></div>;
    case 'Services':
      return <div className="adm-pv-pad adm-pv-services">{c.services.map((s, i) => <div key={i}><p className="title-s">{s.name || 'Untitled service'}</p><p>{s.description}</p></div>)}</div>;
    case 'Testimonials':
      return <div className="adm-pv-pad">{c.testimonials.map((t, i) => <figure key={i} className="quote quote--small"><blockquote className="title-m">{t.quote || 'Quote'}</blockquote><figcaption className="byline"><span className="byline__name">{t.name}</span><span className="caption">{t.context}</span></figcaption></figure>)}</div>;
    case 'Contact':
      return (
        <div className="adm-pv-pad">
          <p className="adm-pv-title">Let's Create Something Timeless.</p>
          <dl className="adm-facts"><div><dt>Phone</dt><dd>{c.contactPhone}</dd></div><div><dt>Email</dt><dd>{c.contactEmail}</dd></div><div><dt>Location</dt><dd>{c.contactLocation}</dd></div></dl>
          <p className="adm-pv-social">{c.socials.map((s, i) => <span key={i}>{s.label}</span>)}</p>
        </div>
      );
  }
}
