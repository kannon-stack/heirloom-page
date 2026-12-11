import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/src/index.mjs';

function makeEnv(files = {}) {
  const calls = [];
  return {
    calls,
    BASE_DOMAIN: 'memoryweb.test',
    ASSETS: {
      async fetch(req) {
        const p = new URL(req.url).pathname;
        calls.push(p);
        return p in files ? new Response(files[p], { status: 200 }) : new Response('nf', { status: 404 });
      },
    },
  };
}

const files = {
  '/sarah-and-tom/index.html': '<h1>sarah</h1>',
  '/sarah-and-tom/style.css': 'body{}',
  '/_site/index.html': '<h1>home</h1>',
  '/_site/partners.html': '<h1>partners</h1>',
};
const get = (env, u, init) => worker.fetch(new Request(u, init), env);

test('subdomain root serves the event index with noindex and short cache', async () => {
  const env = makeEnv(files);
  const res = await get(env, 'https://sarah-and-tom.memoryweb.test/');
  assert.equal(res.status, 200);
  assert.deepEqual(env.calls, ['/sarah-and-tom/index.html']);
  assert.equal(await res.text(), '<h1>sarah</h1>');
  assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(res.headers.get('cache-control'), 'public, max-age=300');
});

test('path mode serves assets under the slug', async () => {
  const env = makeEnv(files);
  const res = await get(env, 'https://memoryweb.test/s/sarah-and-tom/style.css');
  assert.equal(res.status, 200);
  assert.deepEqual(env.calls, ['/sarah-and-tom/style.css']);
});

test('an unknown event is a 404, never the marketing page', async () => {
  const env = makeEnv(files);
  const res = await get(env, 'https://nobody.memoryweb.test/');
  assert.equal(res.status, 404);
  assert.ok(!(await res.text()).includes('home'));
});

test('marketing pages map to /_site and are indexable', async () => {
  const env = makeEnv(files);
  const home = await get(env, 'https://memoryweb.test/');
  assert.equal(home.status, 200);
  assert.deepEqual(env.calls, ['/_site/index.html']);
  assert.equal(home.headers.get('x-robots-tag'), null);
  const partners = await get(env, 'https://memoryweb.test/partners');
  assert.equal(partners.status, 200);
  assert.equal(env.calls[1], '/_site/partners.html');
});

test('/s/<slug> without a trailing slash redirects', async () => {
  const env = makeEnv(files);
  const res = await get(env, 'https://memoryweb.test/s/sarah-and-tom');
  assert.equal(res.status, 301);
  assert.equal(new URL(res.headers.get('location')).pathname, '/s/sarah-and-tom/');
  assert.deepEqual(env.calls, []);
});

test('reserved subdomain is a 404 without touching assets', async () => {
  const env = makeEnv(files);
  const res = await get(env, 'https://api.memoryweb.test/');
  assert.equal(res.status, 404);
  assert.deepEqual(env.calls, []);
});

test('non-GET requests to pages are 405', async () => {
  const env = makeEnv(files);
  const res = await get(env, 'https://sarah-and-tom.memoryweb.test/', { method: 'POST', body: 'x' });
  assert.equal(res.status, 405);
  assert.deepEqual(env.calls, []);
});

test('api paths are handled by the api module, not served as assets', async () => {
  const env = makeEnv(files);
  const res = await get(env, 'https://memoryweb.test/api/rsvp', { method: 'POST', body: '{}' });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).ok, false);
  assert.deepEqual(env.calls, []);
  const same = await get(env, 'https://sarah-and-tom.memoryweb.test/api/nope', { method: 'POST', body: '{}' });
  assert.equal(same.status, 404);
  assert.equal((await same.json()).ok, false);
});
