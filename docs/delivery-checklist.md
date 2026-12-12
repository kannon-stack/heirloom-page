# Delivery checklist (Keepsake and Celebrate)

Target: **3 hours or less** per site, start to finish. Log the real hours in `ops/crm/events.csv` (`hours_spent`) every time; the day-90 goal is an average ≤ 3 hours.

| # | Step | Budget |
|---|---|---|
| 1 | Read the intake lead; reply with any questions (see `docs/intake-to-content.md`) | 10 min |
| 2 | `npm run new-event -- --template <t> --slug <slug> --title "<title>" --date <YYYY-MM-DD>` | 5 min |
| 3 | Copy: draft headline and story with AI if the client's text is thin, then edit it to sound like them | 25 min |
| 4 | Photos: download, resize to ≤ 1600 px long edge, save in `events/<slug>/photos/`, write alt text | 30 min |
| 5 | Fill in `content.json` (schedule, venue, RSVP deadline, flags for the tier) | 20 min |
| 6 | `npm test && npm run build`; open the page and check it at 375 px wide (no sideways scroll) | 20 min |
| 7 | `npm run deploy`; send a test RSVP and a test guestbook message, then delete those rows | 15 min |
| 8 | Send the draft link. Revision round 1 | 25 min |
| 9 | Revision round 2 | 15 min |
| 10 | Final deploy, invoice, set `renewal_date` (one year out), log hours and `delivered_date` in the CRM | 15 min |
| | **Total** | **180 min** |

## Rules
- Two revision rounds are included while building. For 30 days after launch, small edits are batched once a month. Anything beyond that is a paid add-on.
- Keepsake: one page, hosting for a year, RSVP and guestbook off, no custom domain. Celebrate: RSVP, gallery, guestbook, custom domain.
- Photos are host-supplied only. There are no guest uploads yet.
- Renewals are billed by Heirloom Page directly, even for vendor-resold sites. A site not renewed is archived for 90 days, the host is offered an export of RSVPs and guestbook, then it is deleted.
- Event sites are `noindex` and unlisted. Never post a client's site link publicly without their say-so.
- Children's photos: confirm the adult hosting the event is the one supplying and approving them.

## Drafting copy with AI
- The local 9router lists these model ids at `http://localhost:20128/v1/models` (checked 2026-12-10): `Free-Coding`, `Free-Planning`, `Free-Debugging`, `Claude-Resilient`, `Free-Research-Writer`, `Free-Research-Light`, plus many `nvidia/...` models.
- Chat requests to that router return `401 Missing API key` without a key, so a working test prompt is **not yet confirmed**. Until someone sets the key and tries `Free-Research-Writer` or `Claude-Resilient` on a short fictional prompt, draft copy with Claude directly.
- Never paste a client's private details (full guest lists, contact info, children's names beyond what appears on the site) into any model.
