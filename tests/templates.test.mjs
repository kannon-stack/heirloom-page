import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { validateContent, TEMPLATES } from '../scripts/lib/validate.mjs';

const fixture = (n) => JSON.parse(readFileSync(new URL(`./fixtures/${n}.json`, import.meta.url), 'utf8'));
const full = fixture('full');
const base = fixture('base');

// Templates that exist so far; Task 11 asserts this equals TEMPLATES.
export const IMPLEMENTED = ['wedding', 'milestone', 'baby'];

async function renderer(name) {
  const mod = await import(pathToFileURL(join(import.meta.dirname, '..', 'templates', name, 'render.mjs')).href);
  return mod.default;
}

test('fixtures are valid content for every template', () => {
  for (const t of TEMPLATES) {
    assert.deepEqual(validateContent({ ...full, template: t }), { ok: true });
    assert.deepEqual(validateContent({ ...base, template: t }), { ok: true });
  }
});

for (const name of IMPLEMENTED) {
  test(`${name}: full content renders a complete, escaped, noindex page`, async () => {
    const render = await renderer(name);
    const out = render({ ...full, template: name });
    assert.ok(out.startsWith('<!doctype html>'));
    assert.ok(out.includes('noindex'));
    assert.ok(out.includes('Sarah &amp; Tom'));
    assert.ok(!out.includes('<title>Sarah & Tom'));
    assert.ok(out.includes('Sample site by Heirloom Page'));
    const order = ['class="hero"', 'class="story"', 'class="schedule"', 'class="venue"', 'class="gallery"', 'class="rsvp"', 'class="guestbook"'];
    const at = order.map((s) => out.indexOf(s));
    assert.ok(at.every((i) => i >= 0), `all sections present: ${at}`);
    assert.deepEqual([...at].sort((a, b) => a - b), at, 'sections appear in order');
  });

  test(`${name}: base-only content renders no empty sections, images or forms`, async () => {
    const render = await renderer(name);
    const out = render({ ...base, template: name });
    assert.ok(out.includes('Sarah &amp; Tom'));
    assert.ok(out.includes('June 12, 2027'));
    assert.ok(!out.includes('<img'));
    assert.ok(!out.includes('<form'));
    assert.ok(!/<section[^>]*>\s*<\/section>/.test(out));
    assert.ok(!out.includes('Sample site'));
  });
}

test('every launch template is implemented', () => {
  assert.deepEqual([...IMPLEMENTED].sort(), [...TEMPLATES].sort());
});

test('a theme becomes a body class on every template; no theme means a bare body', async () => {
  for (const name of IMPLEMENTED) {
    const render = await renderer(name);
    assert.ok(render({ ...full, template: name, theme: 'blush' }).includes('<body class="theme-blush">'), name);
    assert.ok(render({ ...full, template: name }).includes('<body>'), name);
  }
});

test('baby style defines the three soft themes', () => {
  const css = readFileSync(new URL('../templates/baby/style.css', import.meta.url), 'utf8');
  for (const t of ['.theme-blush', '.theme-sage', '.theme-sky']) assert.ok(css.includes(t), t);
});
