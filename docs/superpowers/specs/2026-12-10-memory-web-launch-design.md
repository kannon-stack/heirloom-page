# Memory Web — Launch Design

Status: DRAFT for approval (builder review done, answers folded in). Nothing is built yet. Written 2026-12-10.

## 1. Intent and why

Memory Web builds personalized, hosted websites for life events (weddings, birthdays, baby showers, gender reveals, graduations, milestone celebrations). Two partners: the builder (technical, unlimited time, remote from a home lab) and a friend with business experience and a large personal network (little time, helps with setup and possibly post-launch).

The point is to make real money, not a hobby. Money comes from (1) tiered, done-for-you packages sold under the Memory Web brand and (5) selling the same sites at wholesale to event vendors (photographers, planners, venues) who resell them. Side projects (e.g. small-business sites on the same templates) are an accepted bridge income while Memory Web ramps.

Why done-for-you: free tools (Zola, Joy, The Knot) and DIY Canva/Etsy templates already own "self-serve and cheap". Etsy research (2026-12-10): custom wedding-site listings run ~$140 with hosting NOT included; DIY templates run $3.50–$10. The opening is "hosts do nothing, it looks personal, hosting and keepsakes are included".

## 2. Goals, non-goals, anti-goals

Goals
- First paid site within ~6 weeks of starting.
- 3 live showcase sites (references) by end of week 3.
- 3–5 vendor pilots running by week 5; first wholesale order by week 8.
- Average build time per site ≤ 3 hours (this is what makes the money work).
- Recurring revenue from yearly hosting/renewal.

Non-goals (for launch)
- A self-serve site builder or customer dashboard.
- Paid ad placements on event sites (needs traffic we won't have).
- Mobile apps, marketplace, multi-language, anything needing a full-time team.

Anti-goals (failure even if it technically works)
- Every site is a bespoke 20-hour project, so income is capped by the builder's hours.
- Revenue depends on one or two vendors.
- A guest-data or photo privacy incident (guest lists, children's photos).
- Competing on price against free tools.

## 3. Constraints

- Budget: near zero up front. Hosting must cost ~nothing until there is revenue.
- Friend's availability is limited: her tasks must be few, discrete and async (network list, partner calls, contract/pricing sanity, bookkeeping).
- Builder already runs agkbuilds.net on Cloudflare (Workers Builds + wrangler.jsonc, push-to-deploy). Reuse that pattern.
- Geography is undecided (see Open Questions).
- Not legal or tax advice: entity, contracts and privacy terms need the friend's/an advisor's review.

## 4. Approaches considered

- A. Vendor-first: pitch vendors, they resell at wholesale. Fastest volume; lower margin and concentration risk.
- B. Direct-first: market to couples/parents on social. Full margin; customer acquisition is the hard part and there is no portfolio yet.
- C. Vendor-led with a direct storefront: build 3 showcase sites and a public price list, spend most outreach effort on vendors, take direct sales on the side. Slower start than A by about 2 weeks.

Chosen: C, with the vendor program (A) run as its own track starting in week 1 in parallel with the showcase builds. Reason: customer acquisition, not build capacity, is the bottleneck; vendors solve it, and the showcases are needed for either path.

## 5. Decisions (as the user decided them)

- Done-for-you, built by the partners (user decision).
- Vendor-led plus direct storefront, with a distinct vendor-program track (user decision).
- Profit levers #1 (tiered packages) and #5 (vendor resale) (user decision).
- Home-lab, remote work; references from past events and "people we know" used for credibility and referrals (user decision).
- Vendor pitching: the friend pitches her own contacts; the builder supports with materials and sites (user decision, after review). Her time is limited, so the builder produces everything she needs: a one-page pitch, 3 sample sites, a short script, a pilot-signup form, and a pipeline sheet. Her target is roughly 3–4 hours a week, to be confirmed with her; the builder handles all production and any follow-up that is not a relationship conversation.
- Geography: local and remote (user decision). Local vendors in the partners' home area come first, because warm introductions and in-person trust are the main edge. Delivery and direct sales are fully remote, so the same offer also works for clients anywhere in the US. The specific area is chosen from the pooled contact lists in week 0–1.
- Income target: $1–2k/month within the first six months (user decision). That is roughly 5–8 sites a month at a mix of direct and wholesale Celebrate-tier sales, plus renewals as they start. This does not require a full-time scale-up, so templates and manual delivery are enough for launch; automation and extra builders are out of scope until the target is exceeded for two months.

## 6. Proposed design (my calls — open to correction)

### 6.1 Offer and pricing (illustrative, validate with first 5 conversations)

| Tier | Public price | Includes |
|---|---|---|
| Keepsake | ~$149 | One-page site from a template, 1 year hosting |
| Celebrate | ~$349 | Multi-section site, RSVP, photo gallery, guestbook, custom domain |
| Signature | ~$799 | Custom design pass, video recap, printed QR cards, priority turnaround |

- Yearly renewal ~$30–60 to keep the site live (recurring revenue).
- Add-ons: invitations/save-the-dates (Canva), printed memory book, QR cards, video recap.
- Keepsake at ~$149 sits at the Etsy market rate, so the pitch must stress hosting-included, zero effort for the host, and keepsakes; do not lead with price.

### 6.2 Vendor program (Track A)

- Pilot: first 3–5 vendors get one site for a real client free or heavily discounted in exchange for feedback and a testimonial.
- Wholesale: ~40–50% off the Celebrate tier and above only (validate against what vendors pay for gallery/portfolio tools). Vendor sets own retail price. Keepsake is NOT sold wholesale: ~40–50% off ~$149 is ~$75–90 per site, which is only ~$25–30/hour at a 3-hour build, before fees. (Added after review.)
- Co-branded by default; white-label as a higher-priced option.
- Intake: one form + photo upload; delivery in 48–72 hours. This repeatable intake is what lets one builder handle volume.
- One-page partner agreement: pricing, turnaround, ownership of client relationship, photos and data, revisions, refunds. Friend leads this.
- Referral flip side: Memory Web recommends the partner vendors to its direct clients (flat fee or commission).

### 6.3 Templates (first three)

1. Wedding (also covers engagement/anniversary) — drives the Celebrate tier.
2. Birthday / milestone (including graduation as a variant).
3. Baby shower / gender reveal.

Each template is a design system (colors, fonts, sections) plus a content file, so a new site is a content swap, not a redesign. Visual direction is for the builder to propose from 2–3 Canva/AI mood options.

### 6.4 Technical stack

- Static sites generated from `template + content.json` by a small build script (Node, as elsewhere on this machine).
- Hosted on Cloudflare (Workers static assets, same as agkbuilds.net); one wildcard domain with a subdomain per event; custom domains on higher tiers.
- Photos in R2; RSVP and guestbook via a small Worker with D1; no accounts or logins for guests.
- Guest-facing event sites are unlisted by default (noindex), optional password.
- AI assist for first-draft copy and image prep; Canva for artwork and printables; Firecrawl for vendor research/lead lists. The 9router models should be confirmed as working before they are counted on.
- One monorepo: `templates/`, `events/<slug>/content.json`, `scripts/`, `docs/`. Push-to-deploy.

### 6.5 Workspace

- Git monorepo above (builder).
- Shared Google Drive folder + Google Sheets "CRM" for the friend: partner pipeline, event tracker, pricing, invoices. Chosen because she can use it without any developer tools.
- A single chat channel for the two partners; weekly 30-minute sync.
- Lightweight ops docs: intake form, partner agreement draft, delivery checklist, pricing sheet.

### 6.6 Timeline (starts when approved)

- Week 0–1: Pool both contact lists into the CRM and rank vendors; confirm brand name and domain availability; decide business entity and payment method (friend leads); repo and Cloudflare skeleton; pick visual direction.
- Week 1–2: Wedding template + intake form; vendor outreach list built; first 5 partner conversations booked.
- Week 2–3: Birthday and Baby templates; three showcase sites live (may be friends/family events or a clearly labeled sample); public one-page price list and contact form.
- Week 3–5: Vendor pilots started (3–5); partner agreement finalized; feedback loop.
- Week 5–6: First paid site (direct or wholesale).
- Week 6–12: Iterate templates; first renewals not due yet; pitch additional vendors; add-ons (print/video).
- Throughout: side projects for bridge income, capped so they do not delay the vendor pilots.

### 6.65 Calls made after the builder review (marked as my calls)

- Launch offer is Keepsake + Celebrate only. Signature, printed items (QR cards, memory book) and video recap come after week 6, once real demand shows. Print goes through a print-on-demand service (e.g. Canva Print) so there is no inventory; video is done manually only when sold.
- The 3-hour average build cap applies to Keepsake and Celebrate. Signature is priced and scheduled separately.
- Photo gallery is host-curated at launch (host or vendor supplies the photos). Guest uploads are deferred: they add moderation, abuse handling, storage cost and a bigger privacy exposure, especially with children's photos.
- Revisions: 2 rounds during build, plus small post-launch edits in a monthly batch for the first 30 days. Further changes are a paid add-on.
- Billing and renewal: Memory Web bills the end client for hosting renewals directly, even on vendor-resold sites, so the renewal stays with us. If a site is not renewed it is archived for 90 days, the host is offered a data export, then it is deleted.

### 6.7 Success measures (proposed)

- Week 3: 3 showcases live. Week 5: 3 pilots running. Week 6: first paid site.
- Day 90: 10 paying sites, 3 active vendor partners, avg build ≤3 hours.
- Month 6: $1–2k/month revenue (5–8 sites a month). Review at week 12: if on pace, hold; if behind, check whether the bottleneck is vendor conversations (friend's time or network) or conversion (pricing/offer) before changing anything else.

## 7. Open questions / to decide

- Which local area to start in, and which vendors the two partners already know (network data not yet pooled — week 0–1 task; geography direction is decided: local first, remote delivery).
- How many hours a week the friend can actually give to pitching (assumed 3–4; confirm with her in week 0).
- Brand name and domain availability for "Memory Web" (not yet checked).
- Business entity, payment processor, revenue split between partners, and who owns what (friend leads; not legal advice).
- Whether the friend contributes any money, not only time.
- Privacy and data-retention rules for guest data and photos, including minors.

## 8. Left to the builder

Visual style per template, exact copy, form and Worker implementation details, build-script structure, outreach script wording, and exact wholesale percentages once vendor feedback arrives.
