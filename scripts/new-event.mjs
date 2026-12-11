import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { validateContent } from './lib/validate.mjs';

export function scaffoldEvent({ template, slug, title, date }, root) {
  const content = {
    template,
    slug,
    title,
    date,
    headline: '',
    story: '',
    location: { name: '', address: '', mapUrl: '' },
    schedule: [],
    photos: [],
    rsvp: { enabled: true, deadline: '' },
    guestbook: { enabled: true },
    sample: false,
  };
  const v = validateContent(content);
  if (!v.ok) throw new Error(v.errors.join('; '));

  const dir = join(root, 'events', slug);
  if (existsSync(dir)) throw new Error(`events/${slug} already exists`);

  mkdirSync(join(dir, 'photos'), { recursive: true });
  writeFileSync(join(dir, 'content.json'), JSON.stringify(content, null, 2) + '\n');
  writeFileSync(join(dir, 'photos', '.gitkeep'), '');
  return dir;
}

export function parseCli(argv) {
  const { values } = parseArgs({
    args: argv,
    options: {
      template: { type: 'string' },
      slug: { type: 'string' },
      title: { type: 'string' },
      date: { type: 'string' },
    },
  });
  for (const k of ['template', 'slug', 'title', 'date']) {
    if (!values[k]) throw new Error(`missing required flag --${k}`);
  }
  return { template: values.template, slug: values.slug, title: values.title, date: values.date };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const dir = scaffoldEvent(parseCli(process.argv.slice(2)), process.cwd());
    console.log(`created ${dir}`);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
