import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const lines = (f) => readFileSync(join(root, 'ops', 'crm', f), 'utf8').split(/\r?\n/).filter(Boolean);

const HEADERS = {
  'contacts.csv': 'name,org,category,city,relationship,email,phone,source,status,last_contact,notes',
  'vendors-pipeline.csv': 'vendor,contact,stage,owner,next_step,next_date,notes',
  'events.csv': 'slug,client,tier,channel,vendor,price,wholesale_price,status,intake_date,delivered_date,hours_spent,renewal_date,paid',
  'pricing.csv': 'tier,public_price,wholesale_price,renewal_price,includes',
};

test('each CRM csv exists and starts with its exact header row', () => {
  for (const [file, header] of Object.entries(HEADERS)) {
    assert.ok(existsSync(join(root, 'ops', 'crm', file)), file);
    assert.equal(lines(file)[0], header, file);
  }
});

test('pricing.csv has exactly the two launch tiers with the design prices', () => {
  const rows = lines('pricing.csv').slice(1);
  assert.equal(rows.length, 2);
  assert.ok(rows[0].startsWith('Keepsake,149,,40,'));
  assert.ok(rows[1].startsWith('Celebrate,349,195,50,'));
  assert.ok(!rows.join('\n').includes('Signature'));
});

test('the CRM guide explains the tabs, the pipeline stages and the weekly sync', () => {
  const guide = readFileSync(join(root, 'docs', 'crm-guide.md'), 'utf8');
  for (const s of ['Contacts', 'Vendors pipeline', 'Events', 'Pricing', 'weekly 30-minute sync']) {
    assert.ok(guide.includes(s), s);
  }
  for (const stage of ['identified', 'intro-requested', 'pitched', 'pilot-offered', 'pilot-active', 'paying', 'declined']) {
    assert.ok(guide.includes(stage), stage);
  }
});
