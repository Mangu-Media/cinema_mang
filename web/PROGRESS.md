# Progress

Started: 2026-09-16 18:13 EDT
Updated: 2026-09-16 ~19:20 EDT

## Completed

- Watch slice 1: recs, history, player extras, browse sort, tests.
- Watch slice 2: vault, Top 10, decades, people, +15 PD titles, card peek, credits, skip/remaining.
- Watch slice 3: expressionist + pre-code, hover trailer, row arrows, play from start / mark watched.
- Studio: skip-to-floor, job loading/error/404, FAILED banner, Open in Watch on Night Shift, tab numbers + 1–7 keys, empty shots CTA, honest ingest pipeline errors.

## Tests / commands

- Stream unit tests: 28+ passed.
- `tsc --noEmit`: pass after each slice.
- `npm run build`: pass.
- Production Watch home: last match `divergesFromBaseline: false`.

## Browser

Watch: home, vault, people, Murnau, Sunrise, search, 1920s, help, expressionist, pre-code.
Studio: floor home, ingest, Night Shift job. Skip-to-floor present. Open in Watch present.
No console errors, no overflow on those smokes.

## Blockers / risks

- Archive.org thumbs/prints may 404; VaultArt + embed fallback remain.
- No git in this sandbox — cannot commit/push from here.
- Auth stays off.

## Next 3

1. Pipeline/home loading ≠ empty (query chrome)
2. Ingest nested-label / select focus polish
3. Captions only if a real VTT exists

## Production checks

First dated end-to-end proof. Runner: `npm run test:e2e` (Playwright, Chromium), spec `e2e/smoke.spec.ts`.
Local = `npm run dev` started by Playwright, no `DATABASE_URL`, no `XAI_API_KEY` (PGLite + heuristic pipeline).
Preview = read-only (`E2E_WRITE=0`), so the ingest step is skipped there by design.

| Date (UTC) | Target | Commit | URL | `/` | `/watch` | `/ingest` | `/pipeline` | `/bible` | Watch title → player | Ingest → Pipeline | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 2026-12-14 20:32 | local dev | `cea7f6d` + this branch | http://127.0.0.1:8080 | pass | pass | pass | pass | pass | pass | pass (job created, heuristic engine, visible on Pipeline) | 7/7 pass |
| 2026-12-14 20:33 | Vercel preview of PR #6 | `9fbd602` | https://cinema-watch-git-fix-tanstack-start-11693-redinc23s-projects.vercel.app | pass | **fail** (intermittent) | pass | pass | pass (failed once in 3 runs) | **fail** (intermittent) | skipped (read-only) | 3 runs: 4–5 pass / 1–3 fail |

Preview failures are all the same uncaught `Minified React error #418` (hydration text mismatch) on
`/watch`, once on `/bible`. The headings render fine; the zero-page-errors assertion is what trips.
Likely cause: time-of-day text rendered from `new Date()` during SSR and again on hydration
(`TonightRail` → `onNow()` / `upcomingSlots()`; `formatRelative` on the floor). It does not show in
dev because React only warns there. Fixing it (render clock-dependent text after mount, or pass a
single `now` from the loader) would turn the preview run green.

Also found: `npm test` fails 13/195 on a clean checkout (`scripts/*.test.mjs` read the gitignored
`.grok/` sandbox fixtures); product unit tests (`npm run test:unit`) are 84/84. CI gates on
`test:unit` and the E2E, and reports `npm test` without blocking.
