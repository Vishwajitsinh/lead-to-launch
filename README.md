# Lead → Launch

A local-first console for running a one-person AI website agency. It finds local
businesses that have real customers but no working website, prices what that gap
costs them, builds them a demo site, writes the pitch, and tracks the deal.

```
01 SCRAPE → 02 AUDIT → 03 RANK → 04 BUILD → 05 OUTREACH
                                                  ↓
                                           PIPELINE (CRM)
```

Everything runs on `localhost`. No accounts, no hosted database, no bill unless
you choose to add one.

**It works with zero API keys.** Without credentials it runs on an offline demo
dataset and a local model, so you can walk all five steps before signing up for
anything.

---

## Table of contents

- [What it actually does](#what-it-actually-does)
- [Quick start (5 minutes)](#quick-start-5-minutes)
- [Your first run, step by step](#your-first-run-step-by-step)
- [Getting the API keys](#getting-the-api-keys)
- [Choosing a generation engine](#choosing-a-generation-engine)
- [How the numbers are calculated](#how-the-numbers-are-calculated)
- [Design families](#design-families)
- [The pipeline](#the-pipeline)
- [Project layout](#project-layout)
- [API reference](#api-reference)
- [Troubleshooting](#troubleshooting)
- [Limits and honest caveats](#limits-and-honest-caveats)
- [Contributing](#contributing)
- [License](#license)

---

## What it actually does

| Step | What happens | Needs a key? |
|---|---|---|
| **01 Scrape** | Pulls local businesses from Google Maps: name, address, phone, rating, review count, reviews, and whether they have a website. Plots them on a map. | Google Places (optional) |
| **02 Audit** | Fetches each business's site and measures time to first byte, HTTPS, mobile viewport, and whether any booking layer exists. Flags gaps and prices them. | No |
| **03 Rank** | Scores every prospect 0-100. The best targets have real-world trust and cash flow but no digital layer. | No |
| **04 Build** | Writes a design brief for that trade, then a full single-page website using the business's own reviews. Gives you a live demo link. | LLM (optional) |
| **05 Outreach** | Writes WhatsApp, email and Instagram openers plus a 5-day follow-up sequence, each carrying the demo link. | LLM (optional) |
| **Pipeline** | Tracks every prospect through seven stages with notes, follow-up dates and demo links. | No |

---

## Quick start (5 minutes)

### What you need first

**Node.js 20 or newer.** Check what you have:

```bash
node --version
```

If that errors or shows something below `v20`, install the LTS build from
[nodejs.org](https://nodejs.org). Nothing else is required to start.

### Install and run

```bash
git clone https://github.com/Vishwajitsinh/lead-to-launch.git
cd lead-to-launch
npm install
npm run dev
```

Open **http://localhost:3000**. That is the whole setup. You will see an amber
banner saying it is using the demo dataset, which is expected and correct until
you add a Google key.

To stop the server, press `Ctrl + C` in the terminal.

---

## Your first run, step by step

Follow this once with the demo data before touching any API keys.

### Step 01 — Scrape

Type a **niche** (`Dentist`, `Plumber`, `Cafe`) and a **location**
(`Bandra, Mumbai`). Set a limit, 20 is fine. Press **Scrape leads**.

You get a table and a map. Red map dots are businesses with no website. Those
are your targets. Press **Continue to audit**.

### Step 02 — Audit

Press **Audit N businesses**. Each business gets a card showing its gaps and an
estimated monthly revenue loss. Look at the top card: high review count plus no
website is the shape you are hunting.

### Step 03 — Rank

Press **Rank prospects**. You get a leaderboard sorted 0-100. Click a row to
select it. Press **Track** on any row to add it to your pipeline, or
**Track top 10** to add the whole top of the list at once.

Then press **Build a site for this lead**.

### Step 04 — Build

Press **Generate site**. Two things happen:

1. A **design brief** is written for that trade: which design family, which
   palette, what the hero should say, and which sections the page needs.
2. The **page** is written against that brief, using the business's own Google
   reviews.

Four tabs appear:

- **Preview** — the live site in a frame
- **Design brief** — the direction, plus a portable prompt you can copy into any
  other tool
- **Copy** — every piece of text with its own copy button
- **Code** — the complete single-file HTML

Press **Copy demo link**. That link is what you send the prospect.

### Step 05 — Outreach

Press **Generate outreach**. You get three opening messages (WhatsApp, email,
Instagram) and a five-day follow-up sequence, each carrying the demo link and
citing the business's real rating and review count. Every message has a copy
button. Toggle **Hinglish / English** for the tone.

### Pipeline

Click **Pipeline** in the header. Every prospect you tracked is on a board with
seven stages. Click a card to add notes, set a follow-up date, change the stage,
or open WhatsApp. Building a site for a tracked lead attaches the demo link and
moves it to **Demo sent** automatically.

---

## Getting the API keys

Both are optional. Add them when you want to move from demo data to real work.

Create a file named `.env.local` in the project root (copy `.env.example` if you
prefer). **Never commit this file.** It is already git-ignored.

### Google Places (real businesses)

Without this, step 01 returns a synthetic demo dataset.

1. Go to the [Google Cloud Console](https://console.cloud.google.com/) and
   create a project.
2. Enable **Places API (New)** — the new one, not the legacy Places API.
3. Enable billing on the project. Google requires a card, and gives a monthly
   free allowance that comfortably covers testing.
4. Create an API key under **Credentials**, then restrict it to Places API (New).
5. Put it in `.env.local`:

```
GOOGLE_MAPS_API_KEY=your_key_here
```

6. Restart the dev server (`Ctrl + C`, then `npm run dev`). Env files are only
   read at startup.

The amber demo banner disappears and the source tile reads **Google Places**.

### A generation engine (real copy)

Steps 04 and 05 need a language model. You have two options, covered next.

---

## Choosing a generation engine

Set `LLM_PROVIDER` in `.env.local` to pin one, or leave it unset to try Claude
first and fall back to Ollama.

### Option A — Ollama (free)

No card, no API bill. Install [Ollama](https://ollama.com), then:

```bash
ollama serve          # leave this running in its own terminal
ollama pull qwen3:8b  # or any local model you like
```

```
LLM_PROVIDER=ollama
OLLAMA_MODEL=qwen3:8b
```

Local models honour Ollama's JSON-Schema `format` parameter. Ollama Cloud models
ignore it, so the schema is also stated in the prompt and the JSON object is
extracted from the reply — both paths land on the same validated shape.

### Option B — Anthropic Claude (paid, better copy)

1. Get a key at [console.anthropic.com](https://console.anthropic.com/settings/keys).
2. Add credits to the account. A key with no balance returns a billing error.

```
ANTHROPIC_API_KEY=sk-ant-...
LLM_PROVIDER=claude
```

### What the difference looks like

Same dental clinic, same prompt:

| | Claude | Local model |
|---|---|---|
| Headline | "Dentist in Bandra West, book today on WhatsApp" | "Book your dental checkup in minutes" |
| Trust badges | includes *"Near Mehboob Studio"*, the actual landmark from the address | generic: "Same-day slots" |
| Sections | 5, including *"Tooth pain right now?"* | 4 standard sections |

Claude works local landmarks and the business's own numbers into the pitch. A
small local model writes competent boilerplate. **The structure, palette,
photography and layout are identical either way** — those live in code, not in
the model.

If every engine fails, the step falls back to an offline template and shows you
a banner explaining which engine dropped out and why. It never leaves you stuck.

### All environment variables

| Variable | Does | Default |
|---|---|---|
| `GOOGLE_MAPS_API_KEY` | Real Google Places results in step 01 | Demo dataset |
| `LLM_PROVIDER` | Pin one engine: `claude`, `ollama`, `template` | Claude if keyed, else Ollama, else templates |
| `OLLAMA_HOST` | Where Ollama is listening | `http://localhost:11434` |
| `OLLAMA_MODEL` | Which Ollama model to use | `gpt-oss:20b-cloud` |
| `ANTHROPIC_API_KEY` | Enables Claude for steps 04 and 05 | Falls through to Ollama |
| `CLAUDE_MODEL` | Claude model override | `claude-opus-5` |

---

## How the numbers are calculated

The revenue estimate is a **model, not a measurement**. Here is exactly what it
does, so you can judge it and tune it. All of it lives in
[`src/lib/scoring.ts`](src/lib/scoring.ts).

```
monthly searches   ≈ (reviews × 12 customers per review ÷ 24 months) × 3 × rating boost
missed searches    = monthly searches × leak rate for the presence tier
revenue lost/month = missed searches × 18% conversion × niche ticket size
```

**Leak rate** is the share of searchers who bounce to a competitor:

| Web presence | Leak rate |
|---|---|
| No website at all | 55% |
| Social or aggregator page only | 40% |
| Weak site builder page | 25% |
| Real working website | 5% |

**Ticket size** is per niche, from ₹600 (cafe) to ₹25,000 (real estate).

**The score** is out of 100:

| Component | Max | Measures |
|---|---|---|
| Trust | 25 | Rating above a 3.5 baseline |
| Volume | 25 | Review count, log-scaled so 400 reviews does not drown 80 |
| Gap | 30 | How broken the web presence is |
| Opportunity | 20 | Money on the table, saturating at ₹2 L per month |

Calibrate the constants to your market before quoting any of these numbers to a
real business.

---

## Design families

A dental clinic and a welding workshop should not be the same template in a
different colour. The brief picks one of eight families in
[`src/lib/aesthetics.ts`](src/lib/aesthetics.ts), and the family changes the
**section architecture**, not just the skin.

| Family | Built for | Hero | Services block | Reviews block | Order note |
|---|---|---|---|---|---|
| `clinical` | Dentists, doctors, labs | split | hairline rows | quiet columns | proof first |
| `glass` | Salons, spas, interiors | overlay | bento tiles | scroll rail | proof first |
| `industrial` | Plumbers, garages, builders | split | spec list | quote ticker | proof first |
| `hospitality` | Cafes, restaurants, bakeries | stacked | alternating photo splits | scroll rail | **reviews before menu** |
| `kinetic` | Gyms, coaching, academies | overlay | numbered index | quote ticker | proof first |
| `editorial` | Photographers, weddings | stacked | numbered index | one display pull quote | **reviews first, no FAQ** |
| `aurora` | Studios, agencies, brands | overlay | bento tiles | scroll rail | dark-first |
| `minimal` | Boutiques, architects | stacked | hairline rows | one display pull quote | inline proof, no tiles |

Bento tiles appear in **two** families only, where panels are the material.
Everywhere else the services block is rows, a numbered index, a spec list, or
alternating photo splits.

Two families also reorder the page: hospitality puts reviews above the menu
because people pick a restaurant on other people's word, and editorial opens on
one large quote and drops the FAQ, because that enquiry is a conversation.

Override the pick from the dropdown on step 04, or by passing `aesthetic` to
`POST /api/build`.

### What is enforced in code, not left to the model

- **Palette** comes from [`src/lib/design.ts`](src/lib/design.ts). The model
  picks a name from a fixed set; the hex values are fixed. This rules out the
  purple-gradient look and the beige-and-brass default.
- **Photography** is trade-matched from
  [`src/lib/photos.ts`](src/lib/photos.ts). Every image was fetched and looked
  at before it went in the list, so a dental clinic gets a surgery rather than a
  random stock landscape.
- **Copy** passes through [`src/lib/copy.ts`](src/lib/copy.ts), which rewrites
  em dashes into real punctuation. It is the loudest tell that a page was
  machine-written, and prompting alone does not hold.
- **Grid maths** solves cell spans so a bento or review grid always ends on a
  complete row, with no orphan tile.

### Generated sites

Each site is a **single self-contained HTML file**: inlined CSS, no build step,
no CDN. It renders offline and can be emailed to a prospect as one attachment.
It includes JSON-LD structured data, a sticky mobile call-to-action, light and
dark themes, and honours `prefers-reduced-motion`.

---

## The pipeline

The CRM half. Toggle it in the header.

- **Track** a lead from the ranking table, or **Track top 10** in one action.
- Seven stages: new, contacted, replied, demo sent, negotiating, won, lost.
- Per prospect: timestamped notes, a follow-up date that flags itself when
  overdue, stage history, and one-tap WhatsApp, call, demo and Maps links.
- Header totals: open prospects, open pipeline value per month, won value, and
  follow-ups due.

Storage is a JSON file at `.data/prospects.json`, git-ignored. No database: it
survives restarts, you can open it in a text editor, and you can copy it between
machines. Writes go through a temp file and a rename, and are serialised, so an
interrupted write cannot truncate your pipeline.

---

## Project layout

```
src/
  app/
    page.tsx              Console shell: header, step nav, view switch
    api/
      scrape/             Google Places search, demo dataset fallback
      audit/              Site probing and gap pricing
      rank/               0-100 scoring
      build/              Two-pass generation: design brief, then page
      outreach/           Messages and the 5-day sequence
      crm/                Pipeline CRUD
    preview/[id]/         Serves a generated site as a shareable page
  components/
    steps/                One component per workflow step
    PipelineView.tsx      Kanban board
    MapView.tsx           Leaflet map
    ui.tsx                Shared primitives
  lib/
    aesthetics.ts         Eight design families and their section architectures
    design.ts             Palettes, light and dark
    photos.ts             Trade-matched, visually verified photography
    site.ts               HTML renderer and the block library
    scoring.ts            Revenue model and prospect scoring
    llm.ts                Engine selection: Claude, Ollama, template
    copy.ts               Copy sanitiser
    crm.ts                File-backed prospect store
    places.ts             Google Places client and demo generator
```

### Commands

| Command | Does |
|---|---|
| `npm run dev` | Start the dev server on port 3000 |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type check |

---

## API reference

Every step is a plain HTTP endpoint, so you can script the whole workflow
without the UI.

| Endpoint | Body | Returns |
|---|---|---|
| `POST /api/scrape` | `{ niche, location, limit }` | `{ leads, source }` |
| `POST /api/audit` | `{ leads, niche }` | `{ audits, totalLost }` |
| `POST /api/rank` | `{ leads, audits }` | `{ ranked, topScore, totalOpportunity }` |
| `POST /api/build` | `{ lead, audit, aesthetic? }` | `{ build, generator, warning }` |
| `POST /api/outreach` | `{ lead, audit, demoUrl, hinglish }` | `{ outreach, generator, warning }` |
| `GET /api/crm` | | `{ prospects, summary }` |
| `POST /api/crm` | `{ lead, audit, score, niche, location }` | `{ prospect, summary }` |
| `PATCH /api/crm/:id` | `{ stage?, note?, nextActionAt?, previewUrl? }` | `{ prospect, summary }` |
| `DELETE /api/crm/:id` | | `{ ok, summary }` |
| `GET /preview/:id` | | The generated site as HTML |

Example:

```bash
curl -s http://localhost:3000/api/scrape \
  -H "Content-Type: application/json" \
  -d '{"niche":"Dentist","location":"Bandra, Mumbai","limit":10}'
```

---

## Troubleshooting

**The amber "demo dataset" banner will not go away.**
`GOOGLE_MAPS_API_KEY` is missing, or the server was not restarted after you
added it. Env files are read once at startup.

**Google returns `API_KEY_INVALID` or `REQUEST_DENIED`.**
Usually one of: Places API (New) is not enabled, billing is not on, or the key
restriction excludes the API. Enabling the legacy Places API is not enough.

**Steps 04 and 05 say "Offline template".**
No engine was reachable. Hover the badge for the reason. Common causes: no
`ANTHROPIC_API_KEY`, no credit on the Anthropic account, or `ollama serve` not
running.

**"Preview expired" when opening a demo link.**
Generated sites live in memory and are cleared when the dev server restarts.
Re-run step 04 to rebuild it.

**The map is blank.**
Tiles come from OpenStreetMap and need internet access. Markers still plot.

**Port 3000 is already in use.**
`npm run dev -- -p 3001`.

**Audit shows no load time for some sites.**
Those sites were unreachable from your machine: a timeout, a TLS failure, or a
firewall. The row still counts the URL as a real presence, so it may understate
the gap.

---

## Limits and honest caveats

- **Revenue figures are estimates** derived from review counts as a proxy for
  demand. Calibrate before quoting them to a business.
- **The pipeline is single-user.** One JSON file, no locking. Fine for one
  person, wrong the moment two people share it.
- **Previews are in-memory** and do not survive a restart.
- **Generated copy needs a read before it is sent.** A model can still get a
  detail wrong about somebody's business.
- **Respect the platforms.** Google's Places terms govern what you may store and
  display. Outreach is subject to local anti-spam law, and WhatsApp has its own
  rules on unsolicited business messaging. Sending is your responsibility.

---

## Contributing

Issues and pull requests are welcome.

```bash
git checkout -b your-branch
npm install
npm run dev
```

Before opening a PR, please make sure these pass:

```bash
npx tsc --noEmit
npm run build
npm run lint
```

Two conventions worth knowing if you touch the generator:

- **New photography must be looked at before it is added.** Fetch the candidate,
  view it, then add it to `src/lib/photos.ts`. Do not guess image IDs.
- **New design families declare their own section architecture** in
  `src/lib/aesthetics.ts`. A family that reuses an existing wireframe with new
  colours defeats the point.

---

## License

[MIT](LICENSE). Copyright (c) 2026 Vishwajitsinh Mahida.

Built with [Next.js](https://nextjs.org), [Tailwind CSS](https://tailwindcss.com),
[Leaflet](https://leafletjs.com), and [Zustand](https://zustand-demo.pmnd.rs).
Photography from [Unsplash](https://unsplash.com). Map data from
[OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
