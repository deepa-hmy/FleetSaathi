import { Component, OnInit } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { take } from 'rxjs/operators';
import { Timestamp } from '@angular/fire/firestore';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ReportIssueEntryService } from '../../report-issue-entry/report-issue-entry.service';
import { DocumentDashboardService } from '../document-dashboard/document-dashboard.service';
import {
  computeCostPerKm,
  computeFaultsPer1000Km,
  computeKmPerFault,
  computeMttrDays,
  computePmOnTimePct,
  computeRepeatRepairSuspect,
  sumTripKmSince,
} from 'src/app/shared/utils/fleet-kpi-calculations';

/**
 * Cross-cutting management KPIs (fleet, faults, compliance proxies).
 * Distance-based ratios use tripSchedule km (30d) and owned-vehicle scope where a vehicle id exists.
 */
@Component({
  selector: 'app-management-dashboard',
  templateUrl: './management-dashboard.component.html',
  styleUrls: ['./management-dashboard.component.scss'],
})
export class ManagementDashboardComponent implements OnInit {
  loading = true;

  private ownedVehicleIds = new Set<string>();

  fleetSize = 0;
  availabilityDispatchPct = 0;
  utilizationPct = 0;
  idlePct = 0;
  onTripPct = 0;
  inMaintenancePct = 0;
  avgFleetAgeYears = 0;
  avgOdometerKm = 0;

  openFaultsCount = 0;
  docsRenewalDue30d = 0;
  documentComplianceProxyPct: number | null = null;

  mtdFuelCost = 0;
  mtdMaintenanceCost = 0;
  mtdTotalOpex = 0;
  mtdCostPerVehicle = 0;

  tripKm30d: number | null = null;
  totalCost30d: number | null = null;
  costPerKm30d: number | null = null;
  faultsPer1000Km30d: number | null = null;
  mtbfKmProxy: number | null = null;
  mttrDaysAvg: number | null = null;
  repeatRepairSuspectPct: number | null = null;
  repeatPairs30d: number | null = null;
  pmOnTimePct: number | null = null;
  issuesOpened30d = 0;

  costPerKmTrendPct: number | null = null;
  faultsPer1000KmTrendPct: number | null = null;
  mttrTrendPct: number | null = null;
  pmOnTimeTrendPct: number | null = null;

  tripDistanceCoveragePct = 0;
  issueClosureCoveragePct = 0;
  pmDueCoveragePct = 0;

  pmBucketOnTime = 0;
  pmBucketLate1To3 = 0;
  pmBucketLateMore3 = 0;
  pmBucketNoDue = 0;

  repeatRepairPairsDetail: Array<{
    vehicleId: string;
    prevIssueId: string;
    curIssueId: string;
    prevResolvedAt: Date;
    curReportedAt: Date;
    gapDays: number;
  }> = [];

  constructor(
    private backendService: BackendService,
    private reportIssueEntryService: ReportIssueEntryService,
    private documentDashboardService: DocumentDashboardService
  ) {}

  async ngOnInit(): Promise<void> {
    try {
      await this.loadFleet();
      await Promise.all([
        this.loadFaults(),
        this.loadDocuments(),
        this.loadMtdCosts(),
        this.loadAdvancedKpis(),
      ]);
    } finally {
      this.loading = false;
    }
  }

  private async loadFleet(): Promise<void> {
    const data = await firstValueFrom(
      this.backendService.getAllVehicleMasterOfLoggedInUser('Active').pipe(take(1))
    );
    const owned = (data || []).filter((row: unknown) => {
      const v = row as Record<string, unknown>;
      const ot = v['ownershipType'];
      return ot && String(ot).toLowerCase().trim() === 'owned';
    });
    this.fleetSize = owned.length;
    this.ownedVehicleIds.clear();
    for (const raw of owned) {
      const id = String((raw as Record<string, unknown>)['id'] ?? '');
      if (id) this.ownedVehicleIds.add(id);
    }
    if (!this.fleetSize) return;

    let onTrip = 0;
    let inMaint = 0;
    let idle = 0;
    let ageSum = 0;
    let odoSum = 0;
    const y = new Date().getFullYear();
    for (const raw of owned) {
      const v = raw as Record<string, unknown>;
      const st = String(v['vehicleStatus'] ?? '')
        .toLowerCase()
        .trim();
      if (st === 'ontrip') onTrip++;
      else if (st === 'in-service') inMaint++;
      else idle++;
      ageSum += y - Number(v['yearOfManufacture'] || y);
      odoSum += Number(v['odometerReading'] || 0);
    }
    const n = this.fleetSize;
    this.onTripPct = Math.round((onTrip / n) * 1000) / 10;
    this.inMaintenancePct = Math.round((inMaint / n) * 1000) / 10;
    this.idlePct = Math.round((idle / n) * 1000) / 10;
    this.utilizationPct = this.onTripPct;
    this.availabilityDispatchPct =
      Math.round(((n - inMaint) / n) * 1000) / 10;
    this.avgFleetAgeYears = Math.round((ageSum / n) * 10) / 10;
    this.avgOdometerKm = Math.round((odoSum / n) * 10) / 10;
  }

  private async loadFaults(): Promise<void> {
    try {
      const issues = await firstValueFrom(
        this.reportIssueEntryService.getAllReportIssueEntry()
      );
      const list = Array.isArray(issues) ? issues : [];
      this.openFaultsCount = list.filter((x: any) => {
        const s = String(x?.faultStatus ?? '').toLowerCase().trim();
        return !['resolved', 'closed'].includes(s);
      }).length;
    } catch {
      this.openFaultsCount = 0;
    }
  }

  private async loadDocuments(): Promise<void> {
    try {
      const schedules = await firstValueFrom(
        this.documentDashboardService.getAllDocumentDashboard()
      );
      const list = Array.isArray(schedules) ? schedules : [];
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const in30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      let due = 0;
      let compliant = 0;
      for (const raw of list) {
        const r = raw as Record<string, unknown>;
        let next: Date | null = null;
        const nr = r['nextRenewal'];
        if (nr instanceof Timestamp) {
          next = nr.toDate();
        } else if (nr) {
          const d = nr as string | Date;
          next = d instanceof Date ? d : new Date(String(d));
        }
        if (next && next >= now && next <= in30) due++;
        if (next && next >= now) compliant++;
      }
      this.docsRenewalDue30d = due;
      this.documentComplianceProxyPct =
        list.length > 0
          ? Math.round((compliant / list.length) * 1000) / 10
          : null;
    } catch {
      this.docsRenewalDue30d = 0;
      this.documentComplianceProxyPct = null;
    }
  }

  private async loadMtdCosts(): Promise<void> {
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    try {
      const fuelRows = await firstValueFrom(
        this.backendService.getCollection('fuelEntryMaster')
      );
      const maintRows = await firstValueFrom(
        this.backendService.getCollection('maintenanceServiceEntry')
      );
      let fuel = 0;
      let maint = 0;
      for (const r of fuelRows || []) {
        const d = r as any;
        const created = d.createdAt?.toDate?.() ?? d.createdAt;
        if (created && new Date(created) >= monthStart) {
          fuel +=
            Number(d.totalAmount ?? d.amount ?? d.totalCost ?? d.cost ?? 0) ||
            0;
        }
      }
      for (const r of maintRows || []) {
        const d = r as any;
        const created = d.createdAt?.toDate?.() ?? d.createdAt;
        if (created && new Date(created) >= monthStart) {
          maint +=
            Number(d.totalCost ?? d.cost ?? d.amount ?? 0) || 0;
        }
      }
      this.mtdFuelCost = Math.round(fuel * 100) / 100;
      this.mtdMaintenanceCost = Math.round(maint * 100) / 100;
      this.mtdTotalOpex = Math.round((fuel + maint) * 100) / 100;
      this.mtdCostPerVehicle =
        this.fleetSize > 0
          ? Math.round((this.mtdTotalOpex / this.fleetSize) * 100) / 100
          : 0;
    } catch {
      this.mtdFuelCost = 0;
      this.mtdMaintenanceCost = 0;
      this.mtdTotalOpex = 0;
      this.mtdCostPerVehicle = 0;
    }
  }

  private ownedFilter(vid: string | undefined): boolean {
    if (!this.ownedVehicleIds.size) return true;
    return !!vid && this.ownedVehicleIds.has(vid);
  }

  private async loadAdvancedKpis(): Promise<void> {
    const since = new Date();
    since.setDate(since.getDate() - 30);
    since.setHours(0, 0, 0, 0);
    const sinceMs = since.getTime();

    if (this.fleetSize === 0) {
      this.tripKm30d = null;
      this.totalCost30d = null;
      this.costPerKm30d = null;
      this.faultsPer1000Km30d = null;
      this.mtbfKmProxy = null;
      this.mttrDaysAvg = null;
      this.repeatRepairSuspectPct = null;
      this.repeatPairs30d = null;
      this.pmOnTimePct = null;
      return;
    }

    try {
      const [trips, issues, maintRows, fuelRows] = await Promise.all([
        firstValueFrom(this.backendService.getCollection('tripSchedule')),
        firstValueFrom(this.reportIssueEntryService.getAllReportIssueEntry()),
        firstValueFrom(this.backendService.getCollection('maintenanceServiceEntry')),
        firstValueFrom(this.backendService.getCollection('fuelEntryMaster')),
      ]);

      const tripRows = (trips || []).filter((t: Record<string, unknown>) =>
        this.ownedFilter(String(t['vehicleId'] ?? ''))
      );
      const issueRows = (issues || []).filter((t: Record<string, unknown>) =>
        this.ownedFilter(String(t['selectedVehicle'] ?? ''))
      );
      const maintFiltered = (maintRows || []).filter((t: Record<string, unknown>) =>
        this.ownedFilter(String(t['selectedVehicle'] ?? ''))
      );

      let fuelSpend = 0;
      let fuelSpendPrev = 0;
      let fuelRowsWithVehicle = 0;
      for (const r of fuelRows || []) {
        const d = r as Record<string, unknown> & {
          createdAt?: Timestamp | { toDate?: () => Date };
        };
        const vid = String(
          d['vehicleValue'] ?? d['selectedVehicle'] ?? d['vehicleId'] ?? ''
        );
        if (vid) fuelRowsWithVehicle += 1;
        if (!this.ownedFilter(vid)) continue;
        const created = d.createdAt?.toDate?.() ?? d.createdAt;
        const createdDate = created ? new Date(created as string | Date) : null;
        const prevSince = new Date(sinceMs - 30 * 86400000);
        if (createdDate && createdDate >= since) {
          fuelSpend +=
            Number(
              d['totalAmount'] ?? d['amount'] ?? d['totalCost'] ?? d['cost'] ?? 0
            ) || 0;
        } else if (createdDate && createdDate >= prevSince && createdDate < since) {
          fuelSpendPrev +=
            Number(
              d['totalAmount'] ?? d['amount'] ?? d['totalCost'] ?? d['cost'] ?? 0
            ) || 0;
        }
      }

      let maintSpend = 0;
      let maintSpendPrev = 0;
      let maintRowsWithDue = 0;
      for (const r of maintFiltered) {
        const d = r as Record<string, unknown> & {
          createdAt?: Timestamp | { toDate?: () => Date };
        };
        const created = d.createdAt?.toDate?.() ?? d.createdAt;
        if (d['scheduleDueDate']) maintRowsWithDue += 1;
        const createdDate = created ? new Date(created as string | Date) : null;
        const prevSince = new Date(sinceMs - 30 * 86400000);
        if (createdDate && createdDate >= since) {
          maintSpend +=
            Number(d['totalCost'] ?? d['cost'] ?? d['amount'] ?? 0) || 0;
        } else if (createdDate && createdDate >= prevSince && createdDate < since) {
          maintSpendPrev +=
            Number(d['totalCost'] ?? d['cost'] ?? d['amount'] ?? 0) || 0;
        }
      }

      let issuesOpenedLast30d = 0;
      let issuesOpenedPrev30d = 0;
      let issuesWithClosure = 0;
      const prevSince = new Date(sinceMs - 30 * 86400000);
      for (const r of issueRows) {
        const d = r as Record<string, unknown>;
        if (d['closedAt'] || d['resolvedDate']) issuesWithClosure += 1;
        const dr = d['dateReported'];
        let dt: Date | null = null;
        if (dr instanceof Timestamp) dt = dr.toDate();
        else if (dr) dt = new Date(dr as string | number | Date);
        if (dt && dt >= since) issuesOpenedLast30d++;
        else if (dt && dt >= prevSince && dt < since) issuesOpenedPrev30d++;
      }
      this.issuesOpened30d = issuesOpenedLast30d;

      const tripKm = sumTripKmSince(
        tripRows as Record<string, unknown>[],
        sinceMs
      );
      const tripKmPrev = sumTripKmSince(
        tripRows as Record<string, unknown>[],
        prevSince.getTime()
      ) - tripKm;
      const totalCost = Math.round((fuelSpend + maintSpend) * 100) / 100;
      const totalCostPrev = Math.round((fuelSpendPrev + maintSpendPrev) * 100) / 100;
      const costPerKmPrev = computeCostPerKm(totalCostPrev, tripKmPrev);
      const faultsPer1000Prev = computeFaultsPer1000Km(issuesOpenedPrev30d, tripKmPrev);
      const mttrPrev = computeMttrDays(
        (issueRows as Record<string, unknown>[]).filter((d) => {
          const dr = d['dateReported'];
          const dt =
            dr instanceof Timestamp
              ? dr.toDate()
              : dr
                ? new Date(dr as string | number | Date)
                : null;
          return !!dt && dt >= prevSince && dt < since;
        })
      );
      const pmOnTimePrev = computePmOnTimePct(
        (maintFiltered as Record<string, unknown>[]).filter((d) => {
          const created = d['createdAt'] as
            | Timestamp
            | Date
            | { toDate?: () => Date }
            | undefined;
          const cdt =
            created instanceof Timestamp
              ? created.toDate()
              : created && typeof (created as { toDate?: () => Date }).toDate === 'function'
                ? (created as { toDate: () => Date }).toDate()
                : created
                  ? new Date(created as Date)
                  : null;
          return !!cdt && cdt >= prevSince && cdt < since;
        })
      );

      this.tripKm30d = tripKm;
      this.totalCost30d = totalCost;
      this.costPerKm30d = computeCostPerKm(totalCost, tripKm);
      this.faultsPer1000Km30d = computeFaultsPer1000Km(
        issuesOpenedLast30d,
        tripKm
      );
      this.mtbfKmProxy = computeKmPerFault(tripKm, issuesOpenedLast30d);
      this.mttrDaysAvg = computeMttrDays(issueRows as Record<string, unknown>[]);
      const rep = computeRepeatRepairSuspect(issueRows as Record<string, unknown>[]);
      this.repeatPairs30d = rep.repeatPairs;
      this.repeatRepairSuspectPct = rep.repeatRepairSuspectPct;
      this.pmOnTimePct = computePmOnTimePct(
        maintFiltered as Record<string, unknown>[]
      );
      this.costPerKmTrendPct = this.computeTrendPct(this.costPerKm30d, costPerKmPrev);
      this.faultsPer1000KmTrendPct = this.computeTrendPct(
        this.faultsPer1000Km30d,
        faultsPer1000Prev
      );
      this.mttrTrendPct = this.computeTrendPct(this.mttrDaysAvg, mttrPrev);
      this.pmOnTimeTrendPct = this.computeTrendPct(this.pmOnTimePct, pmOnTimePrev);

      this.tripDistanceCoveragePct =
        tripRows.length > 0
          ? Math.round(
              (tripRows.filter((t: any) => Number(t?.routeDetails?.distance ?? t?.distance ?? 0) > 0)
                .length /
                tripRows.length) *
                1000
            ) / 10
          : 0;
      this.issueClosureCoveragePct =
        issueRows.length > 0 ? Math.round((issuesWithClosure / issueRows.length) * 1000) / 10 : 0;
      this.pmDueCoveragePct =
        maintFiltered.length > 0 ? Math.round((maintRowsWithDue / maintFiltered.length) * 1000) / 10 : 0;

      this.computePmBuckets(maintFiltered as Record<string, unknown>[]);
      this.repeatRepairPairsDetail = this.computeRepeatPairs(
        issueRows as Record<string, unknown>[]
      );
    } catch {
      this.tripKm30d = null;
      this.totalCost30d = null;
      this.costPerKm30d = null;
      this.faultsPer1000Km30d = null;
      this.mtbfKmProxy = null;
      this.mttrDaysAvg = null;
      this.repeatRepairSuspectPct = null;
      this.repeatPairs30d = null;
      this.pmOnTimePct = null;
      this.issuesOpened30d = 0;
      this.costPerKmTrendPct = null;
      this.faultsPer1000KmTrendPct = null;
      this.mttrTrendPct = null;
      this.pmOnTimeTrendPct = null;
      this.tripDistanceCoveragePct = 0;
      this.issueClosureCoveragePct = 0;
      this.pmDueCoveragePct = 0;
      this.pmBucketOnTime = 0;
      this.pmBucketLate1To3 = 0;
      this.pmBucketLateMore3 = 0;
      this.pmBucketNoDue = 0;
      this.repeatRepairPairsDetail = [];
    }
  }

  confidenceLabel(v: number | null): 'Live' | 'Partial data' | 'Insufficient data' {
    if (v == null) return 'Insufficient data';
    if (v >= 80) return 'Live';
    return 'Partial data';
  }

  trendLabel(v: number | null): string {
    if (v == null) return 'n/a';
    const sign = v > 0 ? '+' : '';
    return `${sign}${v.toFixed(1)}% vs prev 30d`;
  }

  private computeTrendPct(current: number | null, previous: number | null): number | null {
    if (current == null || previous == null || previous === 0) return null;
    return Math.round((((current - previous) / Math.abs(previous)) * 100) * 10) / 10;
  }

  private asDate(v: unknown): Date | null {
    if (v == null) return null;
    if (v instanceof Timestamp) return v.toDate();
    if (v instanceof Date) return v;
    if (typeof (v as { toDate?: () => Date }).toDate === 'function') {
      return (v as { toDate: () => Date }).toDate();
    }
    const dt = new Date(v as string | number | Date);
    return isNaN(dt.getTime()) ? null : dt;
  }

  private computePmBuckets(maintRows: Record<string, unknown>[]): void {
    let onTime = 0;
    let late1to3 = 0;
    let lateMore3 = 0;
    let noDue = 0;
    for (const d of maintRows) {
      const due = this.asDate(d['scheduleDueDate']);
      const svc = this.asDate(d['serviceDate'] ?? d['refDate'] ?? d['createdAt']);
      if (!svc || !due) {
        noDue += 1;
        continue;
      }
      const diffDays = Math.floor((svc.getTime() - due.getTime()) / 86400000);
      if (diffDays <= 0) onTime += 1;
      else if (diffDays <= 3) late1to3 += 1;
      else lateMore3 += 1;
    }
    this.pmBucketOnTime = onTime;
    this.pmBucketLate1To3 = late1to3;
    this.pmBucketLateMore3 = lateMore3;
    this.pmBucketNoDue = noDue;
  }

  private computeRepeatPairs(issues: Record<string, unknown>[]): Array<{
    vehicleId: string;
    prevIssueId: string;
    curIssueId: string;
    prevResolvedAt: Date;
    curReportedAt: Date;
    gapDays: number;
  }> {
    const byVehicle: Record<string, Record<string, unknown>[]> = {};
    for (const row of issues) {
      const vid = String(row['selectedVehicle'] ?? '');
      if (!vid) continue;
      if (!byVehicle[vid]) byVehicle[vid] = [];
      byVehicle[vid].push(row);
    }
    const pairs: Array<{
      vehicleId: string;
      prevIssueId: string;
      curIssueId: string;
      prevResolvedAt: Date;
      curReportedAt: Date;
      gapDays: number;
    }> = [];
    for (const vehicleId of Object.keys(byVehicle)) {
      const arr = byVehicle[vehicleId].sort((a, b) => {
        const da = this.asDate(a['dateReported'])?.getTime() ?? 0;
        const db = this.asDate(b['dateReported'])?.getTime() ?? 0;
        return da - db;
      });
      for (let i = 1; i < arr.length; i++) {
        const prevResolvedAt = this.asDate(arr[i - 1]['closedAt'] ?? arr[i - 1]['resolvedDate']);
        const curReportedAt = this.asDate(arr[i]['dateReported']);
        if (!prevResolvedAt || !curReportedAt || curReportedAt < prevResolvedAt) continue;
        const gapDays = Math.round(
          ((curReportedAt.getTime() - prevResolvedAt.getTime()) / 86400000) * 10
        ) / 10;
        if (gapDays <= 14) {
          pairs.push({
            vehicleId,
            prevIssueId: String(arr[i - 1]['id'] ?? '—'),
            curIssueId: String(arr[i]['id'] ?? '—'),
            prevResolvedAt,
            curReportedAt,
            gapDays,
          });
        }
      }
    }
    return pairs.sort((a, b) => a.gapDays - b.gapDays).slice(0, 8);
  }
}
