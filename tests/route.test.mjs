import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveTarget } from '../worker/src/route.mjs';

const BASE = 'memoryweb.test';
const r = (u) => resolveTarget(new URL(u), BASE);

test('subdomain maps to the event site', () => {
  assert.deepEqual(r('https://sarah-and-tom.memoryweb.test/x.css'), { kind: 'site', slug: 'sarah-and-tom', path: '/x.css' });
  assert.deepEqual(r('https://sarah-and-tom.memoryweb.test/'), { kind: 'site', slug: 'sarah-and-tom', path: '/' });
});

test('uppercase host is normalized', () => {
  assert.deepEqual(r('https://Sarah-And-Tom.MemoryWeb.test/'), { kind: 'site', slug: 'sarah-and-tom', path: '/' });
});

test('www and the apex are the marketing site', () => {
  assert.deepEqual(r('https://www.memoryweb.test/'), { kind: 'marketing', path: '/' });
  assert.deepEqual(r('https://memoryweb.test/pricing.html'), { kind: 'marketing', path: '/pricing.html' });
});

test('reserved or invalid subdomain labels are not found', () => {
  assert.deepEqual(r('https://api.memoryweb.test/'), { kind: 'notfound' });
  assert.deepEqual(r('https://admin.memoryweb.test/'), { kind: 'notfound' });
  assert.deepEqual(r('https://bad_label.memoryweb.test/'), { kind: 'notfound' });
  assert.deepEqual(r('https://a.b.memoryweb.test/'), { kind: 'notfound' });
});

test('path mode: /s/<slug> redirects to a trailing slash, then serves the site', () => {
  assert.deepEqual(r('https://memoryweb.test/s/sarah-and-tom'), { kind: 'redirect', location: '/s/sarah-and-tom/' });
  assert.deepEqual(r('https://memoryweb.test/s/sarah-and-tom/'), { kind: 'site', slug: 'sarah-and-tom', path: '/' });
  assert.deepEqual(r('https://memoryweb.test/s/sarah-and-tom/photos/a.jpg'), { kind: 'site', slug: 'sarah-and-tom', path: '/photos/a.jpg' });
});

test('path mode: invalid or reserved slugs are not found', () => {
  assert.deepEqual(r('https://memoryweb.test/s/Bad_Slug/'), { kind: 'notfound' });
  assert.deepEqual(r('https://memoryweb.test/s/www/'), { kind: 'notfound' });
  assert.deepEqual(r('https://memoryweb.test/s/'), { kind: 'notfound' });
});

test('path traversal attempts are not found', () => {
  assert.deepEqual(r('https://memoryweb.test/s/sarah-and-tom/%2e%2e/admin'), { kind: 'notfound' });
  assert.deepEqual(r('https://memoryweb.test/s/sarah-and-tom/..%2fx'), { kind: 'notfound' });
  assert.deepEqual(r('https://sarah-and-tom.memoryweb.test/%2e%2e%2fother'), { kind: 'notfound' });
  assert.deepEqual(r('https://memoryweb.test/s/sarah-and-tom/%5cx'), { kind: 'notfound' });
  assert.deepEqual(r('https://memoryweb.test/s/sarah-and-tom/%E0%A4%A'), { kind: 'notfound' });
});

test('/api/* is the api on the apex and on event subdomains', () => {
  assert.deepEqual(r('https://memoryweb.test/api/rsvp'), { kind: 'api', path: '/api/rsvp' });
  assert.deepEqual(r('https://sarah-and-tom.memoryweb.test/api/guestbook'), { kind: 'api', path: '/api/guestbook' });
});

test('unrelated hosts behave like the apex (workers.dev, localhost)', () => {
  assert.deepEqual(resolveTarget(new URL('https://memory-web.me.workers.dev/s/sarah-and-tom/'), 'memory-web.me.workers.dev'), { kind: 'site', slug: 'sarah-and-tom', path: '/' });
  assert.deepEqual(resolveTarget(new URL('http://localhost:8787/'), 'localhost'), { kind: 'marketing', path: '/' });
  assert.deepEqual(resolveTarget(new URL('http://sarah-and-tom.localhost:8787/'), 'localhost'), { kind: 'site', slug: 'sarah-and-tom', path: '/' });
});
