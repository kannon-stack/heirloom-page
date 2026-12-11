import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from '../scripts/build.mjs';

const repo = new URL('..', import.meta.url);

function makeRoot() {
  const root = mkdtempSync(join(tmpdir(), 'mw-build-'));
  cpSync(new URL('templates/_shared', repo), join(root, 'templates', '_shared'), { recursive: true });
  mkdirSync(join(root, 'templates', 'wedding'), { recursive: true });
  writeFileSync(join(root, 'templates', 'wedding', 'render.mjs'),
    'export default (c) => `<!doctype html><title>${c.title}</title>`;\n');
  writeFileSync(join(root, 'templates', 'wedding', 'style.css'), '.wedding-marker{color:red}\n');
  mkdirSync(join(root, 'site'), { recursive: true });
  writeFileSync(join(root, 'site', 'index.html'), '<h1>home</h1>');
  return { root, out: join(root, 'dist') };
}

function addEvent(root, folder, content, photos = []) {
  const dir = join(root, 'events', folder);
  mkdirSync(join(dir, 'photos'), { recursive: true });
  writeFileSync(join(dir, 'content.json'), JSON.stringify(content));
  for (const p of photos) writeFileSync(join(dir, 'photos', p), 'img');
}

const ev = (slug, extra = {}) => ({ template: 'wedding', slug, title: 'T ' + slug, date: '2027-06-12', ...extra });

test('a valid event produces its page, assets, event.json, photos and the marketing site', async () => {
  const { root, out } = makeRoot();
  addEvent(root, 'sarah-and-tom', ev('sarah-and-tom', {
    rsvp: { enabled: true }, guestbook: { enabled: true }, photos: [{ file: 'a.jpg', alt: 'a' }],
  }), ['a.jpg']);
  const r = await build({ root, out });
  assert.deepEqual(r.slugs, ['sarah-and-tom']);
  assert.ok(readFileSync(join(out, 'sarah-and-tom', 'index.html'), 'utf8').includes('T sarah-and-tom'));
  const css = readFileSync(join(out, 'sarah-and-tom', 'style.css'), 'utf8');
  assert.ok(css.includes('--accent'));
  assert.ok(css.includes('.wedding-marker'));
  assert.ok(existsSync(join(out, 'sarah-and-tom', 'client.js')));
  assert.deepEqual(JSON.parse(readFileSync(join(out, 'sarah-and-tom', 'event.json'), 'utf8')), { rsvp: true, guestbook: true });
  assert.ok(existsSync(join(out, 'sarah-and-tom', 'photos', 'a.jpg')));
  assert.equal(readFileSync(join(out, '_site', 'index.html'), 'utf8'), '<h1>home</h1>');
});

test('event.json flags are false when features are off or absent', async () => {
  const { root, out } = makeRoot();
  addEvent(root, 'plain-event', ev('plain-event'));
  await build({ root, out });
  assert.deepEqual(JSON.parse(readFileSync(join(out, 'plain-event', 'event.json'), 'utf8')), { rsvp: false, guestbook: false });
});

test('an invalid slug fails the build naming the slug', async () => {
  const { root, out } = makeRoot();
  addEvent(root, 'Bad_Slug', ev('Bad_Slug'));
  await assert.rejects(build({ root, out }), /Bad_Slug/);
});

test('a photo listed but missing on disk fails the build naming the file', async () => {
  const { root, out } = makeRoot();
  addEvent(root, 'sarah-and-tom', ev('sarah-and-tom', { photos: [{ file: 'missing.jpg', alt: '' }] }));
  await assert.rejects(build({ root, out }), /missing\.jpg/);
});

test('folder name must equal content.slug', async () => {
  const { root, out } = makeRoot();
  addEvent(root, 'folder-name', ev('other-slug'));
  await assert.rejects(build({ root, out }), /folder-name/);
});

test('two events both build; folders starting with _ or without content.json are skipped', async () => {
  const { root, out } = makeRoot();
  addEvent(root, 'sarah-and-tom', ev('sarah-and-tom'));
  addEvent(root, 'marcus-turns-40', ev('marcus-turns-40'));
  mkdirSync(join(root, 'events', '_fixtures'), { recursive: true });
  mkdirSync(join(root, 'events', 'no-content'), { recursive: true });
  const r = await build({ root, out });
  assert.deepEqual(r.slugs, ['marcus-turns-40', 'sarah-and-tom']);
  assert.ok(!existsSync(join(out, '_fixtures')));
  assert.ok(!existsSync(join(out, 'no-content')));
});

test('stale output from a removed event is cleared', async () => {
  const { root, out } = makeRoot();
  mkdirSync(join(out, 'old-event'), { recursive: true });
  writeFileSync(join(out, 'old-event', 'index.html'), 'stale');
  addEvent(root, 'sarah-and-tom', ev('sarah-and-tom'));
  await build({ root, out });
  assert.ok(!existsSync(join(out, 'old-event')));
});

test('event.json marks sample events so the Worker can treat them as demos', async () => {
  const { root, out } = makeRoot();
  addEvent(root, 'sample-event', ev('sample-event', { rsvp: { enabled: true }, guestbook: { enabled: true }, sample: true }));
  await build({ root, out });
  assert.deepEqual(JSON.parse(readFileSync(join(out, 'sample-event', 'event.json'), 'utf8')), { rsvp: true, guestbook: true, sample: true });
});
