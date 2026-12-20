import { useState } from 'react';
import { I } from '../icons';
import { Button, Field, PageHead, Section } from '../ui';
import { dayOf, plainDay } from '../../lib/studioTime';
import { ask, supabase, useLoad, type Row } from '../../lib/supabase';
import { Show, useDo } from './shared';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const RULES: [keyof Row<'booking_settings'>, string, string, number, number][] = [
  ['min_notice_hours', 'Shortest notice (hours)', 'How soon before a session it can still be booked.', 0, 2160],
  ['max_days_ahead', 'Furthest ahead (days)', 'How far into the future clients can book.', 1, 730],
  ['buffer_minutes', 'Gap after a session (minutes)', 'Time to pack up and travel.', 0, 480],
  ['slot_minutes', 'Start times every (minutes)', 'How far apart the offered start times are.', 15, 480],
  ['change_notice_hours', 'Changes close (hours before)', 'After this, clients must message you to move or cancel.', 0, 2160],
  ['max_open_bookings', 'Most sessions per client', 'Booked at the same time by one person.', 1, 50],
];

export function Schedule() {
  const load = useLoad(async () => {
    const [services, rules, hours, off] = await Promise.all([
      ask(supabase.from('services').select('*').order('position')), ask(supabase.from('booking_settings').select('*').single()),
      ask(supabase.from('availability').select('*').order('starts')), ask(supabase.from('days_off').select('*').gte('day', dayOf(new Date())).order('day')),
    ]);
    return { services, rules, hours, off };
  }, []);
  return (
    <>
      <PageHead title="Schedule" lede="What clients can book, and when. Sessions already booked are not changed." />
      <Show from={load}>
        {(d) => (
          <div className="adm-stack">
            <Services rows={d.services} reload={load.reload} />
            <div className="adm-split">
              <Hours rows={d.hours} reload={load.reload} />
              <DaysOff rows={d.off} reload={load.reload} />
            </div>
            <Rules rules={d.rules} reload={load.reload} />
          </div>
        )}
      </Show>
    </>
  );
}

const whole = (v: string) => (v.trim() ? Number(v) : null);

function Services({ rows, reload }: { rows: Row<'services'>[]; reload: () => void }) {
  const run = useDo();
  const [list, setList] = useState(rows.map((s) => ({ id: s.id, title: s.title, active: s.active, mins: `${s.duration_minutes}`, people: `${s.max_participants ?? ''}`, limit: `${s.selection_limit ?? ''}` })));
  const set = (id: string, changes: Partial<(typeof list)[number]>) => setList((l) => l.map((s) => (s.id === id ? { ...s, ...changes } : s)));
  return (
    <Section title="Sessions">
      <form onSubmit={async (e) => {
        e.preventDefault();
        if (await run(() => Promise.all(list.map((s) => ask(supabase.from('services').update({ active: s.active, duration_minutes: +s.mins, max_participants: whole(s.people), selection_limit: whole(s.limit) }).eq('id', s.id)))), 'Sessions saved.')) reload();
      }}>
        <div className="live-scroll">
          <table className="live-table">
            <thead><tr><th scope="col">Session</th><th scope="col">Can be booked</th><th scope="col">Length (minutes)</th><th scope="col">Most people</th><th scope="col">Photos to select</th></tr></thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id}>
                  <th scope="row">{s.title}</th>
                  <td><input type="checkbox" aria-label={`${s.title} can be booked`} checked={s.active} onChange={(e) => set(s.id, { active: e.target.checked })} /></td>
                  <td><input type="number" required min={15} max={1440} aria-label={`${s.title}, length in minutes`} value={s.mins} onChange={(e) => set(s.id, { mins: e.target.value })} /></td>
                  <td><input type="number" min={1} placeholder="Not asked" aria-label={`${s.title}, most people`} value={s.people} onChange={(e) => set(s.id, { people: e.target.value })} /></td>
                  <td><input type="number" min={1} placeholder="No limit" aria-label={`${s.title}, photos to select`} value={s.limit} onChange={(e) => set(s.id, { limit: e.target.value })} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Button type="submit" kind="solid">Save sessions</Button>
      </form>
    </Section>
  );
}

/** One open period per day. The table allows several, for a lunch break say, if that is ever needed. */
function Hours({ rows, reload }: { rows: Row<'availability'>[]; reload: () => void }) {
  const run = useDo();
  const [week, setWeek] = useState(DAYS.map((_, d) => { const r = rows.find((x) => x.weekday === d); return { open: !!r, starts: r?.starts.slice(0, 5) ?? '09:00', ends: r?.ends.slice(0, 5) ?? '18:00' }; }));
  const [error, setError] = useState('');
  const set = (d: number, changes: Partial<(typeof week)[number]>) => { setError(''); setWeek((w) => w.map((x, i) => (i === d ? { ...x, ...changes } : x))); };
  return (
    <Section title="Open hours">
      <form onSubmit={async (e) => {
        e.preventDefault();
        const bad = week.findIndex((x) => x.open && x.ends <= x.starts);
        if (bad >= 0) return setError(`${DAYS[bad]} closes before it opens.`);
        if (await run(async () => {
          // New hours go in before the old ones go, so a failure never leaves the week closed.
          const add = week.flatMap((x, weekday) => (x.open ? [{ weekday, starts: x.starts, ends: x.ends }] : []));
          if (add.length) await ask(supabase.from('availability').insert(add));
          if (rows.length) await ask(supabase.from('availability').delete().in('id', rows.map((r) => r.id)));
        }, 'Hours saved.')) reload();
      }}>
        <ul className="live-hours">
          {week.map((x, d) => (
            <li key={DAYS[d]}>
              <input id={`open-${d}`} type="checkbox" checked={x.open} onChange={(e) => set(d, { open: e.target.checked })} />
              <label htmlFor={`open-${d}`}>{DAYS[d]}</label>
              {x.open ? <><input type="time" required aria-label={`${DAYS[d]} opens`} value={x.starts} onChange={(e) => set(d, { starts: e.target.value })} /><span>to</span><input type="time" required aria-label={`${DAYS[d]} closes`} value={x.ends} onChange={(e) => set(d, { ends: e.target.value })} /></> : <span className="adm-hint">Closed</span>}
            </li>
          ))}
        </ul>
        {error && <p className="field__error" role="alert">{error}</p>}
        <p className="live-row"><Button type="submit" kind="solid">Save hours</Button></p>
      </form>
    </Section>
  );
}

function DaysOff({ rows, reload }: { rows: Row<'days_off'>[]; reload: () => void }) {
  const run = useDo();
  const [day, setDay] = useState('');
  const [reason, setReason] = useState('');
  return (
    <Section title="Days off">
      <form onSubmit={async (e) => {
        e.preventDefault();
        if (await run(() => ask(supabase.from('days_off').upsert({ day, reason: reason.trim() })), 'Day off added.')) { setDay(''); setReason(''); reload(); }
      }}>
        <div className="field-row">
          <Field label="Day">{(p) => <input {...p} type="date" required min={dayOf(new Date())} value={day} onChange={(e) => setDay(e.target.value)} />}</Field>
          <Field label="Reason, only you see it">{(p) => <input {...p} maxLength={120} value={reason} onChange={(e) => setReason(e.target.value)} />}</Field>
        </div>
        <p className="live-row"><Button type="submit">Add day off</Button></p>
      </form>
      {rows.length ? (
        <ul className="adm-list">{rows.map((r) => <li key={r.day}><div><span><strong>{plainDay(r.day, true)}</strong>{r.reason && <small>{r.reason}</small>}</span><button type="button" className="adm-icon" aria-label={`Remove ${plainDay(r.day)}`} onClick={async () => { if (await run(() => ask(supabase.from('days_off').delete().eq('day', r.day)), 'Day opened again.')) reload(); }}><I.close size={16} /></button></div></li>)}</ul>
      ) : <p className="adm-lede">None planned.</p>}
    </Section>
  );
}

function Rules({ rules, reload }: { rules: Row<'booking_settings'>; reload: () => void }) {
  const run = useDo();
  const [v, setV] = useState(Object.fromEntries(RULES.map(([k]) => [k, String(rules[k])])));
  return (
    <Section title="Booking rules">
      <form onSubmit={async (e) => {
        e.preventDefault();
        if (await run(() => ask(supabase.from('booking_settings').update(Object.fromEntries(RULES.map(([k]) => [k, Number(v[k])])) as Partial<typeof rules>).eq('id', true)), 'Rules saved.')) reload();
      }}>
        <div className="adm-split is-thirds">
          {RULES.map(([k, label, hint, min, max]) => <Field key={k} label={label} hint={hint}>{(p) => <input {...p} type="number" required min={min} max={max} value={v[k]} onChange={(e) => setV((s) => ({ ...s, [k]: e.target.value }))} />}</Field>)}
        </div>
        <Button type="submit" kind="solid">Save rules</Button>
      </form>
    </Section>
  );
}
