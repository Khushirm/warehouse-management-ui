# Design

## 1. Interpretation of the brief

A small warehouse with one shuttle. The floor is a fixed 5×5 grid (A–E × 1–5). **A1 is
the transfer point** and never holds stock; the other **24 locations hold at most one
pallet each**. Transfers complete instantly: *load* = palletise at A1, then the shuttle
stores the pallet in a chosen free location. *Unload* = the shuttle brings a pallet back
to A1, where it leaves stock immediately (no tray-clear step).

Three roles share one map:

| Capability | Admin | Auditor | Technician |
| --- | :-: | :-: | :-: |
| Sign in; view map, pallet details, shuttle status | ✓ | ✓ | ✓ |
| Load / unload | ✓ | – | ✓ |
| Auditor dashboard (statistics, 7-day history, stock list, movements) | ✓ | ✓ | – |
| User administration | ✓ | – | – |

The API enforces every rule above. The UI only mirrors them to hide what a user cannot do
(`src/auth/permissions.ts` ↔ `accounts/permissions.py`).

## 2. Architecture

```
Browser (React 19 + TypeScript + MUI 7, Vite)
  │  TanStack Query: polling, cache, mutations
  │  fetch + "Authorization: Bearer <token>"     JSON only
  ▼
Django 5.2 + DRF  ──  accounts app  (User, AuthToken, permissions, user admin)
                  ──  warehouse app (Location, Pallet, StockMovement, Shuttle,
                                     services.py = all stock writes, history.py)
                  ──  core app      (error envelope, /health/)
  ▼
SQLite (local/evaluation)  |  PostgreSQL (hosted, Render)
```

- **Frontend structure:** `api/` (typed client, React Query hooks), `auth/` (session,
  context, permission map), `components/` (layout, guards, the warehouse grid, dialogs,
  dashboard widgets), `pages/` (one per route). Non-map pages are lazy-loaded.
- **Backend structure:** views stay thin. Business rules live in `warehouse/services.py`
  (transfers) and `warehouse/history.py` (chart data), so they can be tested without HTTP.

### Data model

```
User (AbstractUser + role: admin|auditor|technician, is_active)
 └─< AuthToken (sha256 digest, expires_at)

Location (code A1..E5, column, row, kind: transfer|storage)  ← fixed rows from a data migration
 └─< Pallet (pallet_number, barcode, product_name, quantity,
             status: in_stock|unloaded, loaded_at/by, unloaded_at/by)
        └─< StockMovement (kind: load|unload, location, performed_by(+username snapshot), occurred_at)

Shuttle (identifier, status, battery_percent, last_activity_at)  ← one row from a data migration
```

A `Pallet` row is one **stay** in the warehouse. Unloading does not delete it: it becomes
`unloaded`, which keeps placement history and lets a pallet number be reused later.
Database constraints guard the important invariants even if application code had a bug:

- `UNIQUE(location) WHERE status='in_stock'`: one pallet per location;
- `UNIQUE(pallet_number)` and `UNIQUE(barcode)` `WHERE status='in_stock'`;
- `quantity >= 1`; `status` consistent with `unloaded_at`; battery 0–100; valid role.

## 3. Key workflows

**Login.** `POST /api/auth/login/` checks the password with Django's auth backend
(inactive users are rejected with the same message as a wrong password). It returns a
random 256-bit token. Only its SHA-256 digest is stored. Tokens expire after 12 h and are
deleted on logout, on password reset and when access is removed. Login is throttled per
IP (30/min).

**Load.** The dialog validates on the client (same rules as the server) and offers only
currently free locations. The server then, in **one transaction**:
1. locks the shuttle row (`SELECT … FOR UPDATE`). The single shuttle does one transfer at a
   time, so concurrent loads are serialised. On SQLite, `BEGIN IMMEDIATE` serialises writers;
2. checks that the shuttle accepts transfers (not `maintenance`/`offline`), that the
   location exists, is storage and is free, and that the pallet number and barcode are not
   already in stock;
3. creates the pallet and a `load` movement, and stamps the shuttle's last activity.

If two requests still race, the partial unique constraints raise and the API returns
`409 concurrent_update`.

**Unload.** The client sends the location **and the id of the pallet the user saw**. If the
location is empty or now holds a different pallet (another session unloaded and reloaded
it), the API returns `409 pallet_changed` instead of removing a pallet the user never
looked at. Unload requires a confirmation dialog because it removes stock.

**Live map.** The map polls `GET /api/warehouse/` every **3 s**. That one request returns
all 25 cells with pallet details, so polling cost stays flat. Changes from other sessions
therefore show within about 3 s plus request time, under the 5 s target. Polling pauses in
background tabs and refreshes on focus. A "Live · updated Ns ago" indicator turns into a
warning if refreshes fail. After any load/unload (success *or* failure) the map,
dashboard and shuttle queries are invalidated, so a conflict immediately shows the real
state.

**User administration.** Admins create users with role *auditor* or *technician*, edit
names and roles, reset passwords and remove/restore access. Design choices:
- **Remove access = deactivate**, not delete. Sessions are revoked immediately, and the
  audit trail (who loaded or unloaded what) stays intact. Access can be restored.
- **Admin accounts are read-only through the API.** The brief limits role assignment to
  auditor/technician. Blocking admin edits also rules out privilege escalation and
  removes the "last admin locks themselves out" failure. Admins are provisioned by the
  operator (`seed_demo` or `createsuperuser`-style tooling).
- Role changes apply on the next request, because permissions are read from the database
  each time. Password resets sign the user out everywhere.

## 4. The historical chart: what a daily value means

`GET /api/dashboard/` returns 7 points: today and the 6 previous calendar days in
`WAREHOUSE_TIME_ZONE` (default UTC).

- **Past day:** *occupied* = storage locations holding a pallet **at the end of that day**
  (at 00:00 the next day). A pallet counts if `loaded_at < end` and it was not unloaded
  before `end`.
- **Today:** the **live current value**, so the last bar always equals the map and the
  summary cards.
- **Free** = 24 − occupied. *Loads/unloads* = transfers during that day (shown in the
  chart's data table).

History is **derived from the same pallet records as current stock**, not stored
separately. It cannot drift from the current state, and every new load/unload shows up in
today's bar at once.

**Sample history.** On a database with no pallet records, `seed_demo` replays a
deterministic sequence (fixed random seed) of loads and unloads over the **10 days before
the seeding day**, between 07:00 and 18:00, keeping occupancy between 8 and 19. It ends
with 17 pallets in stock. Those pallets *are* the current stock, so the sample history and
the current state are one consistent dataset. Nothing is dated in the future. Re-running
`seed_demo` never adds or removes stock. The data is synthetic (EAN-style barcodes with
valid check digits, generic products).

## 5. Validation and failure handling

| Input | Rule (server; mirrored in UI) |
| --- | --- |
| Pallet number | Trimmed, upper-cased; 1–32 of `A–Z 0–9 -`, starting alphanumeric; unique among pallets in stock |
| Barcode | 4–64 of `A–Z a–z 0–9 -` (EAN/UPC/SSCC/Code-128 style); unique among pallets in stock |
| Product name | 1–120 chars after trimming; inner whitespace collapsed |
| Quantity | Integer 1–100,000 |
| Location | `A1`–`E5`, must be storage (not A1) and free |
| Passwords | 12–128 chars, no whitespace, not common/numeric-only/similar to username (Django validators) |
| Username | Django rules; unique case-insensitively |

Failure behaviour:
- Errors share one envelope: `detail`, a machine `code`, and `field_errors` where they
  apply. Forms attach field errors to the field (`aria-invalid`) and show the rest in an
  alert in the dialog. Outcomes are announced with a toast (`role=status`/`alert`).
- `401` anywhere ends the local session and returns to login with an explanation.
- Network failures and 15 s timeouts get a distinct "cannot reach the server" message.
  Queries retry transient errors twice but never retry 4xx.
- Double submission is prevented by disabling the submit button while pending. Even a
  repeated request cannot duplicate stock (unique pallet number in stock).
- A full warehouse disables loading with an explanation. An unavailable shuttle disables
  load/unload and shows a banner. The API also refuses (`409 shuttle_unavailable`).

## 6. Accessibility and responsiveness

- Colour is never the only signal. Each cell shows its state as text ("Free",
  "Occupied", "Transfer") plus an icon, the pallet number when occupied (≥ 600 px), and a
  descriptive `aria-label` ("B2: occupied by pallet PLT-10029"). A1 has a distinct slate
  colour and a striped pattern. White text on all three cell colours passes WCAG AA.
- Cells are keyboard-focusable buttons with a visible focus ring and `aria-pressed` for
  the selection. The chart has a text description and an expandable data table.
- Layout: permanent side navigation on desktop, a drawer behind a menu button on phones.
  The grid uses fractional columns, so it fits a 360 px screen without horizontal scrolling.
  Dialogs go full-screen on phones. Wide tables scroll inside their card.

## 7. Testing strategy

- **API unit tests** (`python manage.py test`, 36 tests): authentication and token
  lifecycle, user administration rules, every stock rule and conflict, the role matrix,
  the history definition, and seed idempotency, reproducibility and reset safety.
- **Playwright end-to-end** (UI repo, 27 tests including setup) against the real running
  UI, API and database. See README for the list and recorded results. Tests arrange state
  through the API, act through the UI, and assert in both the UI and the API.
  Repeatability: unique identifiers per run, `trackPallet` cleanup, and a setup step that
  removes only pallets left by interrupted earlier runs (prefix `E2E-`). Tests run
  serially (one worker) because they share one database.

## 8. Trade-offs and limitations

- **Token in `localStorage`, not an HttpOnly cookie.** UI and API are hosted on different
  sites, and cross-site cookies are increasingly blocked by browsers. The risk (token
  theft via XSS) is reduced by React's escaping, a strict Content-Security-Policy on the
  hosted UI, 12 h expiry and server-side revocation. Same-site hosting with cookie sessions
  would be the next step.
- **Polling instead of WebSockets/SSE.** Simple, works on free hosting, and meets the 5 s
  requirement. The cost is one small request every 3 s per open map. Conditional requests
  (ETag) or server-sent events would reduce it.
- **History computed on read.** About 21 small aggregate queries per dashboard request.
  Trivial at this scale. A larger warehouse would materialise daily snapshots.
- **Login throttling is per IP only.** There is no per-account lockout or audit of failed
  logins.
- **Single shuttle and instant operations.** No queueing, travel time or hardware states.
  Shuttle status/battery are stored values, changed only with the `set_shuttle_status`
  command.
- **Test users accumulate.** The user-admin E2E test creates a uniquely named user per
  run and finishes by removing its access. Users are never hard-deleted (by design).

## 9. Deferred work

- Pallet search/history page in the UI (the API already exposes `/api/pallets/` with
  search and paging).
- Admin UI to change shuttle status, with an audit record of each change.
- ETag/304 for the polled endpoints; SSE push.
- Per-account login lockout, password-change-on-first-login, and an audit log of admin
  actions.
- CSV export of stock and movements for auditors.
