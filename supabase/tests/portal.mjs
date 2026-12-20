// End-to-end check of the portal's backend: two clients and a photographer use the real API,
// and the clients try to get at each other's things. Run with `npm run test:portal`.
// Only ever runs against the local stack: it creates and deletes accounts.
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';

const env = Object.fromEntries(
  execSync('npx --yes supabase@3.7.0 status -o env', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    .split('\n').map((l) => /^(\w+)="?(.*?)"?\r?$/.exec(l)).filter(Boolean).map((m) => [m[1], m[2]]),
);
const url = env.API_URL;
assert.match(url ?? '', /^http:\/\/(127\.0\.0\.1|localhost):/, 'This test only runs against a local Supabase');
const anonKey = env.ANON_KEY ?? env.PUBLISHABLE_KEY;
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const root = createClient(url, env.SERVICE_ROLE_KEY ?? env.SECRET_KEY, opts);
const anon = createClient(url, anonKey, opts);

const run = Date.now().toString(36);
const made = [];
const paths = [];
let passed = 0;
const ok = async (name, fn) => {
  try { await fn(); passed++; console.log(`  ok  ${name}`); } catch (e) { e.message = `${name}: ${e.message}`; throw e; }
};
const good = ({ data, error }) => { assert.equal(error, null, error?.message); return data; };
const refused = ({ data, error }, code) => {
  assert.ok(error, `expected a refusal, got ${JSON.stringify(data)}`);
  if (code) assert.equal(error.message, code);
};
const nothing = (r) => assert.deepEqual(good(r), []);

async function person(name, meta = {}) {
  const email = `${name}-${run}@example.com`, password = `pw-${run}-${name}`;
  const { user } = good(await root.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name, ...meta } }));
  made.push(user.id);
  const c = createClient(url, anonKey, opts);
  good(await c.auth.signInWithPassword({ email, password }));
  return Object.assign(c, { id: user.id, email });
}
const jpg = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==', 'base64');

let settings;
try {
  const ana = await person('ana', { role: 'admin', phone: '+1 647 555 0100' });
  const ben = await person('ben');
  const hari = await person('hari');
  good(await root.from('user_roles').update({ role: 'admin' }).eq('user_id', hari.id));
  settings = good(await root.from('booking_settings').select().single());

  console.log('Accounts');
  await ok('sign-up makes a client, whatever the form says', async () => {
    const p = good(await ana.from('profiles').select().single());
    assert.equal(p.full_name, 'ana');
    assert.equal(p.phone, '+1 647 555 0100');
    assert.equal(good(await ana.from('user_roles').select().single()).role, 'client');
  });
  await ok('a client cannot become an admin', async () => {
    refused(await ana.from('user_roles').update({ role: 'admin' }).eq('user_id', ana.id));
    refused(await ana.from('user_roles').insert({ user_id: ana.id, role: 'admin' }));
    refused(await ana.from('user_roles').delete().eq('user_id', ana.id));
  });
  await ok('profiles: edit your own, not the email, and not anyone else', async () => {
    good(await ana.from('profiles').update({ full_name: 'Ana A' }).eq('id', ana.id));
    refused(await ana.from('profiles').update({ email: 'x@example.com' }).eq('id', ana.id));
    nothing(await ana.from('profiles').update({ full_name: 'hacked' }).eq('id', ben.id).select());
    nothing(await ana.from('profiles').select().eq('id', ben.id));
  });
  await ok('signed-out visitors can read nothing', async () => {
    for (const t of ['profiles', 'user_roles', 'services', 'bookings', 'galleries', 'photos', 'messages', 'notifications', 'download_tickets']) refused(await anon.from(t).select());
    refused(await anon.rpc('open_slots', { p_service: 'macro', p_from: '2030-01-01', p_to: '2030-01-02' }));
  });

  console.log('Bookings');
  const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const slotsFor = async (who, from = 20, to = 40, extra = {}) => good(await who.rpc('open_slots', { p_service: 'macro', p_from: day(from), p_to: day(to), ...extra }));
  const book = (who, at, more = {}) => who.rpc('book_session', { p_service: 'macro', p_starts_at: at, p_location: 'Brampton', ...more });
  const slots = await slotsFor(ana);
  let anaBooking;
  await ok('ten people press Confirm on one slot and one gets it', async () => {
    const tries = await Promise.all(Array.from({ length: 10 }, (_, i) => book(i % 2 ? ana : ben, slots[0])));
    assert.equal(tries.filter((t) => !t.error).length, 1);
    for (const t of tries) if (t.error) assert.equal(t.error.message, 'slot_taken');
    good(await root.from('bookings').delete().in('client_id', [ana.id, ben.id]));
    good(await root.from('notifications').delete().in('user_id', made));
  });
  await ok('a booking is confirmed, closes its slot and tells both sides', async () => {
    anaBooking = good(await book(ana, slots[0], { p_requests: 'Dew, please' }));
    const b = good(await ana.from('bookings').select().eq('id', anaBooking).single());
    assert.equal(b.status, 'confirmed');
    assert.ok(!(await slotsFor(ben)).includes(slots[0]));
    assert.equal(good(await ana.from('notifications').select()).filter((n) => n.title === 'Booking confirmed').length, 1);
    assert.ok(good(await hari.from('notifications').select()).some((n) => n.title === 'New booking from Ana A'));
    assert.equal(good(await hari.from('bookings').select().eq('id', anaBooking)).length, 1);
  });
  await ok('overlapping, past, closed and made-up times are refused', async () => {
    refused(await book(ben, new Date(Date.parse(slots[0]) + 36e5).toISOString()), 'slot_taken');
    refused(await book(ben, new Date(Date.now() - 864e5).toISOString()), 'slot_taken');
    refused(await book(ben, `${day(25)}T08:17:00Z`), 'slot_taken');
    refused(await book(ben, slots.at(-1), { p_service: 'nope' }), 'service_unavailable');
    refused(await book(ben, slots.at(-1), { p_location: ' ' }), 'location_needed');
    refused(await book(ben, slots.at(-1), { p_service: 'events', p_participants: 0 }), 'bad_participants');
    refused(await book(hari, slots.at(-1)), 'not_a_client');
  });
  await ok('a client cannot see, cancel, move or edit another booking', async () => {
    nothing(await ben.from('bookings').select().eq('id', anaBooking));
    refused(await ben.rpc('cancel_booking', { p_id: anaBooking }), 'not_found');
    refused(await ben.rpc('reschedule_booking', { p_id: anaBooking, p_starts_at: slots.at(-1) }), 'not_found');
    refused(await ana.from('bookings').update({ status: 'completed' }).eq('id', anaBooking));
    refused(await ana.from('bookings').insert({ client_id: ana.id }));
    refused(await ana.rpc('complete_booking', { p_id: anaBooking }), 'not_allowed');
  });
  await ok('moving keeps the history and frees the old slot', async () => {
    assert.ok((await slotsFor(ana, 20, 40, { p_moving: anaBooking })).includes(slots[0]));
    const moved = good(await ana.rpc('reschedule_booking', { p_id: anaBooking, p_starts_at: slots.at(-1) }));
    const rows = good(await ana.from('bookings').select());
    assert.equal(rows.find((r) => r.id === anaBooking).status, 'rescheduled');
    assert.equal(rows.find((r) => r.id === moved).rescheduled_from, anaBooking);
    assert.ok((await slotsFor(ben)).includes(slots[0]));
    anaBooking = moved;
  });
  await ok('a failed move leaves the booking as it was', async () => {
    const other = good(await book(ben, slots[0]));
    refused(await ana.rpc('reschedule_booking', { p_id: anaBooking, p_starts_at: slots[0] }), 'slot_taken');
    assert.equal(good(await ana.from('bookings').select().eq('id', anaBooking).single()).status, 'confirmed');
    good(await ben.rpc('cancel_booking', { p_id: other }));
    assert.ok((await slotsFor(ana)).includes(slots[0]));
    assert.ok(good(await hari.from('notifications').select()).some((n) => n.title === 'ben cancelled'));
  });
  await ok('the notice period and the open booking limit hold', async () => {
    good(await hari.from('booking_settings').update({ change_notice_hours: 2160 }).eq('id', true));
    refused(await ana.rpc('cancel_booking', { p_id: anaBooking }), 'too_late');
    good(await hari.from('booking_settings').update({ change_notice_hours: settings.change_notice_hours, max_open_bookings: 1 }).eq('id', true));
    refused(await book(ana, slots[0]), 'too_many_bookings');
    good(await hari.from('booking_settings').update({ max_open_bookings: settings.max_open_bookings }).eq('id', true));
    nothing(await ana.from('booking_settings').update({ max_open_bookings: 50 }).eq('id', true).select());
  });
  await ok('days off close the calendar', async () => {
    const d = new Intl.DateTimeFormat('en-CA', { timeZone: settings.timezone }).format(new Date(slots[0]));
    good(await hari.from('days_off').insert({ day: d }));
    assert.ok(!(await slotsFor(ana)).includes(slots[0]));
    good(await hari.from('days_off').delete().eq('day', d));
    refused(await ana.from('days_off').insert({ day: d }));
  });

  console.log('Galleries');
  const gallery = good(await hari.from('galleries').insert({ client_id: ana.id, title: 'Garden', selection_limit: 2, booking_id: anaBooking }).select().single());
  const album = good(await hari.from('albums').insert({ gallery_id: gallery.id, title: 'Morning' }).select().single());
  const photos = [];
  for (let i = 0; i < 3; i++) {
    const id = crypto.randomUUID(), at = (f) => `${gallery.id}/${id}/${f}.jpg`;
    for (const [bucket, path] of [['previews', at('thumb')], ['previews', at('preview')], ['originals', at('original')]]) {
      good(await hari.storage.from(bucket).upload(path, jpg, { contentType: 'image/jpeg' }));
      paths.push([bucket, path]);
    }
    photos.push(good(await hari.from('photos').insert({ id, gallery_id: gallery.id, album_id: i ? null : album.id, file_name: 'dew.jpg', width: 1, height: 1, bytes: jpg.length, thumb_path: at('thumb'), preview_path: at('preview'), original_path: at('original'), position: i }).select().single()));
  }
  const canOpen = async (who, bucket, path) => !(await who.storage.from(bucket).createSignedUrl(path, 60)).error && !(await who.storage.from(bucket).download(path)).error;
  await ok('a draft gallery is invisible to its client', async () => {
    nothing(await ana.from('galleries').select());
    nothing(await ana.from('photos').select());
    assert.equal(await canOpen(ana, 'previews', photos[0].preview_path), false);
  });
  good(await hari.from('galleries').update({ status: 'published' }).eq('id', gallery.id));
  await ok('publishing opens it to its client only', async () => {
    assert.equal(good(await ana.from('photos').select()).length, 3);
    assert.equal(good(await ana.from('albums').select()).length, 1);
    assert.equal(good(await ana.from('galleries').select().single()).cover_photo_id, photos[0].id);
    assert.equal(await canOpen(ana, 'previews', photos[0].preview_path), true);
    for (const t of ['galleries', 'albums', 'photos']) nothing(await ben.from(t).select());
    assert.equal(await canOpen(ben, 'previews', photos[0].preview_path), false);
    assert.equal(await canOpen(anon, 'previews', photos[0].preview_path), false);
    assert.equal(good(await ana.from('notifications').select()).filter((n) => n.kind === 'gallery').length, 1);
  });
  await ok('there is no public address for a photo', async () => {
    const r = await fetch(anon.storage.from('previews').getPublicUrl(photos[0].preview_path).data.publicUrl);
    assert.ok(!r.ok);
    nothing(await ben.storage.from('previews').list(`${gallery.id}/${photos[0].id}`));
  });
  await ok('clients cannot change galleries or files', async () => {
    nothing(await ana.from('galleries').update({ selection_limit: 99 }).eq('id', gallery.id).select());
    nothing(await ana.from('photos').update({ approved_at: new Date().toISOString() }).eq('id', photos[0].id).select());
    refused(await ana.from('galleries').insert({ client_id: ana.id, title: 'Mine' }));
    refused(await ana.storage.from('previews').upload(`${gallery.id}/x.jpg`, jpg, { contentType: 'image/jpeg' }));
    await ana.storage.from('previews').remove([photos[0].preview_path]); // whatever it answers, the file must still be there
    assert.equal(await canOpen(hari, 'previews', photos[0].preview_path), true);
  });

  console.log('Favourites and selections');
  await ok('favourites only work on photos you can open', async () => {
    good(await ana.from('photo_favourites').insert({ photo_id: photos[0].id }));
    refused(await ben.from('photo_favourites').insert({ photo_id: photos[0].id }));
    refused(await ana.from('photo_favourites').insert({ photo_id: photos[1].id, client_id: ben.id }));
    nothing(await ben.from('photo_favourites').select());
    good(await ana.from('photo_favourites').delete().eq('photo_id', photos[0].id));
  });
  const pick = (who, i, on = true) => who.rpc('set_selected', { p_photo: photos[i].id, p_on: on });
  await ok('the limit holds even when picks arrive together', async () => {
    refused(await pick(ben, 0), 'not_found');
    refused(await ana.rpc('submit_selection', { p_gallery: gallery.id }), 'selection_empty');
    const tries = await Promise.all([0, 1, 2].map((i) => pick(ana, i)));
    assert.equal(tries.filter((t) => !t.error).length, 2);
    assert.equal(tries.find((t) => t.error).error.message, 'selection_full');
    for (const i of [0, 1, 2]) good(await pick(ana, i, false));
    good(await pick(ana, 0));
    good(await pick(ana, 1));
    good(await ana.rpc('set_selection_comment', { p_photo: photos[0].id, p_comment: 'Crop closer' }));
  });
  let selection;
  await ok('submitting locks it, records it and tells the photographer', async () => {
    refused(await ben.rpc('submit_selection', { p_gallery: gallery.id }), 'not_found');
    good(await ana.rpc('submit_selection', { p_gallery: gallery.id, p_note: 'Thank you' }));
    selection = good(await ana.from('photo_selections').select().single());
    assert.equal(selection.status, 'submitted');
    assert.deepEqual(selection.submissions[0].photos.map((p) => p.comment), ['Crop closer', '']);
    refused(await pick(ana, 0, false), 'selection_locked');
    refused(await ana.from('selection_items').delete().eq('selection_id', selection.id));
    nothing(await ana.from('photo_selections').update({ status: 'approved' }).eq('id', selection.id).select());
    refused(await hari.from('photo_selections').update({ submissions: [] }).eq('id', selection.id));
    assert.ok(good(await hari.from('notifications').select()).some((n) => n.title === 'Ana A submitted a selection'));
  });
  await ok('the photographer moves it along and the client hears', async () => {
    for (const status of ['in_review', 'approved', 'completed']) good(await hari.from('photo_selections').update({ status }).eq('id', selection.id));
    assert.equal(good(await ana.from('notifications').select()).filter((n) => n.kind === 'selection').length, 3);
    nothing(await ben.from('photo_selections').select());
    nothing(await ben.from('selection_items').select());
  });

  console.log('Downloads');
  await ok('nothing downloads before approval', async () => {
    assert.equal(await canOpen(ana, 'originals', photos[0].original_path), false);
    refused(await ana.rpc('request_download', { p_photo: photos[0].id, p_version: 'full' }), 'not_ready');
    refused(await ana.rpc('request_zip', { p_gallery: gallery.id, p_version: 'web' }), 'not_ready');
  });
  good(await hari.from('photos').update({ approved_at: new Date().toISOString() }).in('id', [photos[0].id, photos[1].id]));
  await ok('approved photos download, for their client only, and are logged', async () => {
    const [d] = good(await ana.rpc('request_download', { p_photo: photos[0].id, p_version: 'full' }));
    const link = good(await ana.storage.from(d.bucket).createSignedUrl(d.path, 60, { download: d.name }));
    assert.equal((await (await fetch(link.signedUrl)).arrayBuffer()).byteLength, jpg.length);
    assert.equal(await canOpen(ana, 'originals', photos[2].original_path), false);
    assert.equal(await canOpen(ben, 'originals', photos[0].original_path), false);
    refused(await ben.rpc('request_download', { p_photo: photos[0].id, p_version: 'web' }), 'not_ready');
    refused(await ben.rpc('request_zip', { p_gallery: gallery.id, p_version: 'web' }), 'not_ready');
    assert.equal(good(await ana.from('download_logs').select()).length, 1);
    nothing(await ben.from('download_logs').select());
    assert.equal(good(await ana.from('notifications').select()).filter((n) => n.kind === 'downloads').length, 1);
  });
  const zip = (t) => fetch(`${url}/functions/v1/download-zip?ticket=${t}`);
  await ok('a ZIP holds only approved photos and its link works once', async () => {
    const ticket = good(await ana.rpc('request_zip', { p_gallery: gallery.id, p_version: 'full' }));
    refused(await ana.from('download_tickets').select());
    refused(await ana.rpc('redeem_ticket', { p_id: ticket }));
    const r = await zip(ticket);
    const bytes = Buffer.from(await r.arrayBuffer());
    assert.equal(r.status, 200, bytes.toString('utf8', 0, 300));
    const body = bytes.toString('latin1');
    assert.equal(body.split('PK\x01\x02').length - 1, 2);
    assert.ok(body.includes('dew.jpg') && body.includes('dew (2).jpg'));
    assert.equal((await zip(ticket)).status, 410);
    assert.equal((await zip(crypto.randomUUID())).status, 410);
    assert.equal((await zip('x')).status, 400);
  });
  await ok('an expired gallery closes its photos', async () => {
    good(await hari.from('galleries').update({ expires_on: day(-2) }).eq('id', gallery.id));
    assert.equal(good(await ana.from('galleries').select()).length, 1);
    nothing(await ana.from('photos').select());
    assert.equal(await canOpen(ana, 'previews', photos[0].preview_path), false);
    refused(await ana.rpc('request_download', { p_photo: photos[0].id, p_version: 'full' }), 'not_ready');
    good(await hari.from('galleries').update({ expires_on: null }).eq('id', gallery.id));
  });

  console.log('Messages');
  await ok('a conversation stays between its client and the photographer', async () => {
    refused(await ben.rpc('start_conversation', { p_subject: 'Hi', p_body: 'x', p_booking: anaBooking }), 'not_found');
    const onMessage = (who, fn) => new Promise((resolve) => {
      who.channel('t').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, fn).subscribe((s) => s === 'SUBSCRIBED' && resolve());
    });
    let hear;
    const heard = new Promise((resolve) => { hear = resolve; });
    const spied = [];
    await Promise.all([onMessage(ana, (m) => m.new.from_admin && hear(m.new.body)), onMessage(ben, (m) => spied.push(m))]);
    const c = good(await ana.rpc('start_conversation', { p_subject: 'Parking', p_body: 'Where do we park?', p_booking: anaBooking }));
    refused(await ben.rpc('send_message', { p_conversation: c, p_body: 'hello' }), 'not_found');
    refused(await ana.from('messages').insert({ conversation_id: c, from_admin: true, body: 'fake' }));
    nothing(await ben.from('messages').select());
    nothing(await ben.from('conversations').select());
    // Realtime can take a moment to join, so reply until it is heard.
    let body;
    for (let i = 0; i < 20 && !body; i++) {
      good(await hari.rpc('send_message', { p_conversation: c, p_body: 'By the gate' }));
      body = await Promise.race([heard, new Promise((r) => setTimeout(r, 1000))]);
    }
    assert.equal(body, 'By the gate');
    assert.deepEqual(spied, []);
    const row = good(await ana.from('conversations').select().single());
    assert.ok(row.last_from_admin && row.client_read_at < row.last_message_at);
    assert.equal(good(await ana.from('notifications').select()).filter((n) => n.kind === 'message').length, 1);
    good(await ana.rpc('read_conversation', { p_conversation: c }));
    assert.ok(good(await ana.from('conversations').select().single()).client_read_at >= row.last_message_at);
  });
  await ok('avatars are private to their owner and the photographer', async () => {
    const path = `${ana.id}/me.jpg`;
    good(await ana.storage.from('avatars').upload(path, jpg, { contentType: 'image/jpeg' }));
    paths.push(['avatars', path]);
    refused(await ben.storage.from('avatars').upload(`${ana.id}/no.jpg`, jpg, { contentType: 'image/jpeg' }));
    assert.deepEqual([await canOpen(ana, 'avatars', path), await canOpen(hari, 'avatars', path), await canOpen(ben, 'avatars', path)], [true, true, false]);
  });
  await ok('notifications are yours alone, and only their read mark can change', async () => {
    assert.ok(good(await ben.from('notifications').select()).every((n) => n.user_id === ben.id));
    refused(await ana.from('notifications').update({ title: 'x' }).eq('user_id', ana.id));
    good(await ana.from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null));
  });
  console.log(`\nportal backend ok, ${passed} checks`);
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  if (settings) await root.from('booking_settings').update(settings).eq('id', true);
  for (const bucket of new Set(paths.map((p) => p[0]))) await root.storage.from(bucket).remove(paths.filter((p) => p[0] === bucket).map((p) => p[1]));
  for (const id of made) await root.auth.admin.deleteUser(id);
}
process.exit(); // open realtime sockets would keep Node running
