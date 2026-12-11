import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../scripts/build.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
let out;
const page = (n) => readFileSync(join(out, '_site', n), 'utf8');

before(async () => {
  out = mkdtempSync(join(tmpdir(), 'mw-site-'));
  await build({ root, out });
});

test('all marketing pages and assets are built into _site', () => {
  for (const f of ['index.html', 'partners.html', 'intake.html', 'style.css', 'client.js']) {
    assert.ok(existsSync(join(out, '_site', f)), f);
  }
});

test('home shows the two launch tiers with prices, not Signature', () => {
  const home = page('index.html');
  for (const s of ['Keepsake', '$149', 'Celebrate', '$349']) assert.ok(home.includes(s), s);
  assert.ok(!home.includes('Signature'));
});

test('home links the three showcase sites and the partner page', () => {
  const home = page('index.html');
  for (const slug of ['sarah-and-tom', 'marcus-turns-40', 'baby-rivera']) assert.ok(home.includes(`/s/${slug}/`), slug);
  assert.ok(home.includes('partners.html'));
  assert.ok(home.includes('intake.html'));
});

test('partners page states the pilot offer and the wholesale price', () => {
  const p = page('partners.html');
  assert.ok(/pilot/i.test(p));
  assert.ok(p.includes('$195'));
  assert.ok(/testimonial/i.test(p));
  assert.ok(/48(&ndash;|-|–)72 hours/.test(p));
});

test('every form posts a known kind and carries the honeypot', () => {
  for (const n of ['index.html', 'partners.html', 'intake.html']) {
    const html = page(n);
    const forms = html.match(/<form[^>]*>/g) || [];
    assert.ok(forms.length >= 1, `${n} has a form`);
    for (const f of forms) assert.match(f, /data-kind="(contact|partner|intake)"/);
    const bodies = html.split('<form').slice(1);
    for (const b of bodies) assert.ok(b.includes('name="website"'), `${n}: honeypot`);
  }
});

test('the intake form has every field the intake-to-content doc maps', () => {
  const doc = readFileSync(join(root, 'docs', 'intake-to-content.md'), 'utf8');
  const keys = new Set();
  for (const line of doc.split('\n')) {
    if (!line.startsWith('| `')) continue;
    const firstCell = line.split('|')[1];
    for (const m of firstCell.matchAll(/`([a-z_]+)`/g)) keys.add(m[1]);
  }
  assert.ok(keys.size >= 14, `found ${keys.size} mapped fields`);
  const intake = page('intake.html');
  for (const k of keys) assert.ok(intake.includes(`name="${k}"`), `intake.html is missing name="${k}"`);
  assert.ok(intake.includes('name="name"') && intake.includes('name="email"'));
});

test('client.js posts to /api/lead and never uses innerHTML', () => {
  const js = page('client.js');
  assert.ok(js.includes('/api/lead'));
  assert.ok(js.includes('textContent'));
  assert.ok(!js.includes('innerHTML'));
});

test('marketing pages are indexable (no noindex)', () => {
  for (const n of ['index.html', 'partners.html', 'intake.html']) assert.ok(!page(n).includes('noindex'), n);
});
