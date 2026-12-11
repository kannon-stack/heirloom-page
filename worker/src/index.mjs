import { resolveTarget } from './route.mjs';

const plain = (status, text) =>
  new Response(text, { status, headers: { 'content-type': 'text/plain; charset=utf-8' } });

// Assets are served with html_handling "none", so map directory and extensionless
// paths to files ourselves; this keeps asset redirects from leaking the internal /<slug> prefix.
function assetPath(prefix, path) {
  let p = path.endsWith('/') ? path + 'index.html' : path;
  if (!p.split('/').pop().includes('.')) p += '.html';
  return prefix + p;
}

async function serve(request, env, url, prefix, path, noindex) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return plain(405, 'Method not allowed');
  const res = await env.ASSETS.fetch(new Request(new URL(assetPath(prefix, path), url), { method: request.method }));
  if (res.status === 404) return plain(404, 'Not found');
  const out = new Response(res.body, res);
  if (noindex) {
    out.headers.set('X-Robots-Tag', 'noindex, nofollow');
    out.headers.set('Cache-Control', 'public, max-age=300');
  }
  return out;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const t = resolveTarget(url, env.BASE_DOMAIN || 'localhost');
    switch (t.kind) {
      case 'redirect':
        return Response.redirect(new URL(t.location, url).toString(), 301);
      case 'api':
        return new Response(JSON.stringify({ ok: false, error: 'not implemented' }), {
          status: 501,
          headers: { 'content-type': 'application/json' },
        });
      case 'site':
        return serve(request, env, url, `/${t.slug}`, t.path, true);
      case 'marketing':
        return serve(request, env, url, '/_site', t.path, false);
      default:
        return plain(404, 'Not found');
    }
  },
};
