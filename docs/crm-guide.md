# CRM guide: the "Memory Web CRM" sheet

One Google Sheet with four tabs. The CSV files in `ops/crm/` are the starting point for each tab (same column headers, in the same order), so the sheet can be re-created at any time.

## Tabs

**Contacts** (`contacts.csv`) is every person either partner knows who could be a vendor partner or a client. Both partners add rows here first (week 1). `category` is one of photographer, planner, venue, dj, florist, caterer, other. `relationship` is `warm` (they know one of us personally) or `cold`. `source` is `builder` or `friend`, so we know whose network each contact came from.

**Vendors pipeline** (`vendors-pipeline.csv`) is one row per vendor we are actively working. Move `stage` forward as things happen:

| stage | meaning |
|---|---|
| identified | on the list, no contact yet |
| intro-requested | a warm introduction has been asked for |
| pitched | the pitch was made (call, message or meeting) |
| pilot-offered | the free pilot site was offered |
| pilot-active | a pilot site is being built or is live |
| paying | has ordered a paid site at the wholesale price |
| declined | said no; note why in `notes` |

Always fill in `owner` (who is responsible for the next move), `next_step` and `next_date`. A row with no next step is a row that will be forgotten.

**Events** (`events.csv`) is one row per site we build: `channel` is `direct` or `vendor`; `price` is what the client pays; `wholesale_price` is what the vendor pays us (vendor channel only); `hours_spent` is real build time, logged at delivery (target average: 3 hours or less); `renewal_date` is one year after delivery.

**Pricing** (`pricing.csv`) is the launch price list: Keepsake and Celebrate only. Change it here first, then on the site pages.

## The weekly 30-minute sync
Same time each week, one shared screen on the sheet. Agenda:
1. Vendors pipeline: for each row that moved or is stuck, agree the next step and who owns it.
2. Events: anything in intake or revision; hours versus the 3-hour target.
3. New contacts to add or intros to ask for.
4. Money: what was invoiced, what was paid, renewals coming up in the next 60 days.

The friend's weekly time on this is assumed to be 3 to 4 hours, mostly pitching her own contacts; confirm that in week 0.
