# Phase 1 tracker — 87.5 → 80 kg

A personal website for Phase 1 (Wed 9 Dec 2026 – Sun 28 Feb 2027), built from
`Phase1_87-80kg_from_9Dec.docx`.

## On your phone

The site is published privately at https://claude.ai/artifact/8TzXUoEbtLg8TGJzdc9T4N —
open it on your phone (signed in to Claude) and on your computer. Logs and
pinned videos sync between them through your Claude account; only you can read
them. Progress photos stay on the device that took them. Inside the published
page, demo videos open in YouTube rather than playing inline, and `#demo` at the
end of the link shows the sample data.

## On the web (Vercel)

Live at **https://weightloss-black.vercel.app** (Vercel project
`luthfan2/weightloss`). It's a plain static site: no build step, the repo root
is served as is, and `.vercelignore` keeps this README and the local launcher
out. Every push to `main` redeploys automatically.

On Vercel (or any host other than claude.ai) the site runs in website mode:
logs, pinned videos and photos stay in the browser you use, the YouTube demos
play inline, and Export backup saves a file. Nothing syncs between devices
there, so pick one device for logging, or use the claude.ai link above when
you want phone and computer to share data. The two copies keep separate data.

## Open it locally

Double-click **Start tracker.bat** (needs Python, which is installed). It serves
the folder at http://localhost:5173 and opens your browser. Leave the black
window open while you use the site.

Opening `index.html` directly also works, but the embedded YouTube demos may
refuse to play from a `file://` page.

## What's inside

| Section | What it does |
|---|---|
| Today | The day's timeline and sessions, with this week's sets/rounds from the 12-week ladder, rest-timer buttons, kg + bar-speed logging, alerts (light week, <6 h sleep, joints, Ramadan) |
| Daily log | Weight, waist, water, palms, sleep, sayur, sessions, notes — autosaves. Builds the "what to send me each day" report to copy |
| Progress | Weight vs the plan corridor, waist chart, Sunday verdict (section 14 rules), habit heatmap, main-lift charts, before/after photo slider |
| Checkpoints | 3 Jan / 31 Jan / 28 Feb with trend projection, milestones, the road to 70 kg |
| Program | The week, the ladder (current week highlighted), rules, Ramadan plan |
| Form & timer | Demo video for every exercise (swap/pin your own), round timer for rest, Thursday intervals, Friday circuit, Zone 2 |
| Food | Day targets, five-palm rule, kcal-per-gram-protein chart |

## Your data

Locally and on Vercel: stored only in this browser (localStorage; photos in IndexedDB). Use **Export
backup** in the footer now and then. `?demo` in the URL shows sample data in a
separate store; `?today=2027-01-10` previews any date.

Edit `js/plan.js` if the plan changes.
