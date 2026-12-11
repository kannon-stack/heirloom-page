import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleApi } from '../worker/src/api.mjs';
import { makeDb } from './helpers/d1-sqlite.mjs';

const events = {
  '/sarah-and-tom/event.json': { rsvp: true, guestbook: true },
  '/quiet-event/event.json': { rsvp: false, guestbook: false },
  '/demo-event/event.json': { rsvp: true, guestbook: true, sample: true },
};

function makeEnv() {
  const db = makeDb();
  return {
    DB: db,
    raw: db.raw,
    ASSETS: {
      async fetch(req) {
        const p = new URL(req.url).pathname;
        return p in events ? new Response(JSON.stringify(events[p])) : new Response('nf', { status: 404 });
      },
    },
  };
}

async function call(env, method, path, body, query = '') {
  const init = { method };
  if (body !== undefined) init.body = typeof body === 'string' ? body : JSON.stringify(body);
  const res = await handleApi(new Request(`https://memoryweb.test${path}${query}`, init), env, path);
  let json = null;
  try { json = await res.clone().json(); } catch {}
  return { res, json };
}

const rsvp = (o = {}) => ({ slug: 'sarah-and-tom', name: 'Ann', email: 'ann@example.com', attending: true, party_size: 2, ...o });
const count = (env, table) => env.raw.prepare(`select count(*) as n from ${table}`).get().n;

test('valid RSVP is stored', async () => {
  const env = makeEnv();
  const { res, json } = await call(env, 'POST', '/api/rsvp', rsvp({ note: 'Allergic to nuts' }));
  assert.equal(res.status, 200);
  assert.deepEqual(json, { ok: true });
  assert.equal(res.headers.get('content-type'), 'application/json');
  const row = env.raw.prepare('select * from rsvps').get();
  assert.equal(row.slug, 'sarah-and-tom');
  assert.equal(row.email, 'ann@example.com');
  assert.equal(row.attending, 1);
  assert.equal(row.party_size, 2);
  assert.equal(row.note, 'Allergic to nuts');
});

test('the same email RSVPing again updates the row (case-insensitive)', async () => {
  const env = makeEnv();
  await call(env, 'POST', '/api/rsvp', rsvp());
  const { res } = await call(env, 'POST', '/api/rsvp', rsvp({ email: 'ANN@Example.com', party_size: 4, attending: false }));
  assert.equal(res.status, 200);
  assert.equal(count(env, 'rsvps'), 1);
  const row = env.raw.prepare('select * from rsvps').get();
  assert.equal(row.party_size, 4);
  assert.equal(row.attending, 0);
});

test('RSVP for an unknown event is 404 and for a disabled feature is 403', async () => {
  const env = makeEnv();
  assert.equal((await call(env, 'POST', '/api/rsvp', rsvp({ slug: 'nobody-here' }))).res.status, 404);
  assert.equal((await call(env, 'POST', '/api/rsvp', rsvp({ slug: 'quiet-event' }))).res.status, 403);
  assert.equal(count(env, 'rsvps'), 0);
});

test('RSVP validation rejects bad input', async () => {
  const env = makeEnv();
  const bad = [
    rsvp({ party_size: 21 }), rsvp({ party_size: 0 }), rsvp({ party_size: 1.5 }), rsvp({ party_size: '2' }),
    rsvp({ attending: 'yes' }), rsvp({ name: '' }), rsvp({ name: 'x'.repeat(101) }),
    rsvp({ email: 'nope' }), rsvp({ email: 'a'.repeat(250) + '@x.io' }), rsvp({ note: 'x'.repeat(1001) }),
    rsvp({ slug: 'Bad_Slug' }),
  ];
  for (const b of bad) assert.equal((await call(env, 'POST', '/api/rsvp', b)).res.status, 400, JSON.stringify(b).slice(0, 80));
  assert.equal(count(env, 'rsvps'), 0);
});

test('guestbook round trip returns text verbatim as JSON, newest first', async () => {
  const env = makeEnv();
  const nasty = '<script>alert(1)</script>';
  await call(env, 'POST', '/api/guestbook', { slug: 'sarah-and-tom', name: 'Bob', message: 'first' });
  const post = await call(env, 'POST', '/api/guestbook', { slug: 'sarah-and-tom', name: '<b>Eve</b>', message: nasty });
  assert.equal(post.res.status, 200);
  const { res, json } = await call(env, 'GET', '/api/guestbook', undefined, '?slug=sarah-and-tom');
  assert.equal(res.status, 200);
  assert.equal(json.ok, true);
  assert.equal(json.entries.length, 2);
  assert.equal(json.entries[0].message, nasty);
  assert.equal(json.entries[0].name, '<b>Eve</b>');
  assert.equal(json.entries[1].message, 'first');
  assert.ok(json.entries[0].created_at);
});

test('guestbook GET needs a known slug; disabled guestbook is 403', async () => {
  const env = makeEnv();
  assert.equal((await call(env, 'GET', '/api/guestbook')).res.status, 400);
  assert.equal((await call(env, 'GET', '/api/guestbook', undefined, '?slug=nobody-here')).res.status, 404);
  assert.equal((await call(env, 'GET', '/api/guestbook', undefined, '?slug=quiet-event')).res.status, 403);
  assert.equal((await call(env, 'POST', '/api/guestbook', { slug: 'quiet-event', name: 'a', message: 'b' })).res.status, 403);
});

test('guestbook validation rejects bad input', async () => {
  const env = makeEnv();
  for (const b of [
    { slug: 'sarah-and-tom', name: '', message: 'x' },
    { slug: 'sarah-and-tom', name: 'a', message: '' },
    { slug: 'sarah-and-tom', name: 'a', message: 'x'.repeat(1001) },
  ]) assert.equal((await call(env, 'POST', '/api/guestbook', b)).res.status, 400);
  assert.equal(count(env, 'guestbook'), 0);
});

test('oversized body is 413 and bad JSON is 400', async () => {
  const env = makeEnv();
  assert.equal((await call(env, 'POST', '/api/rsvp', rsvp({ note: 'x'.repeat(9000) }))).res.status, 413);
  assert.equal((await call(env, 'POST', '/api/rsvp', '{not json')).res.status, 400);
  assert.equal((await call(env, 'POST', '/api/rsvp', '[]')).res.status, 400);
  assert.equal((await call(env, 'POST', '/api/rsvp', '')).res.status, 400);
});

test('wrong method is 405 with Allow, unknown path is 404', async () => {
  const env = makeEnv();
  const get = await call(env, 'GET', '/api/rsvp');
  assert.equal(get.res.status, 405);
  assert.ok(get.res.headers.get('allow'));
  assert.equal((await call(env, 'DELETE', '/api/guestbook')).res.status, 405);
  assert.equal((await call(env, 'POST', '/api/nope', {})).res.status, 404);
});

test('a filled honeypot is accepted silently and stores nothing', async () => {
  const env = makeEnv();
  const a = await call(env, 'POST', '/api/rsvp', rsvp({ website: 'http://spam.example' }));
  const b = await call(env, 'POST', '/api/guestbook', { slug: 'sarah-and-tom', name: 'bot', message: 'buy', website: 'x' });
  const c = await call(env, 'POST', '/api/lead', { kind: 'contact', name: 'bot', email: 'b@x.io', website: 'x' });
  for (const r of [a, b, c]) {
    assert.equal(r.res.status, 200);
    assert.deepEqual(r.json, { ok: true });
  }
  assert.equal(count(env, 'rsvps') + count(env, 'guestbook') + count(env, 'leads'), 0);
});

test('a lead round-trips with its payload', async () => {
  const env = makeEnv();
  const payload = { event_type: 'wedding', story: 'We met <3 in "2019" & 💍' };
  const { res, json } = await call(env, 'POST', '/api/lead', { kind: 'intake', name: 'Sarah', email: 'sarah@example.com', payload });
  assert.equal(res.status, 200);
  assert.deepEqual(json, { ok: true });
  const row = env.raw.prepare('select * from leads').get();
  assert.equal(row.kind, 'intake');
  assert.equal(row.name, 'Sarah');
  assert.equal(row.email, 'sarah@example.com');
  assert.deepEqual(JSON.parse(row.payload), payload);
  assert.ok(row.created_at);
});

test('lead validation: kind, required fields, payload size', async () => {
  const env = makeEnv();
  const ok = { kind: 'contact', name: 'A', email: 'a@b.co' };
  assert.equal((await call(env, 'POST', '/api/lead', { ...ok, kind: 'bogus' })).res.status, 400);
  assert.equal((await call(env, 'POST', '/api/lead', { ...ok, name: '' })).res.status, 400);
  assert.equal((await call(env, 'POST', '/api/lead', { ...ok, email: 'nope' })).res.status, 400);
  assert.equal((await call(env, 'POST', '/api/lead', { ...ok, payload: 'string' })).res.status, 400);
  assert.equal((await call(env, 'POST', '/api/lead', { ...ok, payload: { blob: 'x'.repeat(7000) } })).res.status, 400);
  assert.equal(count(env, 'leads'), 0);
  assert.equal((await call(env, 'POST', '/api/lead', ok)).res.status, 200);
});

test('sample (demo) events accept submissions but store nothing, so showcases cannot collect public spam', async () => {
  const env = makeEnv();
  const r1 = await call(env, 'POST', '/api/rsvp', rsvp({ slug: 'demo-event' }));
  assert.equal(r1.res.status, 200);
  assert.equal(r1.json.ok, true);
  const r2 = await call(env, 'POST', '/api/guestbook', { slug: 'demo-event', name: 'Visitor', message: 'Hello' });
  assert.equal(r2.res.status, 200);
  assert.equal(r2.json.ok, true);
  assert.equal(count(env, 'rsvps'), 0);
  assert.equal(count(env, 'guestbook'), 0);
  const g = await call(env, 'GET', '/api/guestbook', undefined, '?slug=demo-event');
  assert.deepEqual(g.json.entries, []);
});

test('sample events still reject invalid submissions like real ones', async () => {
  const env = makeEnv();
  const { res } = await call(env, 'POST', '/api/rsvp', rsvp({ slug: 'demo-event', email: 'not-an-email' }));
  assert.equal(res.status, 400);
});
