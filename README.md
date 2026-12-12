# Heirloom Page

Personalized, hosted websites for life events. See `docs/superpowers/specs/` for the design and `docs/superpowers/plans/` for the implementation plan.

## Scripts
- `npm test` — run all tests (`node --test tests/`)
- `npm run build` — build `dist/` from `events/`, `templates/`, `site/`
- `npm run dev` — build and run locally with wrangler
- `npm run deploy` — build and deploy to Cloudflare
- `npm run new-event -- --template wedding --slug sarah-and-tom --title "Sarah & Tom" --date 2027-06-12`

## Layout
`scripts/` build + scaffolder · `templates/` one folder per template + `_shared/` · `events/<slug>/` one folder per event · `site/` marketing, pricing, partners, intake · `worker/` Cloudflare Worker + D1 migrations · `ops/crm/` CRM sheet templates · `vendor/` pitch kit · `docs/` design, plan, checklists
