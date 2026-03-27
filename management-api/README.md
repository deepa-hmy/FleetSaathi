# FleetSaathi Management API

Backend API for the **FleetSaathi Director** (management mobile) app. The app **does not use Firebase**; all auth, KPIs, and reports go through this API. Firebase (Firestore + Auth REST) is used only on the server.

## Endpoints (replace former Firebase usage in the app)

| Method | Path | Replaces in app | Description |
|--------|------|-----------------|-------------|
| POST | `/auth/login` | Firebase Auth sign-in | Body: `{ email, password }`. Server verifies password via Firebase REST, then returns `{ user, AID }` or `{ error }`. **Use this for app login.** |
| POST | `/auth/user-by-email` | (optional) Email-only lookup | Body: `{ AlreadyExistedUserEmail }`. Returns `{ user, AID }` or `{ error }`. No password check. |
| GET | `/api/kpis` | Firestore KPI reads | Dashboard KPIs (fleet, issues, fuel/maintenance, renewal). Header: `x-aid`. |
| GET | `/api/reports/catalog` | Firestore systemReport + customReport | List of reports. Header: `x-aid`. |
| POST | `/api/reports/data` | Firestore report collections | Report rows for date range. Body: `{ report, startDate, endDate?, vehicleId? }`. Header: `x-aid`. |
| GET | `/health` | — | Health check. |

## Setup

1. **Clone / enter project**
   ```bash
   cd management-api
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Firebase credentials**
   - **Firestore (required):** Service account key from [Firebase Console](https://console.firebase.google.com) → Project settings → Service accounts → Generate new private key. Save as `serviceAccountKey.json` in `management-api/` and set `GOOGLE_APPLICATION_CREDENTIALS` in `.env`. (Or on GCE/Cloud Run use default credentials and set `FIREBASE_PROJECT_ID`.)
   - **Login (required for POST /auth/login):** In Firebase Console → Project settings → General → Web API Key. Set `FIREBASE_WEB_API_KEY` in `.env` so the server can verify email+password.

4. **Environment**
   ```bash
   cp .env.example .env
   # Edit .env:
   # GOOGLE_APPLICATION_CREDENTIALS=./serviceAccountKey.json
   # FIREBASE_WEB_API_KEY=your-web-api-key   # required for /auth/login
   # PORT=4000
   # CORS_ORIGINS=  (optional; leave empty for *)
   ```

## Run

```bash
npm start
```

Server listens on `PORT` (default 4000). For local dev you can use the same or `npm run dev`.

## Deploy on your server

1. Copy `management-api/` to the server.
2. Set `GOOGLE_APPLICATION_CREDENTIALS` (path to service account JSON) or `FIREBASE_PROJECT_ID`.
3. Run with Node 18+ and keep the process running (e.g. systemd, pm2):

   ```bash
   node server.js
   ```

   Or with pm2:
   ```bash
   pm2 start server.js --name management-api
   ```

4. Put a reverse proxy (Nginx/Apache) in front for HTTPS and map your domain to this port.

## Mobile app configuration

The app uses **only** this API (no Firebase SDK). In **management-mobile-app** set the base URL in `src/config/app.ts`:

```ts
export const MANAGEMENT_API_BASE = 'https://your-api.example.com';  // no trailing slash
```

The app then calls:

- **Login:** `POST MANAGEMENT_API_BASE/auth/login` with `{ email, password }`
- **KPIs:** `GET MANAGEMENT_API_BASE/api/kpis` with header `x-aid`
- **Reports catalog:** `GET MANAGEMENT_API_BASE/api/reports/catalog` with header `x-aid`
- **Report data:** `POST MANAGEMENT_API_BASE/api/reports/data` with header `x-aid` and body `{ report, startDate, endDate?, vehicleId? }`

## Logic reference (server-side Firestore)

This API performs the Firestore reads that the app no longer does:

- **Auth:** `POST /auth/login` verifies password via [Firebase Auth REST API](https://firebase.google.com/docs/reference/rest/auth), then looks up `users` (by email) → AID → `accounts/{aid}`. Returns account doc as `user` + `AID`.
- **KPIs:** `GET /api/kpis` reads `accounts/{aid}/vehicleMaster`, `vehicleIssueEntry`, `fuelEntryMaster`, `maintenanceServiceEntry`, `documentSchedule`, and **`tripSchedule`** (for distance in the last 30 days). Aggregates include: fleet size, open issues (by `faultStatus`), MTD fuel & maintenance cost, **MTD total operating cost** (fuel + maintenance), **MTD cost per vehicle**, fuel/maintenance entry counts (30d), **issues opened in last 30d** (by `dateReported`), **issues per fleet vehicle** (30d sample), **vehicle status breakdown** (`vehicleStatus`: on trip, in maintenance, idle), **availability / utilization proxy %**, **`tripKm30d`**, **`totalCost30d`** (fuel + maint, 30d), **`costPerKm30d`**, **`faultsPer1000Km30d`**, **`kmPerFault30d` / `mtbfKmProxy`** (km per fault), **`mttrDaysAvg`** (from `dateReported` → `resolvedDate`/`closedAt`), **repeat repair suspect** (`repeatPairs30d`, `repeatRepairSuspectPct`), **`pmOnTimePct`** (maintenance rows with `scheduleDueDate` + `serviceDate`), document expiry horizon, renewal totals, and insight strings. Rows without trip distance or due dates yield `null` for the dependent ratios.
- **Reports:** `GET /api/reports/catalog` reads `systemReport` and `accounts/{aid}/customReport`. `POST /api/reports/data` queries the report’s collection under `accounts/{aid}` with the appropriate date field (`createdAt`, `nextRenewal`, or `startDate`).

## Making advanced ratios work reliably

The KPIs are live, but some ratios show `null`/`—` until required source fields are consistently populated.

- **`costPerKm30d` (true cost/km):**
  - Needs non-zero `tripKm30d` from `tripSchedule` rows (`routeDetails.distance` or `distance`) in the same 30d window.
  - Fuel and maintenance costs must be saved on `fuelEntryMaster` and `maintenanceServiceEntry` with valid `createdAt`.
- **`faultsPer1000Km30d`:**
  - Needs both 30d issue count (from `vehicleIssueEntry.dateReported`) and non-zero trip km.
  - If trips are not logged or distance is missing, metric remains `null`.
- **`kmPerFault30d` / `mtbfKmProxy`:**
  - Needs issues opened in the period and trip distance in the same period.
  - This is a proxy (km per fault), not a classical MTBF stopwatch metric.
- **`mttrDaysAvg`:**
  - Each resolved issue should have `dateReported` and either `resolvedDate` or `closedAt`.
  - Status should move to `Resolved` or `Closed` so records are included.
- **`repeatRepairSuspectPct`:**
  - Works with issue history by vehicle (`selectedVehicle`) and close/open timestamps.
  - Current logic is heuristic (next fault within 14 days of previous resolution), not root-cause exact matching.
- **`pmOnTimePct`:**
  - Needs `scheduleDueDate` and `serviceDate` on maintenance rows.
  - `scheduleDueDate` is automatically captured when a service entry is created from PM schedule/calendar flow.

### Recommended data hygiene checklist

- Log every completed trip with a valid distance value.
- Ensure issue closure path always writes `closedAt` (or `resolvedDate`).
- Create PM service jobs from schedule cards (to carry `scheduleDueDate`).
- Avoid manual edits that remove `dateReported`, `serviceDate`, `createdAt`, or vehicle links (`selectedVehicle`/`vehicleId`).
