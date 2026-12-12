import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Everything a customer or vendor reads must carry the current brand.
const FILES = [
  'README.md',
  'site/index.html',
  'site/intake.html',
  'site/partners.html',
  'scripts/lib/html.mjs',
  'docs/delivery-checklist.md',
  'vendor/one-pager.md',
  'vendor/partner-agreement-draft.md',
  'vendor/pilot-offer.md',
  'vendor/wholesale-price-sheet.md',
];

for (const file of FILES) {
  test(`${file} uses the Heirloom Page name`, async () => {
    const text = await readFile(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.doesNotMatch(text, /memory web/i);
    assert.match(text, /heirloom page/i);
  });
}
