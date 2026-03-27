/**
 * KPIs: dashboard counts and costs (same logic as management-mobile-app kpi.ts).
 * GET /api/kpis
 * Header: x-aid (account ID from session after login)
 */
const express = require('express');
const router = express.Router();
const { db, Timestamp } = require('../firebase');
const fleetKpi = require('../lib/fleetKpiAdvanced');

const MAX_SAMPLE = 500;

function getAidFromReq(req) {
  const aid = req.headers['x-aid'] || req.query.aid || (req.body && req.body.aid);
  return typeof aid === 'string' ? aid.trim() : '';
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

function startOfMonth() {
  const d = new Date();
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
}

router.get('/', async (req, res) => {
  const aid = getAidFromReq(req);
  if (!aid) {
    return res.status(401).json({ error: 'Missing x-aid header' });
  }

  try {
    const accountRef = db.collection('accounts').doc(aid);
    const fleetCol = accountRef.collection('vehicleMaster');
    const issuesCol = accountRef.collection('vehicleIssueEntry');
    const fuelCol = accountRef.collection('fuelEntryMaster');
    const maintCol = accountRef.collection('maintenanceServiceEntry');
    const docScheduleCol = accountRef.collection('documentSchedule');

    const monthStart = startOfMonth();
    const since = daysAgo(30);
    const sinceTs = Timestamp.fromDate(since);
    const monthStartTs = Timestamp.fromDate(monthStart);

    const [fleetSnap, issuesSnap] = await Promise.all([
      fleetCol.limit(MAX_SAMPLE).get(),
      issuesCol.limit(MAX_SAMPLE).get(),
    ]);
    const fleetCount = fleetSnap.size;
    let issuesCount = issuesSnap.size;

    let vehiclesOnTrip = 0;
    let vehiclesInMaintenance = 0;
    let vehiclesIdle = 0;
    fleetSnap.docs.forEach((doc) => {
      const st = String(doc.data().vehicleStatus ?? '').toLowerCase().trim();
      if (st === 'ontrip') vehiclesOnTrip += 1;
      else if (st === 'in-service' || st === 'inservice') vehiclesInMaintenance += 1;
      else vehiclesIdle += 1;
    });
    const fleet = Math.max(1, fleetCount);
    const availabilityProxyPct =
      Math.round(((fleetCount - vehiclesInMaintenance) / fleet) * 1000) / 10;
    const utilizationProxyPct =
      Math.round((vehiclesOnTrip / fleet) * 1000) / 10;

    let fuelLast30 = 0;
    let fuelSpend = 0;
    let mtdFuel = 0;
    const fuelSnap = await fuelCol.where('createdAt', '>=', sinceTs).limit(MAX_SAMPLE).get();
    fuelLast30 = fuelSnap.size;
    fuelSnap.docs.forEach((doc) => {
      const d = doc.data();
      const amt = Number(d.totalAmount ?? d.amount ?? d.totalCost ?? d.cost ?? 0) || 0;
      fuelSpend += amt;
      const created = d.createdAt?.toDate?.() ?? d.createdAt;
      if (created && new Date(created) >= monthStart) mtdFuel += amt;
    });
    if (fuelLast30 > 0 && mtdFuel === 0) {
      const mtdSnap = await fuelCol.where('createdAt', '>=', monthStartTs).limit(MAX_SAMPLE).get();
      mtdSnap.docs.forEach((doc) => {
        const d = doc.data();
        mtdFuel += Number(d.totalAmount ?? d.amount ?? d.totalCost ?? d.cost ?? 0) || 0;
      });
    }

    let maintLast30 = 0;
    let mtdMaint = 0;
    let maintSpend30 = 0;
    const mSnap = await maintCol.where('createdAt', '>=', sinceTs).limit(MAX_SAMPLE).get();
    maintLast30 = mSnap.size;
    mSnap.docs.forEach((doc) => {
      const d = doc.data();
      const amt = Number(d.totalCost ?? d.cost ?? d.amount ?? 0) || 0;
      maintSpend30 += amt;
      const created = d.createdAt?.toDate?.() ?? d.createdAt;
      if (created && new Date(created) >= monthStart) mtdMaint += amt;
    });
    if (maintLast30 > 0 && mtdMaint === 0) {
      const mtdMSnap = await maintCol.where('createdAt', '>=', monthStartTs).limit(MAX_SAMPLE).get();
      mtdMSnap.docs.forEach((doc) => {
        const d = doc.data();
        mtdMaint += Number(d.totalCost ?? d.cost ?? d.amount ?? 0) || 0;
      });
    }

    let docsExpiringIn30d = 0;
    let renewalScheduleCount = 0;
    let renewalCostTotal = 0;
    const allDoc = await docScheduleCol.limit(500).get();
    renewalScheduleCount = allDoc.size;
    const now = new Date();
    const in30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    allDoc.docs.forEach((doc) => {
      const d = doc.data();
      renewalCostTotal += Number(d.renewalCost ?? d.cost ?? 0) || 0;
      const next = d.nextRenewal?.toDate?.() ?? d.nextRenewal;
      if (next) {
        const date = new Date(next);
        if (date >= now && date <= in30) docsExpiringIn30d += 1;
      }
    });

    let openIssues = 0;
    const issueSample = await issuesCol.limit(300).get();
    issueSample.docs.forEach((doc) => {
      const d = doc.data();
      const s = String(d.faultStatus ?? d.status ?? '')
        .toLowerCase()
        .trim();
      if (!['resolved', 'closed'].includes(s)) openIssues += 1;
    });
    if (openIssues === 0 && issuesCount > 0) openIssues = issuesCount;

    let issuesOpenedLast30d = 0;
    issueSample.docs.forEach((doc) => {
      const d = doc.data();
      const dr = d.dateReported?.toDate?.() ?? d.dateReported;
      if (dr && new Date(dr) >= since) issuesOpenedLast30d += 1;
    });

    const mtdTotalOperatingCost = Math.round((mtdFuel + mtdMaint) * 100) / 100;
    const mtdCostPerVehicle =
      Math.round((mtdTotalOperatingCost / fleet) * 100) / 100;
    const issuesPerFleetVehicleLast30d =
      Math.round((issuesOpenedLast30d / fleet) * 1000) / 1000;

    const tripSnap = await accountRef.collection('tripSchedule').limit(500).get();
    const tripKm30d = fleetKpi.sumTripKmInWindow(tripSnap.docs, since.getTime());
    const totalCost30d = Math.round((fuelSpend + maintSpend30) * 100) / 100;
    const costPerKm30d = fleetKpi.computeCostPerKm(totalCost30d, tripKm30d);
    const faultsPer1000Km30d = fleetKpi.computeFaultsPer1000Km(
      issuesOpenedLast30d,
      tripKm30d
    );
    const kmPerFault30d = fleetKpi.computeKmPerFault(tripKm30d, issuesOpenedLast30d);
    const mttrDaysAvg = fleetKpi.computeMttrDays(issueSample.docs);
    const repeatSuspect = fleetKpi.computeRepeatRepairSuspect(issueSample.docs);
    const maintAllSnap = await maintCol.limit(MAX_SAMPLE).get();
    const pmOnTimePct = fleetKpi.computePmOnTimePct(maintAllSnap.docs);

    const insights = [];
    if (fleetCount > 0) {
      insights.push(`Fleet size: ${fleetCount} vehicles — track cost per vehicle (fuel + maintenance / ${fleetCount}).`);
    }
    if (openIssues > 5) {
      insights.push(`${openIssues} open issues — unplanned downtime risk; prioritize closure vs PM schedule.`);
    }
    if (fuelLast30 > 0) {
      insights.push(`~${fuelLast30} fuel entries (30d) — fuel ~30–40% of Opex; watch ₹/km trends.`);
    }
    if (docsExpiringIn30d > 0) {
      insights.push(`${docsExpiringIn30d} document(s) expiring in 30 days — renew to avoid compliance risk.`);
    }
    insights.push('PM compliance + fewer breakdowns → lower cost per km (industry KPI).');

    const kpi = {
      fleetSize: fleetCount,
      openIssues: openIssues || Math.min(issuesCount, 99),
      docsExpiringIn30d,
      mtdFuelCost: Math.round(mtdFuel * 100) / 100,
      mtdMaintenanceCost: Math.round(mtdMaint * 100) / 100,
      mtdTotalOperatingCost,
      mtdCostPerVehicle,
      fuelEntriesLast30d: fuelLast30,
      maintenanceEntriesLast30d: maintLast30,
      fuelSpendSample: Math.round(fuelSpend * 100) / 100,
      costPerVehicleProxy: Math.round((fuelSpend / fleet) * 100) / 100,
      issuesOpenedLast30d,
      issuesPerFleetVehicleLast30d,
      vehiclesOnTrip,
      vehiclesInMaintenance,
      vehiclesIdle,
      availabilityProxyPct,
      utilizationProxyPct,
      tripKm30d,
      totalCost30d,
      maintSpend30: Math.round(maintSpend30 * 100) / 100,
      costPerKm30d,
      faultsPer1000Km30d,
      kmPerFault30d,
      mtbfKmProxy: kmPerFault30d,
      mttrDaysAvg,
      repeatPairs30d: repeatSuspect.repeatPairs,
      repeatRepairSuspectPct: repeatSuspect.repeatRepairSuspectPct,
      pmOnTimePct,
      insights,
      renewalScheduleCount,
      renewalCostTotal: Math.round(renewalCostTotal * 100) / 100,
    };
    const loadStatus = {
      aidUsed: aid,
      loaded: true,
      collectionCounts: {
        vehicleMaster: fleetCount,
        vehicleIssueEntry: issuesCount,
        fuelEntryMaster: fuelLast30,
        maintenanceServiceEntry: maintLast30,
        documentSchedule: renewalScheduleCount,
      },
    };
    res.status(200).json({ kpi, loadStatus });
  } catch (err) {
    console.error('kpis error:', err);
    res.status(500).json({ error: err.message || 'Server error' });
  }
});

module.exports = router;
