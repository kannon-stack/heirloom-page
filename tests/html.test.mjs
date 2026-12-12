import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { esc, raw, html, layout, formatDate } from '../scripts/lib/html.mjs';

test('esc escapes & < > " and apostrophe', () => {
  assert.equal(esc('<script>"a"&\'b\''), '&lt;script&gt;&quot;a&quot;&amp;&#39;b&#39;');
});

test('esc handles non-strings', () => {
  assert.equal(esc(undefined), '');
  assert.equal(esc(null), '');
  assert.equal(esc(42), '42');
});

test('html escapes interpolated values', () => {
  assert.equal(html`<p>${'<b>'}</p>`.toString(), '<p>&lt;b&gt;</p>');
});

test('raw content passes through html unescaped', () => {
  assert.equal(html`<p>${raw('<b>ok</b>')}</p>`.toString(), '<p><b>ok</b></p>');
});

test('arrays of html fragments join, and strings inside arrays stay escaped', () => {
  const items = ['a', '<b>'].map((x) => html`<li>${x}</li>`);
  assert.equal(html`<ul>${items}</ul>`.toString(), '<ul><li>a</li><li>&lt;b&gt;</li></ul>');
  assert.equal(html`<p>${['<i>']}</p>`.toString(), '<p>&lt;i&gt;</p>');
});

test('emoji and quotes survive intact', () => {
  assert.equal(html`<p>${'Sarah 💍 & "Tom"'}</p>`.toString(), '<p>Sarah 💍 &amp; &quot;Tom&quot;</p>');
});

test('layout is a noindex full document that escapes the title', () => {
  const doc = layout({ title: 'A & B', description: 'd', body: raw('<main>x</main>') });
  assert.ok(doc.startsWith('<!doctype html>'));
  assert.ok(doc.includes('<meta name="robots" content="noindex,nofollow">'));
  assert.ok(doc.includes('<title>A &amp; B</title>'));
  assert.ok(doc.includes('name="viewport"'));
  assert.ok(doc.includes('href="./style.css"'));
  assert.ok(doc.includes('src="./client.js"'));
  assert.ok(doc.includes('<main>x</main>'));
  assert.ok(!doc.includes('Sample site'));
});

test('layout shows the sample ribbon only when sample is true', () => {
  const doc = layout({ title: 't', description: 'd', body: raw(''), sample: true });
  assert.ok(doc.includes('Sample site by Heirloom Page'));
});

test('formatDate formats a calendar date', () => {
  assert.equal(formatDate('2027-06-12'), 'June 12, 2027');
});

test('formatDate does not shift with the system timezone', () => {
  for (const TZ of ['Pacific/Kiritimati', 'America/Los_Angeles', 'Pacific/Pago_Pago']) {
    const out = execFileSync(
      process.execPath,
      ['--input-type=module', '-e', "import {formatDate} from './scripts/lib/html.mjs'; process.stdout.write(formatDate('2027-06-12'))"],
      { env: { ...process.env, TZ }, encoding: 'utf8' },
    );
    assert.equal(out, 'June 12, 2027', `TZ=${TZ}`);
  }
});

test('layout puts an escaped bodyClass on the body, or a bare body', () => {
  const withClass = layout({ title: 't', description: 'd', body: raw(''), bodyClass: 'theme-"x"' });
  assert.ok(withClass.includes('<body class="theme-&quot;x&quot;">'));
  assert.ok(layout({ title: 't', description: 'd', body: raw('') }).includes('<body>'));
});
