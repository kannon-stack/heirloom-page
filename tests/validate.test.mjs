import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateContent, SLUG_RE, RESERVED_SLUGS, TEMPLATES } from '../scripts/lib/validate.mjs';

const base = { template: 'wedding', slug: 'sarah-and-tom', title: 'Sarah & Tom', date: '2027-06-12' };
const bad = (patch) => validateContent({ ...base, ...patch });

test('exports the launch templates and reserved slugs', () => {
  assert.deepEqual(TEMPLATES, ['wedding', 'milestone', 'baby']);
  for (const r of ['www', 'api', 'admin', 's', '_site', 'app', 'mail']) assert.ok(RESERVED_SLUGS.includes(r));
  assert.ok(SLUG_RE.test('sarah-and-tom'));
});

test('minimal valid content is ok', () => {
  assert.deepEqual(validateContent(base), { ok: true });
});

test('rejects bad slugs', () => {
  for (const slug of ['Sarah', 'ab', 'sarah_tom', '-sarah', 'x'.repeat(41), ...RESERVED_SLUGS]) {
    assert.equal(bad({ slug }).ok, false, `slug ${slug} should fail`);
  }
});

test('error names the failing field', () => {
  const r = bad({ slug: 'Sarah' });
  assert.ok(r.errors.some((e) => e.includes('slug')));
});

test('rejects unknown template and bad dates', () => {
  assert.equal(bad({ template: 'unknown' }).ok, false);
  assert.equal(bad({ date: '2027-13-40' }).ok, false);
  assert.equal(bad({ date: '06/12/2027' }).ok, false);
  assert.equal(bad({ date: '2027-02-30' }).ok, false);
});

test('rejects unsafe photo files', () => {
  assert.equal(bad({ photos: [{ file: '../x.jpg', alt: '' }] }).ok, false);
  assert.equal(bad({ photos: [{ file: 'a/b.jpg', alt: '' }] }).ok, false);
  assert.equal(bad({ photos: [{ file: 'a\\b.jpg', alt: '' }] }).ok, false);
  assert.equal(bad({ photos: [{ file: 'ok.jpg', alt: 'fine' }] }).ok, true);
});

test('rejects schedule item without label and non-https map url', () => {
  assert.equal(bad({ schedule: [{ time: '4:00 PM' }] }).ok, false);
  assert.equal(bad({ location: { name: 'x', address: 'y', mapUrl: 'http://x' } }).ok, false);
  assert.equal(bad({ location: { name: 'x', address: 'y', mapUrl: 'https://maps.example/x' } }).ok, true);
});

test('rejects non-objects and collects multiple errors', () => {
  assert.equal(validateContent(null).ok, false);
  assert.equal(validateContent('x').ok, false);
  const r = bad({ slug: 'Sarah', date: 'nope' });
  assert.ok(r.errors.length >= 2);
});

test('title length and rsvp/guestbook shapes', () => {
  assert.equal(bad({ title: 'x'.repeat(101) }).ok, false);
  assert.equal(bad({ rsvp: { enabled: 'yes' } }).ok, false);
  assert.equal(bad({ rsvp: { enabled: true, deadline: '2027-05-01' } }).ok, true);
  assert.equal(bad({ guestbook: { enabled: true } }).ok, true);
});

test('theme is an optional short lowercase slug', () => {
  assert.equal(bad({ theme: 'blush' }).ok, true);
  assert.equal(bad({ theme: 'warm-sage' }).ok, true);
  for (const theme of ['Blush', 'x'.repeat(21), 'a b', 5, '']) assert.equal(bad({ theme }).ok, false, String(theme));
});
