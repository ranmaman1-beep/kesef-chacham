# כסף חכם: אפליקציית התקציב של רן והודיה

Talk to the user (רן) in Hebrew. Partner: הודיה. Never put secrets (DB URL, API keys) in this repo: it is public.

## What this is
- Vanilla-JS PWA, Hebrew RTL, no build step. Root files are served by GitHub Pages:
  https://ranmaman1-beep.github.io/kesef-chacham/ (installed on both iPhones via Safari "Add to Home Screen").
- `engine.js` (data model, merge, categorize), `agents.js` (forecast, alerts, local chat brain, AI context), `app.js` (UI), `sw.js` (cache: bump its `kesef-vN` on every release), `index.html` (CSS + light/dark theme).
- State in localStorage `kesef_v1`; money in agorot; records have `updatedAt` + soft delete; `E.merge` = last-write-wins per record.
- Tests: `node test.js` must print `engine OK` and `agents OK`.

## Bot knowledge (folder `knowledge/`)
- Topic files the bot loads on demand with the `load_knowledge` tool (`KNOWLEDGE` list in `app.js`); the system prompt carries only the index, so ordinary turns stay small.
- `osek*.md` are built from the Shekel skill and `fines/consumer/small_claims.md` from the Jewish Legal Assistant skill (both MIT, see `knowledge/LICENSES.md`); `council.md` is our own. `A.osekCeiling` ports Shekel's `threshold.py` (test in `test.js`).
- Figures are dated (2026). Refresh in January from the skills' `references/figures.md`.

## Family sync + bot brain (folder `server/`)
- Vercel project `kesef-sync` (team MAMAN, slug `maman13`), URL https://kesef-sync-maman13.vercel.app.
  Not git-linked: redeploy by sending `server/` files with the Vercel `create_deployment` tool, target production.
- `api/sync.js`: POST {h} reads, POST {h, docs} upserts. `h` = 64-hex family code, stored only as sha256.
- `api/brain.js`: proxies Gemini `generateContent` with env `GEMINI_API_KEY`; only for families that already synced.
- Env vars (set in Vercel, never in code): `DATABASE_URL` (Neon project `kesef-sync`, id `dawn-cake-36546282`, table `docs`), `GEMINI_API_KEY`.
- The app: Settings → "סנכרון משפחתי" creates/joins a family code (localStorage `kesef_family`). Theme in localStorage `kesef_theme`.
- A Claude-artifact copy of the app also exists; it syncs through the artifact db, not this server.

## Open items
- `GEMINI_API_KEY` is not set yet: the bot falls back to the weak local brain until רן creates a free key at aistudio.google.com and adds it in Vercel → kesef-sync → Settings → Environment Variables (Production). Then redeploy `server/` and test the bot.
- Not yet tested end to end on two real iPhones.
