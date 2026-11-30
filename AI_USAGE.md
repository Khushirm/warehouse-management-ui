# AI usage

## Tools

- **Claude Code** (Anthropic's terminal coding agent, model Claude Opus 5.5) was the main
  tool, used from a Windows terminal with access to the two project folders.
- No other AI tools were used.

## What it was used for

I gave Claude Code the full assessment brief and asked it to produce the complete
submission to an industry-standard level. I directed project decisions such as where the
repositories live, the commit authorship rules and the hosting setup. Claude Code then:

| Area | AI contribution |
| --- | --- |
| Specification | Turned the brief into the assumptions and rules in `DESIGN.md`: one-pallet locations, pallet "stays", the stale-unload check, admin accounts read-only, deactivation instead of deletion, the end-of-day history definition |
| Backend | Django project, models and constraints, migrations (including the grid/shuttle data migration), services, views, permissions, token authentication, error envelope, `seed_demo` / `reset_demo_warehouse` / `set_shuttle_status` commands, settings for SQLite and PostgreSQL |
| Frontend | React/TypeScript app structure, API client, React Query hooks, auth context, all pages and components, theme, responsive layout |
| Tests | 36 Django API tests and the Playwright suite (fixtures, data setup and cleanup, specs) |
| Docs and deployment | `README.md`, `DESIGN.md`, this file, the API README, `.env.example` files, `evaluation.json`, Render blueprints |

## How the output was checked

Nothing was accepted on the strength of having been generated. Each layer was run:

1. **API smoke test with curl** against a running server: health, login success and
   failure, 401 without a token, 403 for the wrong role, the validation error envelope,
   dashboard history, shuttle.
2. **`python manage.py test`**: 36 tests, all passing.
3. **`seed_demo` run twice** on the same database: the second run only updated
   passwords, created no duplicate accounts, and left the warehouse untouched.
4. **TypeScript `tsc -b`, ESLint and `vite build`** with no errors.
5. **Playwright**, run the way the evaluator does: fresh SQLite file → `migrate` →
   `seed_demo` → `runserver` + `npm start` → `npm test`. Then run a **second time on the
   same database** to confirm repeatability (27/27 both times).
6. **Visual review of screenshots** at 1366×860 and 390×844 (login, map, load dialog,
   dashboard, users, shuttle, mobile navigation).

## Concrete corrections made during verification

- **Login returned 403 instead of 401 for bad credentials.** The login view has no
  authenticator, so DRF could not produce a `WWW-Authenticate` header. Fixed by overriding
  `get_authenticate_header` on that view.
- **A unit test crashed** because DRF's `force_authenticate(None)` calls `logout()`, which
  needs Django's sessions app (not installed in this token-only API). The test now uses a
  fresh `APIClient`.
- **The unit tests took about 40 s** because of PBKDF2 password hashing. A fast hasher is
  now used **only** under `manage.py test`. The suite runs in under 1 s and real runs are
  unchanged.
- **The first Playwright run failed in setup.** `getByLabel('Password', { exact: true })`
  did not match because MUI's label text includes the required-field asterisk. Switched to
  role-based locators (`getByRole('textbox', { name: 'Password' })`).
- **ESLint flagged Playwright fixtures** (the empty `{}` destructuring Playwright requires,
  and `use` mistaken for a React hook). Added an override scoped to `e2e/` only.
- **Phone layout:** "Occupied" was cramped in ~60 px cells, so the icon and label now stack
  vertically on small screens. The mobile drawer had a "Menu" title hidden under the app
  bar; replaced it with a spacer.
- **Login throttle:** 20/min was close to what the suite needs when a worker restarts, so
  the default was raised to 30/min. Tests also share one login per role per worker.

## Remaining uncertainty

- **PostgreSQL** is exercised only on the hosted deployment. Local tests use SQLite. The
  locking code (`select_for_update`) is standard Django, but concurrency was verified
  with SQLite plus database constraints, not with a Postgres load test.
- Real iOS/Android devices and Safari/Firefox were not tested. Mobile was checked with
  Chromium phone emulation.
- Free hosting sleeps when idle. The first request after a pause is slow (see README).
- The visual design was judged from screenshots, not tested with users.
