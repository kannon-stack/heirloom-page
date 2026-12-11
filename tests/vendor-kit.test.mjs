import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const doc = (f) => readFileSync(join(root, 'vendor', f), 'utf8');
const FILES = ['one-pager.md', 'pitch-script.md', 'pilot-offer.md', 'wholesale-price-sheet.md', 'partner-agreement-draft.md', 'README.md'];

test('every vendor kit file exists', () => {
  for (const f of FILES) assert.ok(existsSync(join(root, 'vendor', f)), f);
});

test('the partner agreement covers every clause in the design and is marked as a draft', () => {
  const a = doc('partner-agreement-draft.md');
  for (const h of ['## Pricing', '## Turnaround', '## Client relationship', '## Photos and data', '## Revisions', '## Refunds', '## Renewals', '## Term']) {
    assert.ok(a.includes(h), h);
  }
  assert.ok(a.includes('DRAFT — not legal advice; review before use'));
  assert.ok(a.includes('$195'));
  assert.ok(/90 days/.test(a), 'archive rule');
  assert.ok(/bills? .*renewal/i.test(a), 'Memory Web bills renewals directly');
});

test('wholesale sheet: Celebrate at $195, Keepsake not wholesale', () => {
  const w = doc('wholesale-price-sheet.md');
  assert.ok(w.includes('$195'));
  assert.ok(w.includes('$349'));
  assert.ok(/Keepsake[^\n]*not (offered|available|sold)/i.test(w));
});

test('pilot offer has the testimonial and a 30-day feedback window', () => {
  const p = doc('pilot-offer.md');
  assert.ok(/testimonial/i.test(p));
  assert.ok(/30[- ]day/i.test(p));
  assert.ok(/free/i.test(p));
});

test('one-pager states the wholesale price, turnaround and branding options', () => {
  const o = doc('one-pager.md');
  assert.ok(o.includes('$195'));
  assert.ok(/48(–|-)72 hours/.test(o));
  assert.ok(/co-branded/i.test(o));
  assert.ok(/white-label/i.test(o));
});

test('the pitch script has an opener and five objection answers', () => {
  const s = doc('pitch-script.md');
  assert.ok(s.includes('## Opener'));
  assert.equal((s.match(/^### Objection:/gm) || []).length, 5);
});
