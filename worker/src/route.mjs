import { SLUG_RE, RESERVED_SLUGS } from '../../scripts/lib/validate.mjs';

const NOT_FOUND = { kind: 'notfound' };

const validSlug = (s) =>
  typeof s === 'string' && s.length >= 3 && s.length <= 40 && SLUG_RE.test(s) && !RESERVED_SLUGS.includes(s);

export function resolveTarget(url, baseDomain) {
  const host = url.hostname.toLowerCase();
  const base = baseDomain.toLowerCase();
  const path = url.pathname;

  let decoded;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    return NOT_FOUND;
  }
  if (decoded.includes('..') || decoded.includes('\\')) return NOT_FOUND;

  let slug = null;
  if (host.endsWith('.' + base)) {
    const label = host.slice(0, -(base.length + 1));
    if (label !== 'www') {
      if (!validSlug(label)) return NOT_FOUND;
      slug = label;
    }
  }

  if (path === '/api' || path.startsWith('/api/')) return { kind: 'api', path };
  if (slug) return { kind: 'site', slug, path };

  if (path === '/s' || path.startsWith('/s/')) {
    const rest = path.slice(3);
    const i = rest.indexOf('/');
    const s = i === -1 ? rest : rest.slice(0, i);
    if (!validSlug(s)) return NOT_FOUND;
    if (i === -1) return { kind: 'redirect', location: `/s/${s}/${url.search}` };
    return { kind: 'site', slug: s, path: rest.slice(i) };
  }

  return { kind: 'marketing', path };
}
