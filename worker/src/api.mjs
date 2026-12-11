import { readJson, parseRsvp, parseGuestbook, parseLead } from './validate.mjs';

const json = (status, body, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });
const error = (status, message, headers) => json(status, { ok: false, error: message }, headers);
const now = () => new Date().toISOString();

async function eventConfig(env, slug) {
  const res = await env.ASSETS.fetch(new Request(`https://assets.local/${slug}/event.json`));
  if (res.status !== 200) return null;
  try {
    return await res.json();
  } catch {
    return null;
  }
}

// Returns { stop } with a Response when the request must stop here, else { stop: null, sample }.
// Sample (showcase) events are demos: submissions are accepted but never stored, so the
// public showcases cannot be filled with spam or abuse that prospective vendors would see.
async function gate(env, slug, feature) {
  const cfg = await eventConfig(env, slug);
  if (!cfg) return { stop: error(404, 'Event not found') };
  if (!cfg[feature]) return { stop: error(403, `${feature} is not enabled for this event`) };
  return { stop: null, sample: Boolean(cfg.sample) };
}

async function postRsvp(request, env) {
  const body = await readJson(request);
  if (!body.ok) return error(body.status, body.error);
  if (body.body.website) return json(200, { ok: true });
  const p = parseRsvp(body.body);
  if (!p.ok) return error(400, p.error);
  const { stop, sample } = await gate(env, p.value.slug, 'rsvp');
  if (stop) return stop;
  if (sample) return json(200, { ok: true });
  const v = p.value;
  await env.DB.prepare(
    `INSERT INTO rsvps (slug, name, email, attending, party_size, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (slug, email) DO UPDATE SET name = excluded.name, attending = excluded.attending,
       party_size = excluded.party_size, note = excluded.note, created_at = excluded.created_at`,
  ).bind(v.slug, v.name, v.email, v.attending ? 1 : 0, v.party_size, v.note, now()).run();
  return json(200, { ok: true });
}

async function postGuestbook(request, env) {
  const body = await readJson(request);
  if (!body.ok) return error(body.status, body.error);
  if (body.body.website) return json(200, { ok: true });
  const p = parseGuestbook(body.body);
  if (!p.ok) return error(400, p.error);
  const { stop, sample } = await gate(env, p.value.slug, 'guestbook');
  if (stop) return stop;
  if (sample) return json(200, { ok: true });
  await env.DB.prepare('INSERT INTO guestbook (slug, name, message, created_at) VALUES (?, ?, ?, ?)')
    .bind(p.value.slug, p.value.name, p.value.message, now()).run();
  return json(200, { ok: true });
}

async function getGuestbook(request, env) {
  const slug = new URL(request.url).searchParams.get('slug');
  if (!slug) return error(400, 'slug is required');
  const { stop, sample } = await gate(env, slug, 'guestbook');
  if (stop) return stop;
  if (sample) return json(200, { ok: true, entries: [] });
  const { results } = await env.DB.prepare(
    'SELECT name, message, created_at FROM guestbook WHERE slug = ? ORDER BY id DESC LIMIT 200',
  ).bind(slug).all();
  return json(200, { ok: true, entries: results });
}

async function postLead(request, env) {
  const body = await readJson(request);
  if (!body.ok) return error(body.status, body.error);
  if (body.body.website) return json(200, { ok: true });
  const p = parseLead(body.body);
  if (!p.ok) return error(400, p.error);
  const v = p.value;
  await env.DB.prepare('INSERT INTO leads (kind, name, email, payload, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(v.kind, v.name, v.email, v.payload, now()).run();
  return json(200, { ok: true });
}

const ROUTES = {
  '/api/rsvp': { POST: postRsvp },
  '/api/guestbook': { POST: postGuestbook, GET: getGuestbook },
  '/api/lead': { POST: postLead },
};

export async function handleApi(request, env, path) {
  const route = ROUTES[path];
  if (!route) return error(404, 'Not found');
  const fn = route[request.method];
  if (!fn) return error(405, 'Method not allowed', { allow: Object.keys(route).join(', ') });
  return fn(request, env);
}
