export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const RESERVED_SLUGS = ['www', 'api', 'admin', 's', '_site', 'app', 'mail'];
export const TEMPLATES = ['wedding', 'milestone', 'baby'];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isRealDate(s) {
  if (typeof s !== 'string' || !DATE_RE.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export function validateContent(content) {
  if (!isObj(content)) return { ok: false, errors: ['content must be an object'] };
  const errors = [];
  const c = content;

  if (!TEMPLATES.includes(c.template)) errors.push(`template must be one of ${TEMPLATES.join(', ')}`);

  if (typeof c.slug !== 'string' || c.slug.length < 3 || c.slug.length > 40 || !SLUG_RE.test(c.slug)) {
    errors.push('slug must be 3-40 chars: lowercase letters, digits and single hyphens');
  } else if (RESERVED_SLUGS.includes(c.slug)) {
    errors.push(`slug "${c.slug}" is reserved`);
  }

  if (typeof c.title !== 'string' || c.title.trim() === '' || c.title.length > 100) {
    errors.push('title must be a non-empty string of at most 100 characters');
  }
  if (!isRealDate(c.date)) errors.push('date must be a real calendar date formatted YYYY-MM-DD');

  for (const k of ['headline', 'story']) {
    if (c[k] !== undefined && typeof c[k] !== 'string') errors.push(`${k} must be a string`);
  }
  if (c.theme !== undefined && !(typeof c.theme === 'string' && /^[a-z-]{1,20}$/.test(c.theme))) {
    errors.push('theme must match ^[a-z-]{1,20}$');
  }
  if (c.sample !== undefined && typeof c.sample !== 'boolean') errors.push('sample must be a boolean');

  if (c.location !== undefined) {
    if (!isObj(c.location)) errors.push('location must be an object');
    else if (c.location.mapUrl !== undefined && c.location.mapUrl !== '' &&
      !(typeof c.location.mapUrl === 'string' && c.location.mapUrl.startsWith('https://'))) {
      errors.push('location.mapUrl must start with https://');
    }
  }

  if (c.schedule !== undefined) {
    if (!Array.isArray(c.schedule)) errors.push('schedule must be an array');
    else c.schedule.forEach((it, i) => {
      if (!isObj(it) || typeof it.time !== 'string' || typeof it.label !== 'string' || !it.label) {
        errors.push(`schedule[${i}] needs time and label`);
      }
    });
  }

  if (c.photos !== undefined) {
    if (!Array.isArray(c.photos)) errors.push('photos must be an array');
    else c.photos.forEach((p, i) => {
      const f = isObj(p) ? p.file : undefined;
      if (typeof f !== 'string' || f === '' || /[\\/]/.test(f) || f.includes('..')) {
        errors.push(`photos[${i}].file must be a bare filename`);
      }
    });
  }

  for (const k of ['rsvp', 'guestbook']) {
    if (c[k] === undefined) continue;
    if (!isObj(c[k]) || typeof c[k].enabled !== 'boolean') errors.push(`${k}.enabled must be a boolean`);
    else if (k === 'rsvp' && c.rsvp.deadline !== undefined && c.rsvp.deadline !== '' && !isRealDate(c.rsvp.deadline)) {
      errors.push('rsvp.deadline must be a real calendar date formatted YYYY-MM-DD');
    }
  }

  return errors.length ? { ok: false, errors } : { ok: true };
}
