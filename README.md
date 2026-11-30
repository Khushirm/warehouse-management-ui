# Warehouse Management System: UI

React + TypeScript frontend for a small warehouse: a live 5×5 floor map, pallet loading
and unloading through transfer point A1, shuttle status, an auditor dashboard with
7-day occupancy history, and admin user management. It talks to a Django REST Framework API.

| | |
| --- | --- |
| UI repository (this one) | https://github.com/Khushirm/warehouse-management-ui |
| API repository | https://github.com/Khushirm/warehouse-management-api ([setup README](https://github.com/Khushirm/warehouse-management-api#readme)) |
| Hosted UI | https://wms-ui-mhkp.onrender.com |
| Hosted API | https://wms-api-fvqc.onrender.com (health: https://wms-api-fvqc.onrender.com/health/) |
| Login page | https://wms-ui-mhkp.onrender.com/login |
| Design decisions | [DESIGN.md](DESIGN.md) |
| AI usage | [AI_USAGE.md](AI_USAGE.md) |

**Demo usernames:** `demo_admin`, `demo_auditor`, `demo_technician`. Hosted passwords are
supplied separately and are not in this repository.

## Features

- **Warehouse map** for all roles. Green = free, red = occupied, slate with stripes =
  transfer point A1. Each cell also states its status in text and carries an icon. A
  legend is shown. Selecting a location shows the pallet's details. Updates from other
  sessions appear within 5 s (3 s polling).
- **Load** (technician/admin): a dialog for pallet number, barcode, product, quantity and
  destination (free locations only). Validation is mirrored from the API, with clear
  success and failure feedback.
- **Unload** (technician/admin): confirm, then the pallet returns to A1 and leaves stock.
  It is refused if the pallet changed since you selected it.
- **Shuttle status** for all roles: identifier, status and battery from the database.
- **Auditor dashboard** (auditor/admin): occupied/free/utilisation/units, a 7-day stacked
  occupancy chart with a data table, a searchable and sortable stock list, and recent
  movements.
- **User management** (admin): create users, assign auditor/technician roles, reset
  passwords, remove/restore access.
- Responsive from 360 px phones to desktop. Keyboard and screen-reader friendly.

## Supported runtimes

| | Version |
| --- | --- |
| Node.js | **20.19+ or 22.12+** (developed on Node 24; `.nvmrc` pins 22) |
| npm | 10+ |
| Python (API) | 3.12 or 3.13 |
| Browser for tests | Chromium via Playwright 1.56 |

Stack: React 19, TypeScript 5.8, Vite 6, MUI 7 (+ MUI X Charts 8), TanStack Query 5,
React Router 7, React Hook Form + Zod, Playwright.

## Running locally

Start the API first (full details in the
[API README](https://github.com/Khushirm/warehouse-management-api#readme)):

```bash
# in the API repository
python -m venv .venv && source .venv/bin/activate     # Windows: .venv\Scripts\activate
pip install -r requirements.txt
export EVAL_ADMIN_PASSWORD=... EVAL_AUDITOR_PASSWORD=... EVAL_TECHNICIAN_PASSWORD=...   # your own disposable values
python manage.py migrate --noinput
python manage.py seed_demo          # demo accounts + reproducible sample history (idempotent)
python manage.py runserver 127.0.0.1:8000 --noreload
```

Then the UI:

```bash
# in this repository
npm install
VITE_API_BASE_URL=http://127.0.0.1:8000 HOST=127.0.0.1 PORT=5173 npm start
```

Open http://127.0.0.1:5173 and sign in with one of the demo accounts.

### Environment variables

| Variable | Used by | Default | Meaning |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` → `API_BASE_URL` → `REACT_APP_API_BASE_URL` | app | `http://127.0.0.1:8000` | API origin (first one set wins; read at dev-server start / build time) |
| `HOST`, `PORT` | `npm start` | `127.0.0.1`, `5173` | Dev server bind address |
| `UI_BASE_URL` (or `BASE_URL`) | tests | `http://127.0.0.1:5173` | UI under test |
| `API_BASE_URL` | tests | `http://127.0.0.1:8000` | API used to arrange and verify data |
| `EVAL_{ADMIN,AUDITOR,TECHNICIAN}_USERNAME` | tests | `demo_<role>` | Demo usernames |
| `EVAL_{ADMIN,AUDITOR,TECHNICIAN}_PASSWORD` | tests | **required** | Must match what `seed_demo` was given |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | tests | `reports/playwright-results.json` | Full JSON report path |

`.env.example` lists them with placeholders. For local runs you can copy it to the
git-ignored `.env.local`. Real environment variables always take precedence.

### Other scripts

`npm run build` (type-check + production build), `npm run lint`, `npm run typecheck`,
`npm run preview`.

## Running the Playwright tests

The suite exercises the **running** UI and API. It does not start servers itself.

```bash
npx playwright install chromium      # once
# API and UI running as above, EVAL_* variables exported with the same values given to seed_demo
npm test
```

`npm test` = `playwright test`: Chromium only, one worker, no retries. It prints a list
report, writes the **full JSON report** to `$PLAYWRIGHT_JSON_OUTPUT_FILE` (default
`reports/playwright-results.json`), and writes an HTML report to `reports/html`
(`npm run test:report`). It exits non-zero if any test fails.

### What is covered

| Spec | Scenarios |
| --- | --- |
| `global.setup.ts` | API health; removes pallets left by interrupted earlier runs (prefix `E2E-` only); signs in each role through the UI and saves the session |
| `auth.spec.ts` | Invalid login is rejected generically; deep link → login → back to the page; for each role: correct role badge and only the permitted navigation; sign out ends the session |
| `access-control.spec.ts` | API returns 401 anonymously; auditor gets 403 on load/unload/users; technician gets 403 on dashboard/users; admin reaches everything; auditor UI has no stock actions; technician sees an access message on admin/auditor pages |
| `stock.spec.ts` | Load through the dialog (map, details panel and API all agree; input normalised); unload through confirm (location freed in UI and API); client validation plus duplicate pallet number rejected by the server with nothing stored; API rejects occupied location and A1; **stale unload refused** when another session swapped the pallet |
| `live-sync.spec.ts` | A change made by another user appears on an open map **within 5 s**, for load and for unload |
| `dashboard.spec.ts` | Cards match the API; 7 history points summing to 24; today equals current occupancy; data table; stock table row count |
| `shuttle.spec.ts` | Identifier, status and battery match the database |
| `users.spec.ts` | Admin creates a technician who can then sign in; password reset invalidates the old password and signs out the other session; removing access blocks login; admin rows are read-only; weak or common passwords rejected (client and server) |
| `responsive.spec.ts` | 390×844 phone: all 25 cells fit with no horizontal scroll, text status present, drawer navigation works |

Test data: each test creates uniquely named pallets/users and unloads its pallets
afterwards, so the suite can be re-run against the same database. Users created by the
user-admin test are left deactivated (users are never hard-deleted by design).

### Recorded results

Run on 2026-11-30 (Windows 11, Node 24.13, Python 3.13, Chromium 141), following the
evaluator flow: fresh SQLite → `migrate --noinput` → `seed_demo` → `runserver` + `npm start` → `npm test`:

```
27 passed (38.6s)   first run on a fresh database
27 passed (38.5s)   immediate second run on the same database (repeatability)
```

No tests are skipped, failing or flaky. Recorded output (local paths replaced with `<repo>`):
[`docs/test-results/`](docs/test-results/) has the full JSON reports
(`playwright-results.json` = fresh run, `playwright-results-repeat-run.json` = repeat run)
and the console logs. API unit tests: `python manage.py test` → 36 passed.

## Known limitations

- Hosting is on Render's free plan (deployed 2026-12-01 from the `render.yaml`
  blueprints in both repositories). The API instance sleeps after ~15 minutes idle, so the
  first request after that can take 30-60 s (the UI shows a loading state, then recovers).
  Render's free PostgreSQL expires 30 days after creation (around 2026-12-31), which
  covers the 14-day review window. The UI is a static site and does not sleep.
- Updates use 3 s polling rather than push.
- The session token is kept in `localStorage` (cross-site hosting; see DESIGN.md §8).
- Shuttle status and battery are stored values with no live hardware. Changing them is
  operator-only (`set_shuttle_status` command).
- Tested in Chromium (desktop and phone emulation) only.

More trade-offs and deferred work: [DESIGN.md](DESIGN.md#8-trade-offs-and-limitations).

## Attribution

Built on open-source libraries (React, MUI, TanStack Query, React Router, React Hook Form,
Zod, Vite, Playwright; Django, Django REST Framework, django-cors-headers). No templates
or pre-existing project code were used. AI assistance is described in
[AI_USAGE.md](AI_USAGE.md).
