import { Component, OnInit } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { take } from 'rxjs/operators';
import { Timestamp } from '@angular/fire/firestore';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ReportIssueEntryService } from '../../report-issue-entry/report-issue-entry.service';
import { DocumentDashboardService } from '../document-dashboard/document-dashboard.service';

/**
 * Cross-cutting management KPIs (fleet, faults, compliance proxies).
 * Ratios that need distance (cost/km, faults/1000 km) stay N/A until odometer/trip data is wired.
 */
@Component({
  selector: 'app-management-dashboard',
  templateUrl: './management-dashboard.component.html',
  styleUrls: ['./management-dashboard.component.scss'],
})
export class ManagementDashboardComponent implements OnInit {
  loading = true;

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

  costPerKm: string | null = null;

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
      ]);
      this.costPerKm = null;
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
}
