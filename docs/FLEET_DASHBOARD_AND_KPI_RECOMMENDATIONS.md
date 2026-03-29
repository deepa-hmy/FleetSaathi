# FleetSaathi — Dashboard UX & Fleet KPI Recommendations

This document captures product and analytics guidance for FleetSaathi: **dashboard visualization choices**, **ratios and formulas** that help businesses measure fleet health, and **what to implement next** as data quality allows.

---

## 1. Executive summary

FleetSaathi already covers operational areas that matter: **faults** (severity, status, categories, cost, resolution time), **scheduled vs unscheduled** maintenance, **fuel**, **trips**, **vehicles** (counts, category, fuel type, location), **documents/renewals**, **tyres**, and related flows. The **management API** exposes mobile-oriented KPIs (fleet size, open issues, MTD costs, document horizons, insights).

**Dashboard improvements** should favor **clear comparisons** (bars, donuts with labels) over **raw pie charts** for small category counts, add **on-chart labels** and **legends** where useful, and avoid **duplicating** the same numbers in a chart and a list.

**Ratios** should normalize by **distance**, **vehicle**, or **time** so leadership can compare periods and vehicle classes fairly.

---

## 2. UI/UX — chart and layout guidance

### 2.1 When to avoid pie charts

- **Two or three categories** (e.g. schedule vs unschedule, or low/medium/high severity): prefer **horizontal bar charts** or a **donut with a center metric** so users compare segment length quickly.
- **Many categories** (e.g. vehicle category, fuel by category): prefer **horizontal bar, top N + “Other”**, or a **sorted table**; avoid many thin pie slices.

### 2.2 Accessibility and clarity

- Enable **data labels** or provide a **sorted legend** with values.
- Use **one primary question per card** (e.g. “What share of maintenance is unplanned?”).
- Keep **consistent spelling** and terminology in titles.

### 2.3 Executive strip

- Reserve the top row for **4–6 KPI tiles**: fleet size, open issues, MTD total operating cost per vehicle, documents due soon, optional **availability** or **utilization** proxy.
- Prefer **trend or comparison** (vs last month) when data exists.

---

## 3. Metrics — formulas, examples, advantages

### 3.1 Cost and intensity

| KPI | Formula | Example | Advantage |
|-----|---------|---------|-----------|
| **TCO proxy (period)** | (fuel + maintenance + tyres + renewals) ÷ 1 | ₹4.2L/month for 120 vehicles → **₹3,500/vehicle/month** | Single budget view |
| **Cost per km** | Total relevant cost ÷ **total km** in period | ₹80,000 ÷ 400,000 km = **₹0.20/km** | Fair across routes and ages |
| **Fuel efficiency** | Fuel volume ÷ distance (or km/L) | 12.5 L/100 km | Theft, maintenance, routing signals |
| **MTD cost per vehicle** | (MTD fuel + MTD maintenance) ÷ fleet size | | Quick executive proxy before full cost/km |

### 3.2 Reliability and maintenance

| KPI | Formula | Example | Advantage |
|-----|---------|---------|-----------|
| **MTBF** | Operating time or km between **unplanned** failures | 9,000 km | Reliability trend |
| **MTTR** | Total downtime ÷ # repairs | 1.2 days | Workshop and parts performance |
| **Planned maintenance %** | Scheduled work orders ÷ all work orders × 100% | 75% | Leading indicator of stability |
| **Avg resolution time** | Mean days from report to closure | | Service quality (fault module) |

### 3.3 Availability and utilization

| KPI | Formula | Example | Advantage |
|-----|---------|---------|-----------|
| **Availability proxy** | (Fleet − in maintenance) ÷ fleet × 100% | 94% | Capacity / SLA (define “maintenance” state) |
| **Utilization** | Vehicles on trip ÷ fleet × 100% | 35% | Capacity use |

### 3.4 Compliance

| KPI | Formula | Advantage |
|-----|---------|-----------|
| **Documents expiring (30d)** | Count of renewals due | Cash and compliance planning |
| **Compliance rate** | Valid ÷ required document slots | Regulatory risk |

---

## 4. Implementation status (in this repo)

- **Charts (`app-severity`):** Fault and service types use **horizontal bar charts** (counts on-chart). Multi-category dashboards (vehicle category, fuel, trip, documents, consumption, fuel type) use **horizontal bars** with **top 10 + Other**. Fuel-by-category uses **amounts** on bars. Document renewal efficiency uses a **donut** with center label. Legacy **pie** remains available only where no bar/donut branch applies.
- **Web dashboards:** **Fault dashboard** tiles: high-severity **%**, closed/resolved **%**, average **resolution days**. **Service dashboard** tiles: planned (scheduled) **%**, unplanned **%**, schedule vs unschedule **counts**.
- **API (`GET /api/kpis`):** **MTD total operating cost**, **MTD cost per vehicle**, **issues opened (30d)** (from `dateReported` on the issue sample), **issues per fleet vehicle (30d)**, **vehicles on trip / in maintenance / idle**, **availability proxy %**, **utilization proxy %** (see `management-api/routes/kpis.js`). Management mobile PDF report includes the new fields when present.

**Future (data-dependent):** True **cost per km** needs reliable **distance** (odometer deltas, trip distance, or telematics). **PM on-time %** needs due dates vs completion. **Repeat repair rate** needs linked job history.

---

## 5. References (industry practice)

- Fleet maintenance KPI overviews (e.g. CMMS / fleet software guides) commonly cite **cost per mile/km**, **planned vs unplanned** mix, **availability**, and **MTTR/MTBF** where failure data exists.
- Economic benchmarks (e.g. trucking cost studies) help sanity-check **cost per distance**; refresh external figures annually.

---

## 6. Where each ratio / KPI is implemented (web app)

| Ratio / KPI | Where |
|-------------|--------|
| **Availability (dispatch proxy)** — (fleet − in workshop) ÷ fleet | Vehicle dashboard (top strip), Management dashboard |
| **Utilization** — on trip ÷ fleet | Vehicle dashboard (top strip), Management dashboard |
| **Idle / on trip / in maintenance %** | Vehicle dashboard (top strip), Management dashboard |
| **Avg odometer & avg fleet age** | Vehicle dashboard (top strip); Management dashboard |
| **Open faults count** | Management dashboard (from `vehicleIssueEntry` / report issue list) |
| **Docs renewal due in 30d** | Management dashboard (`documentSchedule` via document dashboard service) |
| **Document compliance (proxy)** — schedules with `nextRenewal` ≥ today | Management dashboard |
| **MTD fuel + maintenance cost & MTD cost / vehicle** | Management dashboard (month-to-date from `fuelEntryMaster`, `maintenanceServiceEntry`) |
| **Cost per km** | Shown as **N/A** on Management dashboard (needs distance in period) |
| **High severity share %, closed fault %, avg resolution days** | Fault dashboard (`issue-dashboard`) |
| **Planned / unplanned maintenance %** | Service dashboard (`service-dashboard`) |
| **API-only KPIs** (issues/30d, issues/vehicle, etc.) | `management-api/routes/kpis.js` — consumed by **FleetSaathi Director** mobile app, not the Angular web app |

---

## 7. `pdfShare` (mobile app)

`management-mobile-app/src/services/pdfShare.ts` builds **HTML strings** for printable “health” reports (tables, simple SVG pie, bar visuals) and uses **Expo Print** + **Expo Sharing** to generate a PDF and open the system share sheet (email, WhatsApp, etc.). It is **not** used by the Angular web app. KPI fields come from `GET /api/kpis` when the mobile app uses the management API.

---

## 8. Document history

| Version | Date | Notes |
|---------|------|-------|
| 1.0 | 2026-03 | Initial recommendations + implementation alignment |
| 1.1 | 2026-03 | Management dashboard route + ratio location table + pdfShare note |
