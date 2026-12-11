import { SLUG_RE, RESERVED_SLUGS } from '../../scripts/lib/validate.mjs';

export const MAX_BODY_BYTES = 8192;
const MAX_PAYLOAD_BYTES = 6144;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const LEAD_KINDS = ['contact', 'partner', 'intake'];

const bytes = (s) => new TextEncoder().encode(s).length;
const fail = (error) => ({ ok: false, error });

export async function readJson(request, maxBytes = MAX_BODY_BYTES) {
  const declared = Number(request.headers.get('content-length'));
  if (declared && declared > maxBytes) return { ok: false, status: 413, error: 'Request too large' };
  const text = await request.text();
  if (bytes(text) > maxBytes) return { ok: false, status: 413, error: 'Request too large' };
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return { ok: false, status: 400, error: 'Invalid JSON' };
  }
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, status: 400, error: 'Invalid JSON' };
  }
  return { ok: true, body };
}

function text(v, field, { min = 1, max }) {
  if (typeof v !== 'string') return fail(`${field} is required`);
  const t = v.trim();
  if (t.length < min) return fail(`${field} is required`);
  if (t.length > max) return fail(`${field} is too long`);
  return { ok: true, value: t };
}

function slugOf(v) {
  if (typeof v !== 'string' || v.length < 3 || v.length > 40 || !SLUG_RE.test(v) || RESERVED_SLUGS.includes(v)) {
    return fail('Invalid event');
  }
  return { ok: true, value: v };
}

function emailOf(v) {
  const t = text(v, 'email', { max: 254 });
  if (!t.ok) return t;
  const e = t.value.toLowerCase();
  return EMAIL_RE.test(e) ? { ok: true, value: e } : fail('Please enter a valid email');
}

function firstError(...results) {
  return results.find((r) => !r.ok);
}

export function parseRsvp(body) {
  const slug = slugOf(body.slug);
  const name = text(body.name, 'name', { max: 100 });
  const email = emailOf(body.email);
  const err = firstError(slug, name, email);
  if (err) return err;
  if (typeof body.attending !== 'boolean') return fail('attending must be true or false');
  const size = body.party_size === undefined ? 1 : body.party_size;
  if (!Number.isInteger(size) || size < 1 || size > 20) return fail('party_size must be a whole number from 1 to 20');
  let note = null;
  if (body.note !== undefined && body.note !== null && body.note !== '') {
    const n = text(body.note, 'note', { max: 1000 });
    if (!n.ok) return n;
    note = n.value;
  }
  return { ok: true, value: { slug: slug.value, name: name.value, email: email.value, attending: body.attending, party_size: size, note } };
}

export function parseGuestbook(body) {
  const slug = slugOf(body.slug);
  const name = text(body.name, 'name', { max: 100 });
  const message = text(body.message, 'message', { max: 1000 });
  const err = firstError(slug, name, message);
  if (err) return err;
  return { ok: true, value: { slug: slug.value, name: name.value, message: message.value } };
}

export function parseLead(body) {
  if (!LEAD_KINDS.includes(body.kind)) return fail('Invalid kind');
  const name = text(body.name, 'name', { max: 100 });
  const email = emailOf(body.email);
  const err = firstError(name, email);
  if (err) return err;
  let payload = {};
  if (body.payload !== undefined) {
    if (body.payload === null || typeof body.payload !== 'object' || Array.isArray(body.payload)) {
      return fail('payload must be an object');
    }
    payload = body.payload;
  }
  const json = JSON.stringify(payload);
  if (bytes(json) > MAX_PAYLOAD_BYTES) return fail('payload is too large');
  return { ok: true, value: { kind: body.kind, name: name.value, email: email.value, payload: json } };
}
