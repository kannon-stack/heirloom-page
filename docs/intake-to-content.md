# Intake form → `content.json`

The intake form (`/intake.html`) posts `kind: "intake"` to `/api/lead`. The client's name and email are the lead's own `name` and `email`; every other field below is a key in `payload`. Read leads with:

```powershell
npx wrangler d1 execute memory-web --remote --command "select id, name, email, payload, created_at from leads where kind = 'intake' order by id desc"
```

| Intake field (`payload` key) | Goes to `content.json` | Notes |
|---|---|---|
| `event_type` | `template` | wedding, anniversary → `wedding`; birthday, graduation, other milestone → `milestone`; baby-shower, gender-reveal → `baby` |
| `title` | `title` | Exact spelling the client typed, e.g. `Sarah & Tom` |
| `event_date` | `date` | `YYYY-MM-DD` |
| `preferred_slug` | `slug` | Lowercase, hyphens, 3–40 chars. If taken or reserved, pick one and tell the client |
| `headline` | `headline` | Short line under the title. If blank, draft one |
| `story` | `story` | Blank line between paragraphs. If thin, draft with AI and let the client approve |
| `venue_name`, `venue_address`, `venue_map_url` | `location.name`, `.address`, `.mapUrl` | `mapUrl` must start with `https://`; leave empty if none |
| `schedule` (one line each: `4:00 PM - Ceremony`) | `schedule[]` as `{time, label}` | Split on the first ` - ` |
| `rsvp_deadline` | `rsvp.deadline` | `YYYY-MM-DD` or empty |
| `tier` | `rsvp.enabled`, `guestbook.enabled`, custom domain | `keepsake`: both off, no custom domain. `celebrate`: both on, custom domain offered |
| `theme` (baby only) | `theme` | `blush`, `sage` or `sky`; empty keeps the neutral default |
| `photo_folder_url` | `photos[]` | Download the photos, resize to ≤ 1600 px on the long edge, save in `events/<slug>/photos/`, write a short `alt` for each |
| `notes` | none | Read before starting; anything unusual goes to the client as a question |

After saving the file: `npm test && npm run build`, then follow `docs/delivery-checklist.md`.
