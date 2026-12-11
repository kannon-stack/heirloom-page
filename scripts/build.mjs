import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, cpSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateContent } from './lib/validate.mjs';

function listEvents(root) {
  const dir = join(root, 'events');
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('_') && existsSync(join(dir, d.name, 'content.json')))
    .map((d) => d.name)
    .sort();
}

export async function build({ root, out }) {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });

  const baseCss = readFileSync(join(root, 'templates', '_shared', 'base.css'), 'utf8');
  const clientJs = readFileSync(join(root, 'templates', '_shared', 'client.js'), 'utf8');
  const slugs = [];

  for (const folder of listEvents(root)) {
    const evDir = join(root, 'events', folder);
    const content = JSON.parse(readFileSync(join(evDir, 'content.json'), 'utf8'));

    const v = validateContent(content);
    if (!v.ok) throw new Error(`events/${folder}: ${v.errors.join('; ')}`);
    if (content.slug !== folder) {
      throw new Error(`events/${folder}: folder name must equal content.slug ("${content.slug}")`);
    }
    for (const p of content.photos || []) {
      if (!existsSync(join(evDir, 'photos', p.file))) {
        throw new Error(`events/${folder}: photo file not found: ${p.file}`);
      }
    }

    const tplDir = join(root, 'templates', content.template);
    const mod = await import(pathToFileURL(join(tplDir, 'render.mjs')).href);
    const tplCssPath = join(tplDir, 'style.css');
    const tplCss = existsSync(tplCssPath) ? readFileSync(tplCssPath, 'utf8') : '';

    const dest = join(out, folder);
    mkdirSync(dest, { recursive: true });
    writeFileSync(join(dest, 'index.html'), mod.default(content));
    writeFileSync(join(dest, 'style.css'), baseCss + '\n' + tplCss);
    writeFileSync(join(dest, 'client.js'), clientJs);
    writeFileSync(join(dest, 'event.json'), JSON.stringify({
      rsvp: Boolean(content.rsvp && content.rsvp.enabled),
      guestbook: Boolean(content.guestbook && content.guestbook.enabled),
      ...(content.sample ? { sample: true } : {}),
    }));
    if (existsSync(join(evDir, 'photos'))) cpSync(join(evDir, 'photos'), join(dest, 'photos'), { recursive: true });
    slugs.push(folder);
  }

  if (existsSync(join(root, 'site'))) cpSync(join(root, 'site'), join(out, '_site'), { recursive: true });
  return { slugs };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  build({ root: process.cwd(), out: join(process.cwd(), 'dist') })
    .then(({ slugs }) => console.log(`built ${slugs.length} event site(s): ${slugs.join(', ') || '(none)'}`))
    .catch((e) => {
      console.error(e.message);
      process.exit(1);
    });
}
