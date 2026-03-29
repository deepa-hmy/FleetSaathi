/** Keep formulas aligned with management-api/lib/fleetKpiAdvanced.js */

export function toDate(val: unknown): Date | null {
  if (val == null) return null;
  const v = val as { toDate?: () => Date };
  if (typeof v.toDate === 'function') return v.toDate();
  if (val instanceof Date) return val;
  try {
    return new Date(val as string);
  } catch {
    return null;
  }
}

export function computeMttrDays(issues: Record<string, unknown>[]): number | null {
  const days: number[] = [];
  for (const d of issues) {
    const st = String(d['faultStatus'] ?? d['status'] ?? '').toLowerCase();
    if (!['resolved', 'closed'].includes(st)) continue;
    const rep = toDate(d['dateReported']);
    const res = toDate(d['resolvedDate'] ?? d['closedAt']);
    if (rep && res && res >= rep) {
      days.push((res.getTime() - rep.getTime()) / 86400000);
    }
  }
  if (!days.length) return null;
  return Math.round((days.reduce((a, b) => a + b, 0) / days.length) * 100) / 100;
}

export function sumTripKmSince(
  trips: Record<string, unknown>[],
  sinceMs: number
): number {
  let km = 0;
  for (const d of trips) {
    const rd = (d['routeDetails'] as Record<string, unknown>) || {};
    const dist = Number(rd['distance'] ?? d['distance'] ?? 0) || 0;
    if (dist <= 0) continue;
    const end = toDate(d['endDate'] ?? d['tripCompletedAt'] ?? d['completedAt'] ?? d['updatedAt']);
    const start = toDate(d['startDate'] ?? d['createdAt']);
    const ref = end || start;
    if (ref && ref.getTime() >= sinceMs) km += dist;
  }
  return Math.round(km * 100) / 100;
}

export function computeFaultsPer1000Km(
  faultsInWindow: number,
  tripKm: number
): number | null {
  if (!tripKm || tripKm <= 0) return null;
  return Math.round((faultsInWindow / tripKm) * 1000 * 1000) / 1000;
}

export function computeCostPerKm(
  totalCost: number,
  tripKm: number
): number | null {
  if (!tripKm || tripKm <= 0) return null;
  return Math.round((totalCost / tripKm) * 100000) / 100000;
}

export function computeKmPerFault(
  tripKm: number,
  faultsOpened: number
): number | null {
  if (!faultsOpened || faultsOpened <= 0 || !tripKm || tripKm <= 0) return null;
  return Math.round((tripKm / faultsOpened) * 100) / 100;
}

export function computeRepeatRepairSuspect(
  issues: Record<string, unknown>[],
  repeatWindowDays = 14
): { repeatPairs: number; repeatRepairSuspectPct: number } {
  const byVehicle: Record<string, Record<string, unknown>[]> = {};
  for (const d of issues) {
    const vid = d['selectedVehicle'] as string;
    if (!vid) continue;
    if (!byVehicle[vid]) byVehicle[vid] = [];
    byVehicle[vid].push(d);
  }
  let repeatPairs = 0;
  const winMs = repeatWindowDays * 86400000;
  for (const vid of Object.keys(byVehicle)) {
    const arr = byVehicle[vid].sort(
      (a, b) =>
        (toDate(a['dateReported'])?.getTime() || 0) -
        (toDate(b['dateReported'])?.getTime() || 0)
    );
    for (let i = 1; i < arr.length; i++) {
      const prev = arr[i - 1];
      const cur = arr[i];
      const prevRes = toDate(prev['resolvedDate'] ?? prev['closedAt']);
      const curRep = toDate(cur['dateReported']);
      if (prevRes && curRep && curRep >= prevRes) {
        if (curRep.getTime() - prevRes.getTime() <= winMs) repeatPairs++;
      }
    }
  }
  const n = issues.length || 1;
  return {
    repeatPairs,
    repeatRepairSuspectPct: Math.round((repeatPairs / n) * 10000) / 100,
  };
}

export function computePmOnTimePct(
  maintRows: Record<string, unknown>[],
  graceDays = 3
): number | null {
  let eligible = 0;
  let onTime = 0;
  const graceMs = graceDays * 86400000;
  for (const d of maintRows) {
    const due = toDate(d['scheduleDueDate']);
    const svc = toDate(d['serviceDate'] ?? d['refDate'] ?? d['createdAt']);
    if (!due || !svc) continue;
    eligible++;
    if (svc.getTime() <= due.getTime() + graceMs) onTime++;
  }
  if (!eligible) return null;
  return Math.round((onTime / eligible) * 1000) / 10;
}
