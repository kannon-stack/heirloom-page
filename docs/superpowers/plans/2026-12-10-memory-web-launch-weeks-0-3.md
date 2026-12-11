# Memory Web Launch (Weeks 0–3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up the Memory Web workspace, hosting, three event-site templates, a marketing/pricing/partner site, three showcase sites, and the CRM and vendor pitch kit, so vendor outreach can start in week 3.

**Architecture:** A Node monorepo with no runtime dependencies. `events/<slug>/content.json` plus a template module (`templates/<name>/render.mjs`) is built into static files in `dist/`. One Cloudflare Worker serves `dist/` (static assets binding), routes by hostname or `/s/<slug>/` path, and handles RSVP, guestbook and lead forms into D1.

**Tech Stack:** Node 26 (ESM, `node:test`, `node:sqlite` for tests), Cloudflare Workers + static assets + D1, `wrangler` (dev dependency), Canva (artwork, one-pager), Google Drive/Sheets (CRM).

**Spec:** `docs/superpowers/specs/2026-12-10-memory-web-launch-design.md` (copied into the repo in Task 1; original at `C:\Users\admin\.claude\plans\i-m-starting-s-small-smooth-newell-of-19669cd1-73d3-41ef-a44b-e23566c9d276.md`)

## Global Constraints

- Repo: `C:\Users\admin\Documents\memory-web`. Plain ESM (`"type": "module"`), zero runtime dependencies; dev dependency `wrangler` only. Tests run with `npm test` = `node --test tests/`.
- Project has a Wrangler config, so use `wrangler` (not the `cf` CLI) for Cloudflare.
- Slug: `^[a-z0-9]+(-[a-z0-9]+)*$`, length 3–40. Reserved slugs: `www`, `api`, `admin`, `s`, `_site`, `app`, `mail`.
- Templates at launch: `wedding`, `milestone`, `baby`. Tiers at launch: Keepsake ~$149, Celebrate ~$349 only (Signature, print, video come after week 6). Wholesale applies to Celebrate only: default $195.
- Event sites: `noindex, nofollow` meta and `X-Robots-Tag` header; no guest accounts; host-curated gallery only (no guest photo uploads).
- Request limits: JSON body ≤ 8192 bytes; name ≤ 100; message ≤ 1000; email ≤ 254; RSVP party size integer 1–20.
- Build time per Keepsake/Celebrate site must stay ≤ 3 hours (drives the scaffolder and checklist in Task 12).
- Every site must render correctly at 375px width with no horizontal scroll.
- Commit messages end with: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- Steps that touch an external account (create Cloudflare resources, deploy, create or share a Google Sheet, download images) must be confirmed with the user first.
- Contracts and privacy text are drafts, not legal advice.

## Review Focus

Input classes the spec implies that no feature task states; each is pinned by a test in the owning task.

1. Names and messages with `<script>`, quotes, `&` and emoji, in `content.json` and in guestbook/RSVP text, must render as text and never as markup (Tasks 3, 4, 7).
2. Hosts and paths: uppercase hosts, `www`, reserved labels, `/s/<slug>` without a trailing slash, `..` and `%2e%2e` traversal, and unknown slugs must give redirects or 404, never another event's or the marketing page (Task 6).
3. Missing optional content (no photos, no schedule, RSVP off, no map link) must not leave empty sections or broken images (Task 4).
4. Repeat and abusive submissions: same email RSVPing twice updates the row; oversized body gives 413; bad JSON 400; wrong method 405; honeypot field filled is silently dropped (Task 7).
5. A date written as `2027-06-12` must display as June 12, 2027 in any timezone (Task 3).

## File Structure

```
package.json  wrangler.jsonc  .gitignore  README.md
scripts/build.mjs              build dist/ from events/, templates/, site/
scripts/new-event.mjs          scaffold events/<slug>/
scripts/lib/validate.mjs       validateContent, SLUG_RE, RESERVED_SLUGS, TEMPLATES
scripts/lib/html.mjs           html, raw, esc, layout, formatDate
templates/_shared/sections.mjs section builders shared by all templates
templates/_shared/base.css client.js    shared styling and browser script
templates/<name>/render.mjs style.css   one per template
events/<slug>/content.json photos/      one per event
site/*.html style.css client.js         marketing, pricing, partners, intake pages
worker/src/{index,route,api,validate}.mjs   Worker
worker/migrations/0001_init.sql         D1 schema
ops/crm/*.csv   vendor/*.md   docs/*.md  tests/**
```

---

### Task 1: Repo skeleton

**Files:** Create `package.json`, `wrangler.jsonc`, `.gitignore`, `README.md`, `docs/superpowers/specs/2026-12-10-memory-web-launch-design.md` (copy of the spec).

**Produces:** npm scripts `test`, `build` (`node scripts/build.mjs`), `dev` (`npm run build && wrangler dev`), `deploy` (`npm run build && wrangler deploy`), `new-event` (`node scripts/new-event.mjs`).

- [ ] **Step 1:** `git init`; write `package.json` (`"type":"module"`, `"engines":{"node":">=22"}`, the scripts above). Run `npm i -D wrangler` and confirm `npx wrangler --version` prints a version.
- [ ] **Step 2:** `wrangler.jsonc`: `name: "memory-web"`, `main: "worker/src/index.mjs"`, `compatibility_date: "2026-12-01"`, `assets: {directory: "./dist", binding: "ASSETS", run_worker_first: true}`, `d1_databases: [{binding: "DB", database_name: "memory-web", database_id: "REPLACE_IN_TASK_8", migrations_dir: "worker/migrations"}]`, `vars: {BASE_DOMAIN: "localhost"}`.
- [ ] **Step 3:** `.gitignore` covers `node_modules`, `dist`, `.wrangler`, `.dev.vars`. `README.md` lists the npm scripts and the repo layout above.
- [ ] **Step 4:** Copy the spec into `docs/superpowers/specs/`. Commit: `chore: repo skeleton`.

---

### Task 2: Content validation

**Files:** Create `scripts/lib/validate.mjs`; Test `tests/validate.test.mjs`.

**Produces:** `export const SLUG_RE`, `RESERVED_SLUGS: string[]`, `TEMPLATES = ['wedding','milestone','baby']`; `validateContent(content: unknown): { ok: true } | { ok: false, errors: string[] }`.

Content shape: required `template`, `slug`, `title` (string ≤ 100), `date` (`YYYY-MM-DD`, a real calendar date). Optional: `headline`, `story` (strings), `location {name, address, mapUrl}` (`mapUrl` must start `https://`), `schedule [{time, label}]` (both required per item), `photos [{file, alt}]` (`file` is a bare filename with no `/`, `\` or `..`), `rsvp {enabled: boolean, deadline?: date}`, `guestbook {enabled: boolean}`, `sample: boolean`.

- [ ] **Step 1: Write failing tests** in `tests/validate.test.mjs`, using `const base = {template:'wedding', slug:'sarah-and-tom', title:'Sarah & Tom', date:'2027-06-12'}`:
  - `base` is ok.
  - Not ok for slugs `Sarah`, `ab`, `sarah_tom`, `-sarah`, `'x'.repeat(41)`, and each reserved slug.
  - Not ok for `template:'unknown'`, `date:'2027-13-40'`, `date:'06/12/2027'`.
  - Not ok for photo files `../x.jpg` and `a/b.jpg`, a schedule item with no `label`, and `mapUrl:'http://x'`.
  - Not ok for a non-object (`null`, `'x'`); errors array names the failing field (e.g. `errors.some(e => e.includes('slug'))`).
- [ ] **Step 2:** Run `node --test tests/validate.test.mjs`. Expect FAIL (module missing).
- [ ] **Step 3:** Implement `validateContent`, collecting all errors rather than stopping at the first.
- [ ] **Step 4:** Run the test. Expect PASS.
- [ ] **Step 5:** Commit: `feat: content validation`.

---

### Task 3: HTML helpers and page layout

**Files:** Create `scripts/lib/html.mjs`; Test `tests/html.test.mjs`.

**Produces:**
- `esc(s: unknown): string`: escapes `& < > " '`.
- `raw(s: string): SafeHtml`.
- `html(strings, ...values): SafeHtml`: tagged template that escapes interpolated values unless they are `SafeHtml`; arrays join their items.
- `layout({title, description, body: SafeHtml, sample?: boolean}): string`: full document with `<meta name="robots" content="noindex,nofollow">`, viewport meta, `<link rel="stylesheet" href="./style.css">`, `<script src="./client.js" defer>`; when `sample` is true, a visible "Sample site by Memory Web" ribbon.
- `formatDate(iso: string): string`: `'2027-06-12'` → `'June 12, 2027'` via `toLocaleDateString('en-US', {timeZone: 'UTC', ...})` on a UTC date.

- [ ] **Step 1: Write failing tests:** `esc('<script>"a"&\'b\'')` equals `&lt;script&gt;&quot;a&quot;&amp;&#39;b&#39;`; `html\`<p>${'<b>'}</p>\`.toString()` equals `<p>&lt;b&gt;</p>`; `raw` content passes through; arrays of `html` fragments join; `layout(...)` contains `noindex` and escapes `title: 'A & B'` to `A &amp; B`; `formatDate('2027-06-12')` equals `June 12, 2027` with `process.env.TZ` set to `Pacific/Kiritimati` and again to `America/Los_Angeles` (run each in a child process via `execFileSync(process.execPath, ['-e', ...], {env})`).
- [ ] **Step 2:** Run `node --test tests/html.test.mjs`. Expect FAIL.
- [ ] **Step 3:** Implement. Keep `SafeHtml` as a small class with `toString()`.
- [ ] **Step 4:** Run. Expect PASS. **Step 5:** Commit: `feat: html helpers and layout`.

---

### Task 4: Shared sections and browser script

**Files:** Create `templates/_shared/sections.mjs`, `templates/_shared/client.js`, `templates/_shared/base.css`; Test `tests/sections.test.mjs`.

**Consumes:** `html`, `raw`, `formatDate` (Task 3).

**Produces** (each takes the parsed content object and returns `SafeHtml`, or `html\`\`` when the data is missing): `heroSection(c)`, `storySection(c)`, `scheduleSection(c)`, `venueSection(c)`, `gallerySection(c)`, `rsvpSection(c)`, `guestbookSection(c)`.
- `gallerySection` renders `<img src="./photos/${file}" alt="${alt}" loading="lazy">`.
- `rsvpSection` renders a form with `data-slug="${slug}"`, fields `name`, `email`, `attending` (yes/no), `party_size`, `note`, and a hidden-by-CSS honeypot input named `website`.
- `guestbookSection` renders the form plus an empty `<ul data-guestbook>`.
- `client.js`: on submit, POSTs JSON to `/api/rsvp` or `/api/guestbook` including `slug`; loads `/api/guestbook?slug=…` and renders each entry with `textContent` (never `innerHTML`); shows a thank-you or error message in the form.

- [ ] **Step 1: Write failing tests** with a full `c` and an empty one (`base` only): empty content gives `''` from `scheduleSection`, `gallerySection`, `venueSection`, `rsvpSection` (when `rsvp.enabled` is false/absent), `guestbookSection`; with `title: '<img src=x onerror=1>'` the hero output contains `&lt;img` and not `<img src=x`; a photo with `alt: 'a"b'` yields `alt="a&quot;b"`; `rsvpSection` output contains `data-slug="sarah-and-tom"` and `name="website"`; `client.js` contains no `innerHTML` (read the file as text and assert).
- [ ] **Step 2:** Run. Expect FAIL. **Step 3:** Implement the sections, `client.js`, and `base.css` (mobile-first, CSS variables `--bg --fg --accent --font-head --font-body` for templates to override; form and ribbon styles).
- [ ] **Step 4:** Run. Expect PASS. **Step 5:** Commit: `feat: shared sections and client script`.

---

### Task 5: Build script

**Files:** Create `scripts/build.mjs`; Test `tests/build.test.mjs` (builds into a temp dir from fixture events).

**Consumes:** `validateContent`, each template's default export.

**Produces:** `export async function build({root, out}: {root: string, out: string}): Promise<{slugs: string[]}>`. For each `events/<slug>/content.json`: validate (throw with the slug and errors on failure; the folder name must equal `content.slug`); write `out/<slug>/index.html` (from `templates/<template>/render.mjs`), `out/<slug>/style.css` (`base.css` + the template's `style.css`), `out/<slug>/client.js`, `out/<slug>/event.json` (`{rsvp: boolean, guestbook: boolean}`), and copy `events/<slug>/photos/*` to `out/<slug>/photos/`. Copy `site/*` to `out/_site/`. CLI: running the file builds `root = cwd`, `out = dist`.

- [ ] **Step 1: Write failing tests** using a temp fixture: one valid event gives the five outputs and `event.json` of `{rsvp:true, guestbook:true}`; an invalid slug throws with a message containing the slug; a `photos[].file` that is missing from `events/<slug>/photos/` throws naming the file; two events both build; folder name ≠ `content.slug` throws.
- [ ] **Step 2:** Run. Expect FAIL. **Step 3:** Implement. Clear `out` first.
- [ ] **Step 4:** Run. Expect PASS. **Step 5:** Commit: `feat: build script`.

---

### Task 6: Worker routing and static serving

**Files:** Create `worker/src/route.mjs`, `worker/src/index.mjs`; Test `tests/route.test.mjs`, `tests/worker-fetch.test.mjs`.

**Produces:**
- `resolveTarget(url: URL, baseDomain: string): {kind:'site', slug, path} | {kind:'marketing', path} | {kind:'api', path} | {kind:'redirect', location} | {kind:'notfound'}`. Rules: hostname lowercased; `<label>.<baseDomain>` with `label` matching `SLUG_RE` and not reserved gives `site` (reserved or invalid label gives `notfound`; `www` gives `marketing`); on the apex or `www`, `/s/<slug>` redirects to `/s/<slug>/`, `/s/<slug>/…` gives `site` (invalid slug gives `notfound`), `/api/*` gives `api` on any host, anything else gives `marketing`. Percent-decode the path first; `..`, `\`, or a decode failure gives `notfound`.
- `export default { fetch(request, env): Promise<Response> }`. `site` maps to `env.ASSETS.fetch(new Request(new URL(`/${slug}${path}`, url)))`; `marketing` to `/_site${path}`; a 404 from assets returns a plain 404 (never the marketing page). Site responses add `X-Robots-Tag: noindex, nofollow` and `Cache-Control: public, max-age=300`.

- [ ] **Step 1: Write failing tests** for `resolveTarget` with base `memoryweb.test`: `sarah-and-tom.memoryweb.test/x.css` → site; `Sarah-And-Tom.MemoryWeb.test/` → same slug; `www.memoryweb.test/` → marketing; `api.memoryweb.test/` → notfound; apex `/s/sarah-and-tom` → redirect to `/s/sarah-and-tom/`; `/s/sarah-and-tom/photos/a.jpg` → site with path `/photos/a.jpg`; `/s/Bad_Slug/` → notfound; `/s/sarah-and-tom/%2e%2e/admin` and `/s/sarah-and-tom/..%2fx` → notfound; `/api/rsvp` on the apex → api; `/pricing.html` → marketing. For `fetch`, use a fake `ASSETS` recording requested paths: site request asks for `/sarah-and-tom/`, response carries the noindex header, an asset 404 stays 404.
- [ ] **Step 2:** Run. Expect FAIL. **Step 3:** Implement; `index.mjs` reads `env.BASE_DOMAIN` and delegates `api` to `handleApi` (stubbed to a 501 JSON response until Task 7).
- [ ] **Step 4:** Run. Expect PASS. **Step 5:** Commit: `feat: worker routing`.

---

### Task 7: Worker API and database

**Files:** Create `worker/migrations/0001_init.sql`, `worker/src/validate.mjs`, `worker/src/api.mjs`, `tests/helpers/d1-sqlite.mjs`; Test `tests/api.test.mjs`. Modify `worker/src/index.mjs` to call `handleApi`.

**Produces:**
- Tables: `rsvps(id integer primary key, slug text, name text, email text, attending integer, party_size integer, note text, created_at text, unique(slug, email))`; `guestbook(id integer primary key, slug text, name text, message text, created_at text)`; `leads(id integer primary key, kind text, name text, email text, payload text, created_at text)`.
- `readJson(request, maxBytes = 8192): Promise<{ok:true, body:object} | {ok:false, status:413|400, error:string}>`.
- `parseRsvp(body)`, `parseGuestbook(body)`, `parseLead(body)`: each returns `{ok:true, value} | {ok:false, error:string}`; `parseLead` accepts `kind` in `contact | partner | intake` and a `payload` object whose JSON is ≤ 6144 bytes. Email check is loose (`x@y.z`).
- `handleApi(request, env: {DB, ASSETS}, path): Promise<Response>` for `POST /api/rsvp`, `POST /api/guestbook`, `GET /api/guestbook?slug=`, `POST /api/lead`. JSON responses `{ok:true}` or `{ok:false, error}`. RSVP and guestbook first load `/<slug>/event.json` through `env.ASSETS`; unknown slug gives 404, feature disabled gives 403. RSVP upserts on `(slug, lower(email))`. Non-empty `website` (honeypot) returns `{ok:true}` and stores nothing. Wrong method gives 405.
- `tests/helpers/d1-sqlite.mjs`: wraps `node:sqlite` `DatabaseSync(':memory:')` with D1's `prepare(sql).bind(...).run() | first() | all()` (`all()` returns `{results}`) and applies the migration file.

- [ ] **Step 1: Write failing tests** with the sqlite helper and a fake `ASSETS` returning `event.json` for `sarah-and-tom` only: valid RSVP gives 200 and one row; the same email twice (second with different case) leaves one row with the updated party size; unknown slug 404; guestbook post then `GET` returns the message verbatim as `<script>alert(1)</script>` (stored as text, returned as JSON); 9000-byte body 413; invalid JSON 400; `party_size: 21` and `0` rejected; GET on `/api/rsvp` 405; honeypot filled gives 200 and zero rows; `kind:'bogus'` rejected; a lead round-trips with its payload JSON.
- [ ] **Step 2:** Run. Expect FAIL. **Step 3:** Implement with parameterized statements only (`bind`). `created_at` is `new Date().toISOString()`.
- [ ] **Step 4:** Run `npm test`. Expect all PASS. **Step 5:** Commit: `feat: worker api and schema`.

---

### Task 8: First deploy (workers.dev)

**Files:** Modify `wrangler.jsonc`; Create `site/index.html` (placeholder).

*Confirm with the user before Steps 2–4 (creates Cloudflare resources and publishes a public URL).*

- [ ] **Step 1:** Create `site/index.html` with a one-line "Memory Web — coming soon" page and `site/style.css`. Run `npm run build`; expect `dist/_site/index.html`.
- [ ] **Step 2:** `npx wrangler d1 create memory-web`; put the returned `database_id` in `wrangler.jsonc`.
- [ ] **Step 3:** `npx wrangler d1 migrations apply memory-web --remote`; expect migration `0001_init.sql` applied.
- [ ] **Step 4:** `npm run deploy`; set `vars.BASE_DOMAIN` to the deployed `*.workers.dev` hostname, redeploy. Verify `curl -i https://<host>/` returns 200 with the placeholder and `curl -i https://<host>/s/nope/` returns 404.
- [ ] **Step 5:** Commit: `chore: first deploy`.

---

### Task 9: Wedding template

**Files:** Create `templates/wedding/render.mjs`, `templates/wedding/style.css`, `tests/templates.test.mjs` (shared by Tasks 9–11), `tests/fixtures/full.json` (every optional field filled, including a title with `&` and a photo) and `tests/fixtures/base.json` (required fields only).

**Produces:** `export default function render(content): string` returning `layout({... body: hero + story + schedule + venue + gallery + rsvp + guestbook})` in that order.

- [ ] **Step 1:** Make 3 visual-direction options (e.g. romantic garden, modern minimal, warm rustic) as Canva boards via the Canva connector; share links with the user and have them pick with their partner (partner task P8). Do not start CSS until one is chosen.
- [ ] **Step 2: Write failing test** in `tests/templates.test.mjs` that renders each template in `TEMPLATES` with a full fixture and a base-only fixture: output starts with `<!doctype html>`, contains `noindex`, contains the title escaped, and the base-only output contains no `<img` and no empty `<section></section>`.
- [ ] **Step 3:** Run. Expect FAIL for `wedding`. **Step 4:** Implement `render.mjs` and `style.css` (CSS variables from the chosen direction; use the `frontend-design` skill for the look). Run the test; expect `wedding` PASS.
- [ ] **Step 5: Visual check:** create a temp `events/sarah-and-tom/` (finished in Task 14), `npm run dev`, open `/s/sarah-and-tom/` in the browser pane, `resize_window` to 375 wide, screenshot, and run `document.documentElement.scrollWidth <= window.innerWidth` in `javascript_tool`; expect `true`.
- [ ] **Step 6:** Commit: `feat: wedding template`.

---

### Task 10: Milestone template (birthday, graduation)

**Files:** Create `templates/milestone/render.mjs`, `templates/milestone/style.css`.

- [ ] **Step 1:** Run the Task 9 template test; expect FAIL for `milestone`.
- [ ] **Step 2:** Implement `render(content)` reusing the shared sections: hero (with an "age/years" line taken from `headline`), story, schedule, venue, gallery, rsvp, guestbook; `style.css` with a playful palette via the same CSS variables.
- [ ] **Step 3:** Run the tests; expect PASS. Do the Task 9 Step 5 visual check with `marcus-turns-40`.
- [ ] **Step 4:** Commit: `feat: milestone template`.

---

### Task 11: Baby template (shower, gender reveal)

**Files:** Create `templates/baby/render.mjs`, `templates/baby/style.css`. Modify `scripts/lib/validate.mjs` and `tests/validate.test.mjs` (new optional `theme`).

- [ ] **Step 1:** Run the template test; expect FAIL for `baby`.
- [ ] **Step 2:** Implement `render(content)` with the shared sections in the order hero, story, schedule, venue, gallery, rsvp, guestbook; soft palette; no gender-coded colors by default (the palette is set per event through CSS variables overridden by an optional `theme` string in `content.json` limited to `^[a-z-]{1,20}$` and mapped to a class on `<body>`; add `theme` to `validateContent` and its test).
- [ ] **Step 3:** Run tests; expect PASS. Do the visual check with `baby-rivera`.
- [ ] **Step 4:** Commit: `feat: baby template`.

---

### Task 12: Event scaffolder and delivery checklist

**Files:** Create `scripts/new-event.mjs`, `docs/intake-to-content.md`, `docs/delivery-checklist.md`; Test `tests/new-event.test.mjs`.

**Produces:** `export function scaffoldEvent({template, slug, title, date}, root: string): string` returns the event directory. It writes `content.json` with every optional field present as an empty example, and an empty `photos/` folder with a `.gitkeep`. It throws on an invalid slug/template/date or an existing slug. CLI: `npm run new-event -- --template wedding --slug sarah-and-tom --title "Sarah & Tom" --date 2027-06-12`.

- [ ] **Step 1: Write failing tests** with a temp root: scaffolded content passes `validateContent`; a second call with the same slug throws; slug `Bad` throws and creates nothing.
- [ ] **Step 2:** Run. Expect FAIL. **Step 3:** Implement. **Step 4:** Run. Expect PASS.
- [ ] **Step 5:** `docs/intake-to-content.md`: a table mapping every intake-form field (Task 13) to its `content.json` field. `docs/delivery-checklist.md`: ordered steps from intake received to live link and invoice, each with a time budget summing to ≤ 3 hours, plus the two revision rounds and the 30-day batched-edit rule, and an AI-assisted first-draft copy step.
- [ ] **Step 6:** Send one short test prompt through each 9router model you intend to use and record in `docs/delivery-checklist.md` which one works for copy drafts. If none respond, the checklist names a Claude model instead.
- [ ] **Step 7:** Commit: `feat: event scaffolder and delivery docs`.

---

### Task 13: Marketing, pricing, partners and intake pages

**Files:** Create/replace `site/index.html`, `site/partners.html`, `site/intake.html`, `site/style.css`, `site/client.js`; Test `tests/site.test.mjs`.

- [ ] **Step 1: Write failing test:** each page exists after `build()`; `index.html` contains the two launch tiers with their prices and does not mention Signature; `partners.html` contains the pilot offer and the wholesale line; every `<form>` in `site/` has `data-kind` of `contact`, `partner` or `intake` and a honeypot input named `website`; no page contains `innerHTML` in `site/client.js`.
- [ ] **Step 2:** Run. Expect FAIL.
- [ ] **Step 3:** Build the pages. Home: what you get, the two tiers (Keepsake ~$149, Celebrate ~$349), "hosting included, we do the work", links to the three showcases (`/s/<slug>/`), contact form. Partners: pilot offer and a signup form (`kind: partner`). Intake: couple/host details (event type, title, date, venue, story, schedule lines, tier, photo-folder link instead of uploads, contact info) posting `kind: intake` with the fields as `payload`. `client.js` posts form data to `/api/lead` and shows the result.
- [ ] **Step 4:** Run tests; expect PASS. Visual check at 375px as in Task 9 Step 5.
- [ ] **Step 5:** Commit: `feat: marketing and intake pages`.

---

### Task 14: Showcase sites

**Files:** Create `events/sarah-and-tom/`, `events/marcus-turns-40/`, `events/baby-rivera/` (each `content.json` + `photos/`).

*Confirm with the user before generating or downloading images.*

- [ ] **Step 1:** Use `npm run new-event` to scaffold each (`wedding`, `milestone`, `baby`), set `"sample": true`, and write realistic fictional copy (story, schedule, venue, RSVP deadline).
- [ ] **Step 2:** Make 4–6 photos per site (Canva `generate-image` in a consistent illustrated or scenic style, no real-person likenesses); save into each `photos/` folder with alt text in `content.json`.
- [ ] **Step 3:** `npm test && npm run build`; expect all pass and three folders in `dist/`.
- [ ] **Step 4:** `npm run deploy`. Verify each `https://<host>/s/<slug>/` loads, shows the sample ribbon, and has `X-Robots-Tag: noindex`; submit one test RSVP and one guestbook message on a showcase and confirm both appear in `npx wrangler d1 execute memory-web --remote --command "select * from rsvps"`; delete the test rows afterwards.
- [ ] **Step 5:** Commit: `feat: three showcase sites`.

---

### Task 15: CRM sheet and ops files

**Files:** Create `ops/crm/contacts.csv`, `ops/crm/vendors-pipeline.csv`, `ops/crm/events.csv`, `ops/crm/pricing.csv`, `docs/crm-guide.md`; Test `tests/ops.test.mjs`.

Header rows (exact):
- `contacts.csv`: `name,org,category,city,relationship,email,phone,source,status,last_contact,notes` (`category` ∈ photographer, planner, venue, dj, florist, caterer, other; `relationship` ∈ warm, cold; `source` ∈ builder, friend)
- `vendors-pipeline.csv`: `vendor,contact,stage,owner,next_step,next_date,notes` (`stage` ∈ identified, intro-requested, pitched, pilot-offered, pilot-active, paying, declined)
- `events.csv`: `slug,client,tier,channel,vendor,price,wholesale_price,status,intake_date,delivered_date,hours_spent,renewal_date,paid`
- `pricing.csv`: `tier,public_price,wholesale_price,renewal_price,includes` with rows Keepsake (149, none, 40) and Celebrate (349, 195, 50).

- [ ] **Step 1: Write failing test:** each CSV exists, its first line equals the header above, and `pricing.csv` has exactly the two launch tiers.
- [ ] **Step 2:** Run. Expect FAIL. **Step 3:** Create the files and `docs/crm-guide.md` (what each tab is for, how stages are used, the weekly 30-minute sync agenda).
- [ ] **Step 4:** Run. Expect PASS. Commit: `feat: crm templates`.
- [ ] **Step 5:** *Confirm with the user first.* Import the four CSVs as tabs of one Google Sheet named "Memory Web CRM" in Drive via the Drive/Sheets connectors; verify with `get_spreadsheet` that all four tabs and header rows exist. Ask for the partner's email before sharing; share as editor only after the user confirms the address.

---

### Task 16: Vendor pitch kit

**Files:** Create `vendor/one-pager.md`, `vendor/pitch-script.md`, `vendor/pilot-offer.md`, `vendor/wholesale-price-sheet.md`, `vendor/partner-agreement-draft.md`, `vendor/README.md`; Test `tests/vendor-kit.test.mjs`.

- [ ] **Step 1: Write failing test:** every file above exists; `partner-agreement-draft.md` contains the headings `## Pricing`, `## Turnaround`, `## Client relationship`, `## Photos and data`, `## Revisions`, `## Refunds`, `## Renewals`, `## Term`, and the line `DRAFT — not legal advice; review before use`; `wholesale-price-sheet.md` contains `$195`; `pilot-offer.md` mentions a testimonial and a 30-day feedback window.
- [ ] **Step 2:** Run. Expect FAIL.
- [ ] **Step 3:** Write the documents. One-pager: what Memory Web is, the showcases with URLs, tiers, wholesale Celebrate at $195, co-branded by default and white-label available, 48–72 hour turnaround from intake. Script: a 60-second call or DM opener plus answers to five objections ("I already use a gallery tool", "my clients use Zola", "what if you disappear", "who owns the client", "price"). Pilot offer: one free Celebrate site for a real client, a testimonial and 30 days of feedback in return. Agreement: plain-language clauses from spec §6.2, including that Memory Web bills renewals directly and the 90-day archive rule.
- [ ] **Step 4:** Run. Expect PASS. Then, with the user's OK, use Canva to turn `one-pager.md` into a one-page PDF design and record its link in `vendor/README.md`.
- [ ] **Step 5:** Commit: `docs: vendor pitch kit`.

---

## Partner tasks (non-code, tracked in the CRM)

| # | Task | Owner | Due |
|---|---|---|---|
| P1 | Pool both contact lists into the Contacts tab; mark warm vs cold | Both | End of week 1 |
| P2 | Check "Memory Web" name and a domain (and social handles) | Builder | Week 1 |
| P3 | Choose entity and payment processor; confirm revenue split and ownership | Friend | Week 2 |
| P4 | Confirm weekly hours available for pitching (assumed 3–4) | Friend | Week 0 |
| P5 | Review pricing and the partner agreement draft | Friend (and an advisor) | Before first pilot |
| P6 | Pick the starting local area from contact density | Both | Week 1 |
| P7 | List the first 10 vendors to approach and request warm intros | Friend | Week 2 |
| P8 | Pick the visual direction for the templates (Task 9 Step 1) | Both | Week 1 |

## Deferred (after P2 and P3)

Custom domain: buy the domain, put its DNS on Cloudflare, add a `routes` entry for `*.<domain>/*` and the apex in `wrangler.jsonc`, set `vars.BASE_DOMAIN`, redeploy, and re-run the route tests with the real domain. Guest photo uploads, Signature tier, print and video add-ons, optional password protection for event sites, and R2 photo storage (static assets are enough until galleries outgrow the asset limits) stay out until after week 6. These are deliberate trims from the spec's wider design; the user should confirm them.
