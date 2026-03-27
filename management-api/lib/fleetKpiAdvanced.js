/**
 * Advanced fleet KPI helpers (MTTR, distance-based ratios, repeat repair proxy, PM on-time).
 * Mirrors src/app/shared/utils/fleet-kpi-calculations.ts — keep formulas in sync.
 */

function toDate(val) {
  if (val == null) return null;
  if (typeof val.toDate === 'function') return val.toDate();
  if (val instanceof Date) return val;
  try {
    return new Date(val);
  } catch {
    return null;
  }
}

/**
 * Mean time to repair (days) from resolved/closed issues with dateReported + resolvedDate/closedAt.
 */
function computeMttrDays(issueDocs) {
  const days = [];
  for (const doc of issueDocs) {
    const d = doc.data ? doc.data() : doc;
    const st = String(d.faultStatus || d.status || '').toLowerCase();
    if (!['resolved', 'closed'].includes(st)) continue;
    const rep = toDate(d.dateReported);
    const res = toDate(d.resolvedDate || d.closedAt);
    if (rep && res && res >= rep) {
      days.push((res.getTime() - rep.getTime()) / 86400000);
    }
  }
  if (!days.length) return null;
  const avg = days.reduce((a, b) => a + b, 0) / days.length;
  return Math.round(avg * 100) / 100;
}

/**
 * Sum trip distance (km) from tripSchedule docs in window (uses routeDetails.distance or distance).
 */
function sumTripKmInWindow(tripDocs, sinceMs) {
  let km = 0;
  for (const doc of tripDocs) {
    const d = doc.data ? doc.data() : doc;
    const rd = d.routeDetails || {};
    const dist = Number(rd.distance ?? d.distance ?? 0) || 0;
    if (dist <= 0) continue;
    const end = toDate(d.endDate || d.tripCompletedAt || d.completedAt || d.updatedAt);
    const start = toDate(d.startDate || d.createdAt);
    const ref = end || start;
    if (ref && ref.getTime() >= sinceMs) km += dist;
  }
  return Math.round(km * 100) / 100;
}

/**
 * Faults per 1000 km (30d issues vs trip km in window).
 */
function computeFaultsPer1000Km(faultsInWindow, tripKm) {
  if (!tripKm || tripKm <= 0) return null;
  return Math.round((faultsInWindow / tripKm) * 1000 * 1000) / 1000;
}

/**
 * Total cost / km (fuel + maintenance spend in window / trip km).
 */
function computeCostPerKm(totalCost, tripKm) {
  if (!tripKm || tripKm <= 0 || totalCost == null) return null;
  return Math.round((totalCost / tripKm) * 100000) / 100000;
}

/**
 * km per fault (MTBF-style proxy): tripKm / faultsOpened.
 */
function computeKmPerFault(tripKm, faultsOpened) {
  if (!faultsOpened || faultsOpened <= 0 || !tripKm || tripKm <= 0) return null;
  return Math.round((tripKm / faultsOpened) * 100) / 100;
}

/**
 * Repeat repair proxy: consecutive issues on same vehicle with second report within
 * `repeatWindowDays` of previous resolution.
 */
function computeRepeatRepairSuspect(issueDocs, repeatWindowDays = 14) {
  const byVehicle = {};
  for (const doc of issueDocs) {
    const d = doc.data ? doc.data() : doc;
    const vid = d.selectedVehicle;
    if (!vid) continue;
    if (!byVehicle[vid]) byVehicle[vid] = [];
    byVehicle[vid].push({ id: doc.id, ...d });
  }
  let repeatPairs = 0;
  const winMs = repeatWindowDays * 86400000;
  for (const vid of Object.keys(byVehicle)) {
    const arr = byVehicle[vid].sort(
      (a, b) => (toDate(a.dateReported) || 0) - (toDate(b.dateReported) || 0)
    );
    for (let i = 1; i < arr.length; i++) {
      const prev = arr[i - 1];
      const cur = arr[i];
      const prevRes = toDate(prev.resolvedDate || prev.closedAt);
      const curRep = toDate(cur.dateReported);
      if (prevRes && curRep && curRep >= prevRes) {
        if (curRep.getTime() - prevRes.getTime() <= winMs) {
          repeatPairs += 1;
        }
      }
    }
  }
  const n = issueDocs.length || 1;
  return {
    repeatPairs,
    repeatRepairSuspectPct: Math.round((repeatPairs / n) * 10000) / 100,
  };
}

/**
 * PM on-time %: maintenance entries with scheduleDueDate where serviceDate <= scheduleDueDate + graceDays.
 */
function computePmOnTimePct(maintDocs, graceDays = 3) {
  let eligible = 0;
  let onTime = 0;
  const graceMs = graceDays * 86400000;
  for (const doc of maintDocs) {
    const d = doc.data ? doc.data() : doc;
    const due = toDate(d.scheduleDueDate);
    const svc = toDate(d.serviceDate || d.refDate || d.createdAt);
    if (!due || !svc) continue;
    eligible += 1;
    if (svc.getTime() <= due.getTime() + graceMs) onTime += 1;
  }
  if (!eligible) return null;
  return Math.round((onTime / eligible) * 1000) / 10;
}

module.exports = {
  toDate,
  computeMttrDays,
  sumTripKmInWindow,
  computeFaultsPer1000Km,
  computeCostPerKm,
  computeKmPerFault,
  computeRepeatRepairSuspect,
  computePmOnTimePct,
};
