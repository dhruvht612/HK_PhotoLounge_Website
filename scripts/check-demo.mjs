// Takes the portal demo through a visit: booking, choosing photos, downloads and messages.
import assert from 'node:assert/strict';
import { runnerImport } from 'vite';

const { module } = await runnerImport('./src/portal/demo.ts');
const db = module.demoClient();
const get = async (q) => { const { data, error } = await q; assert.equal(error, null); return data; };
const refused = async (q, code) => assert.equal((await q).error?.message, code);
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

// Booking: a taken time is refused, moving keeps the history, and only three can be open.
const slots = () => get(db.rpc('open_slots', { p_service: 'macro', p_from: day(20), p_to: day(40) }));
const book = (at) => db.rpc('book_session', { p_service: 'macro', p_starts_at: at, p_location: 'Park', p_requests: '', p_phone: '' });
const free = await slots();
const id = await get(book(free[0]));
await refused(book(free[0]), 'slot_taken');
assert.ok(!(await slots()).includes(free[0]));
const moved = await get(db.rpc('reschedule_booking', { p_id: id, p_starts_at: free.at(-1) }));
assert.equal((await get(db.from('bookings').select().eq('id', id).single())).status, 'rescheduled');
assert.equal((await get(db.from('bookings').select().eq('id', moved).single())).services.title, 'Macro Photography');
await get(book(free[0]));
await refused(book(free.at(-9)), 'too_many_bookings');
await get(db.rpc('cancel_booking', { p_id: moved }));
assert.ok((await slots()).includes(free.at(-1)));

// Choosing photos: the limit holds, and submitting locks the selection.
const [g] = await get(db.from('galleries').select().order('published_at', { ascending: false }));
assert.match(g.id, /^[0-9a-f-]{36}$/); // what the page address accepts
const shots = await get(db.from('photos').select().eq('gallery_id', g.id).order('position'));
const pick = (p, p_on = true) => db.rpc('set_selected', { p_photo: p.id, p_on });
for (const p of shots.slice(0, g.selection_limit)) await get(pick(p));
await refused(pick(shots[g.selection_limit]), 'selection_full');
await get(db.rpc('submit_selection', { p_gallery: g.id, p_note: 'Thanks' }));
await refused(pick(shots[0], false), 'selection_locked');

// Downloads wait for approval.
await refused(db.rpc('request_download', { p_photo: shots[0].id, p_version: 'full' }), 'not_ready');
const [ready] = await get(db.from('photos').select().not('approved_at', 'is', null));
assert.ok((await get(db.rpc('request_download', { p_photo: ready.id, p_version: 'web' })))[0].name.endsWith('-web.jpg'));

// Messages: an answer arrives and the page is told.
const talk = await get(db.rpc('start_conversation', { p_subject: 'Hello', p_body: 'A question' }));
await new Promise((done) => db.channel().on('postgres_changes', { table: 'notifications' }, async () => {
  if ((await get(db.from('notifications').select().eq('link', `/portal/messages?open=${talk}`))).length) done();
}).subscribe());
const thread = await get(db.from('messages').select().eq('conversation_id', talk).order('created_at'));
assert.deepEqual(thread.map((m) => m.from_admin), [false, true]);
console.log('portal demo ok');
