import { Component, OnInit } from '@angular/core';
import { ReportsService } from "../report.service";
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MomentDateAdapter } from '@angular/material-moment-adapter';
import { Location } from '@angular/common';
import { ReportComponent } from '../report.component';
import { FormGroup } from '@angular/forms';

export const MY_FORMATS = {
    parse: { dateInput: 'DD/MM/YYYY' },
    display: {
        dateInput: 'DD/MM/YYYY',
        monthYearLabel: 'MMM YYYY',
        dateA11yLabel: 'LL',
        monthYearA11yLabel: 'MMMM YYYY',
    },
};

@Component({
    selector: 'app-maintenance-cost-analysis-report',
    templateUrl: './maintenance-cost-analysis-report.component.html',
    styleUrls: ['./maintenance-cost-analysis-report.component.scss'],
    providers: [
        {
            provide: DateAdapter,
            useClass: MomentDateAdapter,
            deps: [MAT_DATE_LOCALE],
        },
        { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
    ],
})
export class MaintenanceCostAnalysisReportComponent implements OnInit {
    toasterServices: any;
    markAsFav: boolean = false;
    reportForm: FormGroup;
    exportAsPDF() {
        throw new Error('Method not implemented.');
    }


    reportData: any = null;
    currentDate = new Date();

    endDate: any = this.currentDate;
    startDate: any = new Date(this.currentDate.getTime() - 30 * 24 * 60 * 60 * 1000);

    serviceItemMap: any = {};
    serviceCategoryMap: any = {};
    vehicleMap: any = {};
    driverMap: any = {};

    // constructor(public reportNewService: ReportsService) { }


    constructor(
        public reportNewService: ReportsService,
        private location: Location
    ) { }

    goBack() {
        this.location.back();
    }

    async toggleFavourite() {
        const userId = this.reportNewService.loggedingUserId;
        const report = this.reportNewService.currentReport;

        if (!report || !report.id) {
            this.toasterServices.error('Report not loaded');
            return;
        }
        report.reportModuleName ??= report.selectedModuleName;
        report.isCommonView ??= true;
        report.type ??= 'system';

        report.specificLoggedingUser = report.specificLoggedingUser || [];

        const index = report.specificLoggedingUser.indexOf(userId);
        if (index > -1) {
            report.specificLoggedingUser.splice(index, 1);
            report.markAsFav = false;
        } else {
            report.specificLoggedingUser.push(userId);
            report.markAsFav = true;
        }

        const success = await this.reportNewService['updateReport'](
            report.id,
            report,
            'favorite'
        );

        if (success) {
            this.reportNewService.markAsFav = report.markAsFav;
            this.markAsFav = report.markAsFav;

            this.reportForm.patchValue(
                { markAsFav: report.markAsFav },
                { emitEvent: false }
            );
            await this.reportNewService.getTableDataForAllReports();
            await this.reportNewService.triggerOnInit();
        }
    }
    ngOnInit() {
        this.reportData = null;

        // service map
        this.reportNewService.serviceItemMasterService.getAllItemMaster().subscribe((data: any) => {

            this.serviceItemMap = {};

            data.forEach((item: any) => {
                this.serviceItemMap[item.id] = item.itemName;
            });

            console.log("✅ SERVICE MAP:", this.serviceItemMap);
        });
        this.reportNewService.backendService.getCollection('serviceCategoryMaster')
            .subscribe((data: any) => {

                this.serviceCategoryMap = {};

                data.forEach((item: any) => {
                    this.serviceCategoryMap[item.id] = item.name;
                });

                console.log("✅ SERVICE CATEGORY MAP:", this.serviceCategoryMap);
            });

        // vehicle map
        this.reportNewService.vehicleService.getAllVehicleMaster().subscribe((vehicles: any) => {

            this.vehicleMap = {};

            vehicles.forEach((v: any) => {
                this.vehicleMap[v.id] = {
                    vehicleNo: v.numberPlate,
                    vehicleType: v.vehicleTypeMasterCategory || v.VehicleCategory,
                    driverId: v.currentDriverId || null
                };
            });

            console.log("✅ VEHICLE MAP READY:", this.vehicleMap);
        });

        // driver map
        this.reportNewService.backendService.getCollection('employeeMaster').subscribe((drivers: any) => {

            this.driverMap = {};

            drivers.forEach((d: any) => {
                const id = d.id || d._id || d.uid;
                this.driverMap[id] = d.name || '-';
            });

            console.log("✅ DRIVER MAP:", this.driverMap);
        });
    }

    async generateReport() {
        console.log("🔥 BUTTON CLICKED → generateReport CALLED");
        this.reportData = null;
        if (!this.startDate || !this.endDate) {
            alert("Please select date range");
            return;
        }

        const start = new Date(this.startDate);
        const end = new Date(this.endDate);
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);
        console.log("API CALL PARAMS:", start.toISOString(), end.toISOString());
        const data = await this.reportNewService.getIssueEntryData(
            start.toISOString(),
            end.toISOString()
        );

        console.log(" FULL DATA:", data);
        console.log(" DATA LENGTH:", data?.length);
        console.log("TOTAL RECORDS FROM BACKEND:", data?.length);
        console.log(" FIRST ITEM:", data?.[0]);
        console.log(" DATE RANGE SENT TO BACKEND:", start, end);
        this.prepareReport(data || [], start, end);
    }

    prepareReport(data: any[], start: Date, end: Date) {

        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);

        const summary = {
            totalVehicles: new Set(data.map(x => x.selectedVehicle)).size,
            due: 0, critical: 0, high: 0, standard: 0, overdue: 0
        };

        const critical: any[] = [];
        const high: any[] = [];
        const standard: any[] = [];
        const overdue: any[] = [];

        data.forEach((item: any, index: number) => {

            console.log(` ITEM ${index}:`, item);

            console.log("➡ serviceList:", item?.serviceList);

            let selectedObjs: any[] = [];

            if (Array.isArray(item?.serviceList)) {
                const s1 = item.serviceList[0];

                selectedObjs = s1?.selectedObjs || [];

                if (!Array.isArray(selectedObjs)) {
                    selectedObjs = [selectedObjs];
                }
            }

            console.log("➡ selectedObjs:", selectedObjs);

            const rawDate = item?.serviceDate || item?.dateReported || item?.refDate;
            console.log(" RAW DATE:", rawDate);

            let serviceDate: any = null;

            if (rawDate) {
                serviceDate = rawDate.toDate ? rawDate.toDate() : new Date(rawDate);
            }
            console.log(" FINAL DATE:", serviceDate);
            if (!serviceDate || isNaN(new Date(serviceDate).getTime())) return;

            const sDate = new Date(serviceDate);
            sDate.setHours(0, 0, 0, 0);

            summary.due++;
            let daysDiff = 999;

            if (serviceDate && !isNaN(new Date(serviceDate).getTime())) {
                const nextServiceDate = new Date(serviceDate);

                // ✅ dynamic interval (future ready)
                const intervalDays = item?.serviceIntervalDays || 30;

                nextServiceDate.setDate(nextServiceDate.getDate() + intervalDays);
             
                // ✅ calculate based on next due date
                daysDiff = this.getDaysDiff(nextServiceDate);
                   console.log("daysDiff:", daysDiff);
            }

            const serviceType = selectedObjs
                .map((id: any) => {

                    let actualId = id;
                    let name = '';

                    if (typeof id === 'object') {
                        actualId = id?.id || id?._id || id?.value;
                        name = id?.desc || id?.itemName || id?.name;
                    }

                    const mappedName = this.serviceItemMap?.[actualId];

                    if (!mappedName) {
                        console.log("❗ MISSING SERVICE ID:", actualId);
                    }

                    return mappedName || name || 'Unknown';
                })
                .join(', ');
            console.log("FINAL SERVICE TYPE:", serviceType);

            const vehicle = this.vehicleMap?.[item?.selectedVehicle] || {};

            const vehicleDriverId = vehicle?.driverId;

            console.log("VEHICLE DRIVER ID:", vehicleDriverId);

            const daysOverdue =
                daysDiff < 0
                    ? Math.abs(daysDiff) + " days"
                    : "Due in " + daysDiff + " days";
            const lastKm = item?.odometerReading || 0;
            const intervalKm = item?.serviceIntervalKm || 0;

            const nextServiceKm = lastKm + intervalKm;
            const row = {

                vehicleNo: vehicle?.vehicleNo || '-',
                vehicleType: vehicle?.vehicleType || '-',

                driverName: vehicleDriverId
                    ? this.driverMap?.[vehicleDriverId] || 'Unknown Driver'
                    : 'Not Assigned',

                lastServiceDate: serviceDate,

                lastOdometer: item?.odometerReading || '-',
                currentOdometer: item?.odometerReading || '-',

                serviceDueKm: nextServiceKm,

                daysOverdue: daysOverdue,

                serviceType,

                priority: daysDiff < 0 ? 'OVERDUE'
                    : daysDiff <= 3 ? 'CRITICAL'
                        : daysDiff <= 7 ? 'HIGH'
                            : daysDiff <= 15 ? 'STANDARD'
                                : 'LOW'
            };

            if (daysDiff < 0) {
                overdue.push(row);
                summary.overdue++;
            }
            else if (daysDiff <= 3) {
                critical.push(row);
                summary.critical++;
            }
            else if (daysDiff <= 7) {
                high.push(row);
                summary.high++;
            }
            else if (daysDiff <= 15) {
                standard.push(row);
                summary.standard++;
            }

        });

        const breakdownMap: any = {};

        data.forEach((item: any) => {

            const rawDate = item?.serviceDate || item?.dateReported || item?.refDate;
            console.log("RAW DATE:", rawDate);

            let serviceDate: any = null;

            if (rawDate) {
                serviceDate = rawDate.toDate ? rawDate.toDate() : new Date(rawDate);
            }
            console.log("FINAL DATE:", serviceDate);
            console.log(" START DATE:", start);
            console.log(" END DATE:", end);
            console.log(" ITEM DATE:", serviceDate);

            if (serviceDate) {
                if (serviceDate >= start && serviceDate <= end) {
                    console.log("✅ INSIDE RANGE");
                } else {
                    console.log(" OUTSIDE RANGE");
                }
                if (!serviceDate || isNaN(new Date(serviceDate).getTime())) return;

                if (serviceDate < start || serviceDate > end) return;

                let selectedObjs: any[] = [];

                if (Array.isArray(item?.serviceList)) {
                    const s1 = item.serviceList[0];

                    selectedObjs = s1?.selectedObjs || [];

                    if (!Array.isArray(selectedObjs)) {
                        selectedObjs = [selectedObjs];
                    }
                }

                console.log("🔥 FINAL selectedObjs:", selectedObjs);
                const serviceType = selectedObjs
                    .map((id: any) => {

                        let actualId = id;
                        let name = '';

                        if (typeof id === 'object') {
                            actualId = id?.id || id?._id;
                            name = id?.desc || id?.itemName || id?.name;
                        }

                        const mappedName = this.serviceItemMap?.[actualId];

                        return mappedName
                            || name
                            || 'Other';
                    })
                    .join(', ');

                if (!breakdownMap[serviceType]) {

                    const rawDate = item?.serviceDate || item?.dateReported || item?.refDate;
                    console.log("RAW DATE:", rawDate);

                    let serviceDate: any = null;

                    if (rawDate) {
                        serviceDate = rawDate.toDate ? rawDate.toDate() : new Date(rawDate);
                    }
                    console.log("FINAL DATE:", serviceDate);
                    let daysDiff = 999;

                    if (serviceDate && !isNaN(new Date(serviceDate).getTime())) {
                        const nextServiceDate = new Date(serviceDate);

                        const intervalDays = item?.serviceIntervalDays || 30;

                        nextServiceDate.setDate(nextServiceDate.getDate() + intervalDays);

                        daysDiff = this.getDaysDiff(nextServiceDate);
                    }
                    console.log("Breakdown Date:", serviceDate);
                    console.log("Breakdown daysDiff:", daysDiff);
                    let priority = '';

                    if (daysDiff < 0) {
                        priority = 'Overdue'; // overdue treated critical
                    }
                    else if (daysDiff <= 3) {
                        priority = 'Critical';
                    }
                    else if (daysDiff <= 7) {
                        priority = 'High';
                    }
                    else if (daysDiff <= 15) {
                        priority = 'Medium';
                    }
                    else {
                        priority = 'Low';
                    }
                    console.log(" serviceDate:", serviceDate);
                    console.log(" daysDiff:", daysDiff);
                    console.log(" priority:", priority);
                    breakdownMap[serviceType] = {
                        serviceType,
                        count: 0,
                        priority
                    };
                }

                breakdownMap[serviceType].count++;
            }
        });

        const breakdown = Object.values(breakdownMap);
        const budget = [
            {
                category: 'Critical Services',
                cost: summary.critical * 15000,
                count: summary.critical,
                priority: 'Immediate'
            },
            {
                category: 'High Priority',
                cost: summary.high * 10000,
                count: summary.high,
                priority: 'This Week'
            },
            {
                category: 'Standard',
                cost: summary.standard * 7000,
                count: summary.standard,
                priority: 'Next Week'
            },
            {
                category: 'Overdue Services',
                cost: summary.overdue * 12000,
                count: summary.overdue,
                priority: 'Urgent'
            }
        ];
        this.reportData = {
            duration: { startDate: start, endDate: end },
            data: { summary, critical, high, standard, overdue, breakdown, budget }
        };
        console.log("✅ FINAL REPORT:", this.reportData);
    }

    getDaysDiff(date: any) {
        if (!date) return 0;

        const d = new Date(date);
        if (isNaN(d.getTime())) return 0;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        d.setHours(0, 0, 0, 0);

        return Math.floor((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    }
    getTotalCost() {
        return this.reportData?.data?.budget?.reduce(
            (sum: number, x: any) => sum + (x.cost || 0), 0
        ) || 0;
    }
    getTotalVehicles() {
        return this.reportData?.data?.budget?.reduce(
            (sum: number, x: any) => sum + (x.count || 0), 0
        ) || 0;
    }

}
