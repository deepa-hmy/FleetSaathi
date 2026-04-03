/**
 * Generate PDF from HTML and share via system sheet (email, WhatsApp, etc.).
 * Uses same FleetSaathi theme for report styling.
 */
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

const FONT = 'system-ui, -apple-system, sans-serif';
const HERA_BLUE = '#757fef';
const AARE_RIVER = '#0003b6';
const BLACK = '#260944';
const MUTED = '#5b5b98';

function wrapHtml(title: string, body: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: ${FONT}; color: ${BLACK}; padding: 24px; font-size: 14px; line-height: 1.5; }
    h1 { color: ${AARE_RIVER}; font-size: 20px; margin-bottom: 8px; }
    .meta { color: ${MUTED}; font-size: 12px; margin-bottom: 20px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { text-align: left; padding: 8px 12px; border-bottom: 1px solid #eee; }
    th { color: ${MUTED}; font-weight: 600; }
    .brand { color: ${HERA_BLUE}; font-weight: 700; margin-bottom: 16px; }
  .chart-row { display: flex; align-items: flex-end; gap: 8px; margin: 12px 0; }
  .bar-wrap { flex: 1; text-align: center; }
  .bar { background: ${HERA_BLUE}; border-radius: 4px 4px 0 0; min-height: 8px; margin: 0 auto 4px; }
  .bar-label { font-size: 11px; color: ${MUTED}; }
  .section { margin-top: 24px; padding-top: 16px; border-top: 1px solid #eee; }
  .health-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 12px; }
  .health-card { background: #f8f9fa; padding: 12px; border-radius: 8px; border-left: 4px solid ${HERA_BLUE}; }
  .health-card.warn { border-left-color: #ed6c02; }
  </style>
</head>
<body>
  <div class="brand">FleetSaathi Director</div>
  ${body}
</body>
</html>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export type KpiSnapshot = {
  fleetSize: number;
  openIssues: number;
  docsExpiringIn30d: number;
  mtdFuelCost: number;
  mtdMaintenanceCost: number;
  /** MTD fuel + maintenance (when provided by API) */
  mtdTotalOperatingCost?: number;
  /** (mtdFuel + mtdMaint) / fleetSize */
  mtdCostPerVehicle?: number;
  fuelEntriesLast30d: number;
  maintenanceEntriesLast30d: number;
  fuelSpendSample: number;
  costPerVehicleProxy: number;
  issuesOpenedLast30d?: number;
  issuesPerFleetVehicleLast30d?: number;
  vehiclesOnTrip?: number;
  vehiclesInMaintenance?: number;
  vehiclesIdle?: number;
  availabilityProxyPct?: number;
  utilizationProxyPct?: number;
  insights?: string[];
  renewalScheduleCount?: number;
  renewalCostTotal?: number;
};

/** SVG pie chart: two segments (fuelPct, maintPct) as 0–100. */
function pieChartSvg(fuelPct: number, maintPct: number): string {
  const r = 50;
  const c = 2 * Math.PI * r;
  const fuelDash = (fuelPct / 100) * c;
  const maintDash = (maintPct / 100) * c;
  return `
  <svg viewBox="0 0 120 120" style="width: 140px; height: 140px;">
    <circle cx="60" cy="60" r="${r}" fill="none" stroke="${HERA_BLUE}" stroke-width="24" stroke-dasharray="${fuelDash} ${c}" transform="rotate(-90 60 60)"/>
    <circle cx="60" cy="60" r="${r}" fill="none" stroke="${MUTED}" stroke-width="24" stroke-dasharray="${maintDash} ${c}" stroke-dashoffset="-${fuelDash}" transform="rotate(-90 60 60)"/>
    <text x="60" y="58" text-anchor="middle" font-size="12" fill="${BLACK}">MTD</text>
    <text x="60" y="72" text-anchor="middle" font-size="10" fill="${MUTED}">Cost</text>
  </svg>`;
}

/** Single-click full company health report: summary table, pie chart, bar charts, health cards, insights. */
export function buildHealthReportHtml(kpi: KpiSnapshot): string {
  const date = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const totalCost = kpi.mtdFuelCost + kpi.mtdMaintenanceCost;
  const fuelPct = totalCost > 0 ? Math.round((kpi.mtdFuelCost / totalCost) * 100) : 50;
  const maintPct = totalCost > 0 ? Math.round((kpi.mtdMaintenanceCost / totalCost) * 100) : 50;

  const rows = [
    ['Fleet size', String(kpi.fleetSize)],
    ['Open issues', String(kpi.openIssues)],
    ['Docs expiring (30d)', String(kpi.docsExpiringIn30d)],
    ['MTD fuel cost (₹)', kpi.mtdFuelCost.toLocaleString('en-IN')],
    ['MTD maintenance cost (₹)', kpi.mtdMaintenanceCost.toLocaleString('en-IN')],
    ...(kpi.mtdTotalOperatingCost != null
      ? [['MTD total opex (fuel+maint) (₹)', kpi.mtdTotalOperatingCost.toLocaleString('en-IN')]]
      : []),
    ...(kpi.mtdCostPerVehicle != null
      ? [['MTD cost / vehicle (₹)', String(kpi.mtdCostPerVehicle)]]
      : []),
  ['Fuel entries (30d)', String(kpi.fuelEntriesLast30d)],
  ['Maintenance entries (30d)', String(kpi.maintenanceEntriesLast30d)],
  ['Fuel spend sample (₹)', kpi.fuelSpendSample.toLocaleString('en-IN')],
  ['₹ fuel/vehicle (proxy)', String(kpi.costPerVehicleProxy)],
    ...(kpi.issuesOpenedLast30d != null
      ? [['Issues opened (30d)', String(kpi.issuesOpenedLast30d)]]
      : []),
    ...(kpi.issuesPerFleetVehicleLast30d != null
      ? [['Issues / vehicle (30d)', String(kpi.issuesPerFleetVehicleLast30d)]]
      : []),
    ...(kpi.availabilityProxyPct != null
      ? [['Availability proxy %', String(kpi.availabilityProxyPct)]]
      : []),
    ...(kpi.utilizationProxyPct != null
      ? [['Utilization proxy %', String(kpi.utilizationProxyPct)]]
      : []),
  ];
  if (kpi.renewalScheduleCount != null || (kpi.renewalCostTotal ?? 0) > 0) {
    rows.push(['Renewal schedules', String(kpi.renewalScheduleCount ?? 0)]);
    rows.push(['Renewal cost total (₹)', (kpi.renewalCostTotal ?? 0).toLocaleString('en-IN')]);
  }
  const tableRows = rows
    .map(
      ([label, value]) =>
        `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`
    )
    .join('');

  const pieSvg = pieChartSvg(fuelPct, maintPct);
  const pieSection = `
  <div class="section">
    <h2 style="color: ${AARE_RIVER}; font-size: 16px; margin-bottom: 8px;">MTD cost breakdown (pie)</h2>
    <div style="display: flex; align-items: center; gap: 16px; flex-wrap: wrap;">
      ${pieSvg}
      <div>
        <div style="margin-bottom: 4px;"><span style="display: inline-block; width: 12px; height: 12px; background: ${HERA_BLUE}; border-radius: 2px;"></span> Fuel ${fuelPct}%</div>
        <div><span style="display: inline-block; width: 12px; height: 12px; background: ${MUTED}; border-radius: 2px;"></span> Maintenance ${maintPct}%</div>
      </div>
    </div>
  </div>`;

  const barChart = `
  <div class="section">
    <h2 style="color: ${AARE_RIVER}; font-size: 16px; margin-bottom: 8px;">MTD cost breakdown (bar)</h2>
    <div class="chart-row">
      <div class="bar-wrap">
        <div class="bar" style="height: ${Math.max(fuelPct, 10)}px; width: 40px;"></div>
        <div class="bar-label">Fuel ${fuelPct}%</div>
      </div>
      <div class="bar-wrap">
        <div class="bar" style="height: ${Math.max(maintPct, 10)}px; width: 40px; background: ${MUTED};"></div>
        <div class="bar-label">Maint. ${maintPct}%</div>
      </div>
    </div>
  </div>`;

  const maxVal = Math.max(kpi.fleetSize, kpi.openIssues, kpi.docsExpiringIn30d, 1);
  const barW = (v: number) => Math.round((v / maxVal) * 120);
  const overviewBars = `
  <div class="section">
    <h2 style="color: ${AARE_RIVER}; font-size: 16px; margin-bottom: 8px;">Overview (relative)</h2>
    <div style="margin-bottom: 8px;">
      <div style="font-size: 12px; color: ${MUTED}; margin-bottom: 2px;">Fleet size</div>
      <div style="height: 20px; background: #eee; border-radius: 4px; overflow: hidden;"><div style="width: ${barW(kpi.fleetSize)}px; height: 100%; background: ${HERA_BLUE};"></div></div>
      <div style="font-size: 11px;">${kpi.fleetSize}</div>
    </div>
    <div style="margin-bottom: 8px;">
      <div style="font-size: 12px; color: ${MUTED}; margin-bottom: 2px;">Open issues</div>
      <div style="height: 20px; background: #eee; border-radius: 4px; overflow: hidden;"><div style="width: ${barW(kpi.openIssues)}px; height: 100%; background: ${kpi.openIssues > 5 ? '#ed6c02' : HERA_BLUE};"></div></div>
      <div style="font-size: 11px;">${kpi.openIssues}</div>
    </div>
    <div>
      <div style="font-size: 12px; color: ${MUTED}; margin-bottom: 2px;">Docs expiring (30d)</div>
      <div style="height: 20px; background: #eee; border-radius: 4px; overflow: hidden;"><div style="width: ${barW(kpi.docsExpiringIn30d)}px; height: 100%; background: ${kpi.docsExpiringIn30d > 0 ? '#ed6c02' : HERA_BLUE};"></div></div>
      <div style="font-size: 11px;">${kpi.docsExpiringIn30d}</div>
    </div>
  </div>`;

  const healthCards = [
    {
      label: 'Compliance',
      value: kpi.docsExpiringIn30d === 0 ? 'On track' : `${kpi.docsExpiringIn30d} docs due (30d)`,
      warn: kpi.docsExpiringIn30d > 0,
    },
    {
      label: 'Operations',
      value: kpi.openIssues === 0 ? 'No open issues' : `${kpi.openIssues} open issues`,
      warn: kpi.openIssues > 5,
    },
    {
      label: 'Fleet',
      value: `${kpi.fleetSize} vehicles`,
      warn: false,
    },
    {
      label: 'MTD spend (₹)',
      value: (kpi.mtdFuelCost + kpi.mtdMaintenanceCost).toLocaleString('en-IN'),
      warn: false,
    },
  ];
  const cardsHtml = healthCards
    .map(
      (c) =>
        `<div class="health-card ${c.warn ? 'warn' : ''}"><strong>${escapeHtml(c.label)}</strong><br/>${escapeHtml(c.value)}</div>`
    )
    .join('');

  const insightsHtml =
    kpi.insights && kpi.insights.length > 0
      ? `<div class="section">
    <h2 style="color: ${AARE_RIVER}; font-size: 16px; margin-bottom: 8px;">Insights</h2>
    <ul style="margin: 0; padding-left: 20px; color: ${BLACK}; font-size: 13px;">
      ${kpi.insights.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}
    </ul>
  </div>`
      : '';

  const body = `
  <h1>Company health report</h1>
  <p class="meta">Generated on ${date} · FleetSaathi Director · Overall summary</p>

  <div class="section">
    <h2 style="color: ${AARE_RIVER}; font-size: 16px; margin-bottom: 8px;">Executive summary (all metrics)</h2>
    <table>
      <thead><tr><th>Metric</th><th>Value</th></tr></thead>
      <tbody>${tableRows}</tbody>
    </table>
  </div>

  ${pieSection}
  ${barChart}
  ${overviewBars}

  <div class="section">
    <h2 style="color: ${AARE_RIVER}; font-size: 16px; margin-bottom: 8px;">Health at a glance</h2>
    <div class="health-grid">${cardsHtml}</div>
  </div>
  ${insightsHtml}`;
  return wrapHtml('FleetSaathi Director – Health Report', body);
}

export function buildExecutiveSummaryHtml(kpi: KpiSnapshot): string {
  return buildHealthReportHtml(kpi);
}

export function buildReportPdfHtml(
  reportName: string,
  reportMeta: string,
  rows: { label: string; value: string }[]
): string {
  const date = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const tableRows = rows
    .map(
      (r) =>
        `<tr><td>${escapeHtml(r.label)}</td><td>${escapeHtml(r.value)}</td></tr>`
    )
    .join('');
  const body = `
  <h1>${escapeHtml(reportName)}</h1>
  <p class="meta">${escapeHtml(reportMeta)} · Generated on ${date}</p>
  <table>
    <thead><tr><th>Item</th><th>Value</th></tr></thead>
    <tbody>${tableRows}</tbody>
  </table>`;
  return wrapHtml(`FleetSaathi Director – ${reportName}`, body);
}

export async function exportPdfAndShare(html: string, filename: string): Promise<void> {
  const { uri } = await Print.printToFileAsync({
    html,
    base64: false,
  });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Share report',
      UTI: 'com.adobe.pdf',
    });
  } else {
    throw new Error('Sharing is not available on this device');
  }
}
