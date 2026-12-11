import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  heroSection, storySection, scheduleSection, venueSection,
  gallerySection, rsvpSection, guestbookSection,
} from '../templates/_shared/sections.mjs';

const base = { template: 'wedding', slug: 'sarah-and-tom', title: 'Sarah & Tom', date: '2027-06-12' };
const full = {
  ...base,
  headline: 'We are getting married',
  story: 'First paragraph.\n\nSecond <b>paragraph</b>.',
  location: { name: 'Rose Garden', address: '1 Main St', mapUrl: 'https://maps.example/x' },
  schedule: [{ time: '4:00 PM', label: 'Ceremony' }, { time: '6:00 PM', label: 'Dinner & dancing' }],
  photos: [{ file: 'a.jpg', alt: 'a"b' }],
  rsvp: { enabled: true, deadline: '2027-05-01' },
  guestbook: { enabled: true },
};
const s = (x) => x.toString();

test('empty optional content renders nothing, not empty sections', () => {
  assert.equal(s(storySection(base)), '');
  assert.equal(s(scheduleSection(base)), '');
  assert.equal(s(scheduleSection({ ...base, schedule: [] })), '');
  assert.equal(s(venueSection(base)), '');
  assert.equal(s(gallerySection(base)), '');
  assert.equal(s(gallerySection({ ...base, photos: [] })), '');
  assert.equal(s(rsvpSection(base)), '');
  assert.equal(s(rsvpSection({ ...base, rsvp: { enabled: false } })), '');
  assert.equal(s(guestbookSection(base)), '');
  assert.equal(s(guestbookSection({ ...base, guestbook: { enabled: false } })), '');
});

test('hero shows title, formatted date and headline, escaped', () => {
  const out = s(heroSection({ ...full, title: '<img src=x onerror=1>' }));
  assert.ok(out.includes('&lt;img'));
  assert.ok(!out.includes('<img src=x'));
  assert.ok(s(heroSection(full)).includes('June 12, 2027'));
  assert.ok(s(heroSection(full)).includes('We are getting married'));
  assert.ok(s(heroSection(full)).includes('Sarah &amp; Tom'));
});

test('story splits paragraphs and escapes markup', () => {
  const out = s(storySection(full));
  assert.equal((out.match(/<p>/g) || []).length, 2);
  assert.ok(out.includes('&lt;b&gt;paragraph&lt;/b&gt;'));
});

test('schedule lists items and escapes labels', () => {
  const out = s(scheduleSection(full));
  assert.ok(out.includes('Ceremony'));
  assert.ok(out.includes('Dinner &amp; dancing'));
});

test('venue links the map only when present', () => {
  assert.ok(s(venueSection(full)).includes('href="https://maps.example/x"'));
  const noMap = s(venueSection({ ...full, location: { name: 'Rose Garden', address: '1 Main St' } }));
  assert.ok(noMap.includes('Rose Garden'));
  assert.ok(!noMap.includes('href='));
});

test('gallery renders lazy images with escaped alt', () => {
  const out = s(gallerySection(full));
  assert.ok(out.includes('src="./photos/a.jpg"'));
  assert.ok(out.includes('alt="a&quot;b"'));
  assert.ok(out.includes('loading="lazy"'));
});

test('rsvp form carries slug, fields and honeypot', () => {
  const out = s(rsvpSection(full));
  assert.ok(out.includes('data-slug="sarah-and-tom"'));
  for (const f of ['name="name"', 'name="email"', 'name="attending"', 'name="party_size"', 'name="note"', 'name="website"']) {
    assert.ok(out.includes(f), f);
  }
  assert.ok(out.includes('May 1, 2027'));
});

test('guestbook has a form and an entries list', () => {
  const out = s(guestbookSection(full));
  assert.ok(out.includes('data-slug="sarah-and-tom"'));
  assert.ok(out.includes('data-guestbook'));
  assert.ok(out.includes('name="website"'));
});

test('client.js never uses innerHTML and posts to the api', () => {
  const js = readFileSync(new URL('../templates/_shared/client.js', import.meta.url), 'utf8');
  assert.ok(!js.includes('innerHTML'));
  assert.ok(js.includes('/api/rsvp'));
  assert.ok(js.includes('/api/guestbook'));
  assert.ok(js.includes('textContent'));
});
