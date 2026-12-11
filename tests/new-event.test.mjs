import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { scaffoldEvent, parseCli } from '../scripts/new-event.mjs';
import { validateContent } from '../scripts/lib/validate.mjs';

const root = () => mkdtempSync(join(tmpdir(), 'mw-new-'));
const args = { template: 'wedding', slug: 'sarah-and-tom', title: 'Sarah & Tom', date: '2027-06-12' };

test('scaffolds a valid content.json and a photos folder, returning the event dir', () => {
  const r = root();
  const dir = scaffoldEvent(args, r);
  assert.equal(dir, join(r, 'events', 'sarah-and-tom'));
  const content = JSON.parse(readFileSync(join(dir, 'content.json'), 'utf8'));
  assert.deepEqual(validateContent(content), { ok: true });
  assert.ok(existsSync(join(dir, 'photos', '.gitkeep')));
  for (const k of ['headline', 'story', 'location', 'schedule', 'photos', 'rsvp', 'guestbook', 'sample']) {
    assert.ok(k in content, `${k} present for the builder to fill in`);
  }
});

test('title is preserved exactly, including quotes, ampersands and emoji', () => {
  const r = root();
  const dir = scaffoldEvent({ ...args, title: 'Sarah & Tom "💍"' }, r);
  assert.equal(JSON.parse(readFileSync(join(dir, 'content.json'), 'utf8')).title, 'Sarah & Tom "💍"');
});

test('an existing slug is refused and left untouched', () => {
  const r = root();
  const dir = scaffoldEvent(args, r);
  writeFileSync(join(dir, 'content.json'), '{"keep":"me"}');
  assert.throws(() => scaffoldEvent(args, r), /exists/i);
  assert.equal(readFileSync(join(dir, 'content.json'), 'utf8'), '{"keep":"me"}');
});

test('invalid slug, template or date throws and creates nothing', () => {
  const r = root();
  for (const bad of [{ slug: 'Bad' }, { slug: 'www' }, { template: 'nope' }, { date: '2027-02-30' }, { title: '' }]) {
    assert.throws(() => scaffoldEvent({ ...args, ...bad }, r), /./);
  }
  assert.ok(!existsSync(join(r, 'events')), 'no events folder was created');
});

test('parseCli reads the four flags and rejects missing ones', () => {
  assert.deepEqual(
    parseCli(['--template', 'wedding', '--slug', 'a-b', '--title', 'T', '--date', '2027-01-01']),
    { template: 'wedding', slug: 'a-b', title: 'T', date: '2027-01-01' },
  );
  assert.throws(() => parseCli(['--template', 'wedding']), /--slug/);
});
