import { Component } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { IssueDashboardService } from './issue-dashboard.service';
import { ReportIssueEntryService } from '../../report-issue-entry/report-issue-entry.service';
import { MY_FORMATS } from '../../employee-master/employee-master.component';
import {
  MomentDateAdapter,
  MAT_MOMENT_DATE_ADAPTER_OPTIONS,
} from '@angular/material-moment-adapter';
import {
  MAT_DATE_LOCALE,
  MAT_DATE_FORMATS,
  DateAdapter,
} from '@angular/material/core';
import { ServiceCategoryMasterService } from '../../service-category-master/service-category-master.service';
import * as moment from 'moment';
import { LocationMasterService } from '../../location-master/location-master.service';
import { VendorMasterService } from '../../vendor-master/vendor-master.service';
import { Timestamp } from '@angular/fire/firestore';
import { firstValueFrom } from 'rxjs';
@Component({
  selector: 'app-issue-dashboard',
  templateUrl: './issue-dashboard.component.html',
  styleUrls: ['./issue-dashboard.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class IssueDashboardComponent {
  vehicleIssueEntryTotal: any;
  issueProgressData: any;
  categoryData: any;
  categories: any;
  categoriesYear: any;
  currentDate = new Date();
  endDate: any = this.currentDate.toISOString().split('T')[0];
  startDate: any = new Date(this.currentDate);
  openCount = 0;
  inprogressCount = 0;
  closedCount = 0;
  isDateSelected = false;
  lowSeverity = 0;
  mediumSeverity = 0;
  highSeverity = 0;
  totalCategoryCounts: number[] = [];
  totalServiceProvider: any = [];
  categoryCounts: any = [];
  serviceProviderData: any;
  yearCount: any = new Array(12).fill(0);
  monthCount: any = new Array(5).fill(0);
  weekCount = new Array(7).fill(0);
  faultYearLabourCost: number[] = [];
  maintenanceServiceEntryData: any[] = [];
  faultYearPartCost: number[] = [];
  totalFaultLabourCost: number = 0;
  totalFaultPartCost: number = 0;
  yearCloseCount: any = new Array(12).fill(0);
  monthCloseCount: any = new Array(5).fill(0);
  weekCloseCount = new Array(7).fill(0);
  resolutionCount = 0;
  resolutionAvgCount = 0;
  isLoading = true;
  totalFaults = 0;

  constructor(
    private router: Router,
    public issueDashboardService: IssueDashboardService,
    public locationMasterService: LocationMasterService,
    public vendorMasterService: VendorMasterService,
    public categoryMasterService: ServiceCategoryMasterService,
    public reportIssueEntryService: ReportIssueEntryService
  ) {
    const endDate = new Date(
      this.currentDate.getTime() - 90 * 24 * 60 * 60 * 1000
    );
    this.startDate = endDate.toISOString().split('T')[0];
    // this.router.events.subscribe(event => {
    //   if (event instanceof NavigationEnd && event.url.includes('issue-dashboard')) {
    //     this.getVehicleIssueEntryDataPromise();
    //     this.getIssueProgressUpdates();
    //   }
    // });
  }

  ngOnInit() {
    this.listenIssueProgressLive();
    Promise.all([
      this.getServiceProvider(),
      this.getVehicleIssueEntryDataPromise(),
      this.getCategoryDataPromise(),
      this.getMaintenanceServiceEntries()
    ])
      .then(() => {
        // All promises resolved
        this.getAllStatus();
        // this.isLoading = false; // Set loading to false after all data is fetched
      })
      .catch(error => {
        console.error('Error fetching data:', error);
        this.isLoading = false; // Optionally set loading to false on error as well
      });


  }
  getVehicleIssueEntryDataPromise() {
    return new Promise<void>((resolve) => {
      this.reportIssueEntryService
        .getAllReportIssueEntry()
        .subscribe((data: any) => {
          this.vehicleIssueEntryTotal = data || [];
          // this.getAllStatus();
          this.categoriesYear = this.getMonthDifference(this.startDate, this.endDate);
          resolve();
        });
    });
  }

  getCategoryDataPromise() {
    return new Promise<void>((resolve) => {
      this.categoryMasterService.getAllCategoryMaster()
        .subscribe(data => {
          this.categoryData = data || [];
          this.categories = this.categoryData
            .map((item: any) => (item.categoryName || '').trim())
            .filter((c: string) => c.length > 0);

          resolve();
        });
    });
  }


  // ngAfterViewInit() {
  //   Promise.all([
  //     this.getServiceProvider(),
  //     this.getVehicleIssueEntryData(),
  //     this.getIssueProgressUpdates(),
  //     this.getCategoryData(),
  //     // getVehicleIssueEntryData
  //   ])
  //     .then(() => {
  //       // All promises resolved
  //       this.getAllStatus();
  //       // this.isLoading = false; // Set loading to false after all data is fetched
  //     })
  //     .catch(error => {
  //       console.error('Error fetching data:', error);
  //       this.isLoading = false; // Optionally set loading to false on error as well
  //     });
  // }

  async getServiceProvider() {
    const data1 = await this.locationMasterService.getGarageLocationMaster(
      'Garage'
    );
    const data2 = await this.vendorMasterService.getServiceCenterVendorMaster(
      'serviceCenter'
    );
    const tempArray = [...data1, ...data2];
    this.serviceProviderData = tempArray.sort((a: any, b: any) =>
      (a.locationName || a.vendorName)
        .toUpperCase()
        .localeCompare((b.locationName || b.vendorName).toUpperCase())
    );
    console.log('serviceProviderData', this.serviceProviderData);
  }
  async getMaintenanceServiceEntries() {

    const data = await this.issueDashboardService.getAllMaintenanceServiceEntry();
    this.maintenanceServiceEntryData = Array.isArray(data) ? data : [];
    console.log("maintenanceServiceEntryData", this.maintenanceServiceEntryData);

  }
  getCategoryData() {
    this.categoryMasterService.getAllCategoryMaster().subscribe(async data => {
      this.categoryData = data;
      console.log("categoryData", this.categoryData);

      this.categories = this.categoryData.map((item: any) => item.categoryName);
      console.log(
        'SOURCE → categories',
        this.categories?.length,
        this.categories
      );

    });
  }

  onDateChange() {
    console.log('Start Date:', this.formatDate(this.startDate));
    console.log('End Date:', this.formatDate(this.endDate));
    this.getAllStatus();
  }

  formatDate(date: any) {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();
    if (month?.length < 2) month = '0' + month;
    if (day?.length < 2) day = '0' + day;
    return [day, month, year].join('/');
  }

  parseDateSafe(dateValue: any): Date | null {
    if (!dateValue) return null;

    // Firestore Timestamp
    if (dateValue instanceof Timestamp) {
      const d = dateValue.toDate();
      d.setHours(0, 0, 0, 0);
      return d;
    }

    // String date: dd/MM/yyyy
    if (typeof dateValue === 'string') {
      const parts = dateValue.split('/');
      if (parts.length === 3) {
        const d = new Date(+parts[2], +parts[1] - 1, +parts[0]);
        d.setHours(0, 0, 0, 0);
        return d;
      }
    }

    // JS Date
    if (dateValue instanceof Date) {
      dateValue.setHours(0, 0, 0, 0);
      return dateValue;
    }

    return null;
  }

  getVehicleIssueEntryData() {
    this.reportIssueEntryService
      .getAllReportIssueEntry()
      .subscribe((data: any) => {
        console.log('data of vehicle issue entry', data);
        console.log('start Date', this.startDate);
        console.log('end Date', this.endDate);
        this.categoriesYear = this.getMonthDifference(this.startDate, this.endDate);
        console.log("this.categoriesYear", this.categoriesYear);


        // const currentDate = new Date();
        // const futureDate = new Date();
        // futureDate.setDate(currentDate.getDate() + 90); // Add 90 days to current date

        // let filtereData = data?.filter((item: any) => {
        //   let nextRenewalDate = item?.nextRenewal instanceof Timestamp ? item?.nextRenewal?.toDate() : item?.nextRenewal;
        //   const nextRenewalDateOnly = new Date(nextRenewalDate?.setHours(0, 0, 0, 0));
        //   const currentDateOnly = new Date(currentDate?.setHours(0, 0, 0, 0));
        //   return nextRenewalDateOnly && nextRenewalDateOnly >= currentDateOnly && nextRenewalDate <= futureDate;
        // });

        // console.log("Filtered Data:", filtereData);

        this.vehicleIssueEntryTotal = data;
        console.log(
          'SOURCE → vehicleIssueEntryTotal',
          this.vehicleIssueEntryTotal?.length,
          this.vehicleIssueEntryTotal
        );

      });
  }

  // async getIssueProgressUpdates() {
  //   // this.issueDashboardService
  //   //   .getAllIssueProgressUpdates()
  //   //   .then((data: any) => {
  //   //     console.log('getAllIssueProgressUpdates', data);
  //   //     this.issueProgressData = data;
  //   //     // this.getAllStatus();
  //   //   });
  //   this.issueProgressData = await (this.issueDashboardService.getAllIssueProgressUpdates());
  //   console.log(
  //     'SOURCE → issueProgressData',
  //     this.issueProgressData?.length,
  //     this.issueProgressData
  //   );

  //   console.log('getAllIssueProgressUpdates', this.issueProgressData);
  // }

  async getIssueProgressUpdates() {
    try {
      const data = await this.issueDashboardService.getAllIssueProgressUpdates();
      this.issueProgressData = Array.isArray(data) ? data : [];
    } catch (e) {
      console.error(' issueProgressData failed', e);
      this.issueProgressData = [];
    }
  }
  private issueProgressSub: any;
  listenIssueProgressLive() {
    this.issueProgressSub = this.issueDashboardService
      .getAllIssueProgressUpdates$()
      .subscribe((data: any[]) => {
        this.issueProgressData = Array.isArray(data) ? data : [];
        this.getAllStatus(); //  AUTO REFRESH
      });
  }


  getAllStatus() {

    this.vehicleIssueEntryTotal = Array.isArray(this.vehicleIssueEntryTotal)
      ? this.vehicleIssueEntryTotal
      : [];

    this.issueProgressData = Array.isArray(this.issueProgressData)
      ? this.issueProgressData
      : [];

    this.categoriesYear = Array.isArray(this.categoriesYear)
      ? this.categoriesYear
      : [];

    // fallback so logic na tute
    if (!Array.isArray(this.issueProgressData) || !this.issueProgressData.length) {
      this.issueProgressData = this.vehicleIssueEntryTotal.map((x: any) => ({
        issueId: x.id,
        lastItem: null
      }));
    }

    console.log("this.categories ABC", this.categories);
    console.log("this.vehicleIssueEntryTotal ABC", this.vehicleIssueEntryTotal);
    console.log("this.issueProgressData ABC", this.issueProgressData);

    this.isLoading = true;
    console.log('DASHBOARD INPUT CHECK', {
      vehicleIssueEntryTotal: this.vehicleIssueEntryTotal?.length,
      issueProgressData: this.issueProgressData?.length,
      categories: this.categories?.length,
      categoriesYear: this.categoriesYear?.length
    });

    this.yearCloseCount = new Array(this.categoriesYear.length).fill(0);
    this.monthCloseCount = new Array(5).fill(0);
    this.weekCloseCount = new Array(7).fill(0);
    this.totalFaults = 0;
    this.openCount = 0;
    this.inprogressCount = 0;
    this.closedCount = 0;
    this.lowSeverity = 0;
    this.mediumSeverity = 0;
    this.highSeverity = 0;
    // this.totalCategoryCounts = 0;
    this.totalServiceProvider = [];
    this.resolutionAvgCount = 0;
    this.resolutionCount = 0;
    this.isDateSelected = false;
    this.categoryCounts = [];
    // ✅ SAFETY GUARDS (ADD HERE)
    this.vehicleIssueEntryTotal = Array.isArray(this.vehicleIssueEntryTotal)
      ? this.vehicleIssueEntryTotal
      : [];

    this.issueProgressData = Array.isArray(this.issueProgressData)
      ? this.issueProgressData
      : [];

    this.categoryData = Array.isArray(this.categoryData)
      ? this.categoryData
      : [];

    this.categories = Array.isArray(this.categories)
      ? this.categories
      : [];

    this.categoriesYear = Array.isArray(this.categoriesYear)
      ? this.categoriesYear
      : [];
    this.startDate = new Date(this.startDate || new Date());
    this.endDate = new Date(this.endDate || new Date());

    this.startDate.setHours(0, 0, 0, 0);
    this.endDate.setHours(23, 59, 59, 999);

    this.issueProgressData &&
      this.issueProgressData.forEach((obj: any) => {
        // eslint-disable-next-line no-prototype-builtins
        if (obj.hasOwnProperty('lastItem')) {
          delete obj.lastItem;
        }
      });

    const serviceProvider: any[] = [];
    if (this.startDate !== undefined && this.endDate !== undefined && this?.issueProgressData?.length > 0) {
      console.log('issueProgressData2', this.issueProgressData);
      this.isDateSelected = true;
      Promise?.all(
        this?.issueProgressData &&
        this?.issueProgressData?.map(async (issueData: any) => {
          if (Array.isArray(issueData.progress)) {
            await Promise.all(
              issueData?.progress.map(async (issue: any) => {
                const givenDate = issue?.label.split(' - ')[1];
                const startDateParts: any = this?.formatDate(
                  this.startDate
                ).split('/');
                const startDate: any = new Date(
                  startDateParts[2],
                  startDateParts[1] - 1,
                  startDateParts[0]
                );
                const endDateParts: any = this.formatDate(this.endDate).split(
                  '/'
                );
                const endDate: any = new Date(
                  endDateParts[2],
                  endDateParts[1] - 1,
                  endDateParts[0]
                );
                const givenDateParts = givenDate.split('/');
                const givenDates: any = new Date(
                  givenDateParts[2],
                  givenDateParts[1] - 1,
                  givenDateParts[0]
                );

                if (givenDates >= startDate && givenDates <= endDate) {
                  // const differenceInDays1 = Math.round(
                  //   (givenDates - startDate) / (1000 * 60 * 60 * 24)
                  // );
                  // const differenceInDays2 = Math.round(
                  //   (givenDates - endDate) / (1000 * 60 * 60 * 24)
                  // );
                  // const differenceInDays3 = Math.round(
                  //   (endDate - startDate) / (1000 * 60 * 60 * 24)
                  // );
                  issueData.lastItem = issue;
                }
              })
            );
          }
        })
      );
    }
    // console.log('issueProgressData', this.issueProgressData); // below promises data change issueProgressData to vehicleIssueEntryTotal
    console.log('vehicleIssueEntryTotal', this.vehicleIssueEntryTotal);
    // Promise.all(
    //   this.issueProgressData &&
    //     this.issueProgressData.map(async (data: any) => {
    //       let tempLabel;
    //       if (this.startDate !== undefined && this.endDate !== undefined) {
    //         if (data && data.lastItem) {
    //           tempLabel = data.lastItem.label;

    //           if (data?.issue?.priorityLevel === 'Low') {
    //             this.lowSeverity++;
    //           } else if (data?.issue?.priorityLevel === 'Medium') {
    //             this.mediumSeverity++;
    //           } else if (data?.issue?.priorityLevel === 'High') {
    //             this.highSeverity++;
    //           }

    //           const matchedCategory = this.categoryData.find(
    //             (category: any) =>
    //               category.categoryName && category.id === data.issue.issueType
    //           );
    //           if (matchedCategory) {
    //             this.categoryCounts.push(matchedCategory.categoryName);
    //           }

    //           this.serviceProviderData &&
    //             this.serviceProviderData.map((x: any) => {
    //               data?.progress?.map((progress: any) => {
    //                 // if (progress?.content?.against === x.id) {
    //                 serviceProvider.push(
    //                   x.locationType && x.locationType === 'Garage'
    //                     ? 'Inhouse Garage'
    //                     : 'Outside Service Center'
    //                 );
    //                 // }
    //               });
    //             });
    //         } else tempLabel = '';
    //       } else {
    //         tempLabel = data && data.progress[data.progress?.length - 1].label;
    //         console.log("tempLabel", tempLabel);
    //         console.log("data",data);            

    //         if (data?.issue?.priorityLevel === 'Low') {
    //           this.lowSeverity++;
    //         } else if (data?.issue?.priorityLevel === 'Medium') {
    //           this.mediumSeverity++;
    //         } else if (data?.issue?.priorityLevel === 'High') {
    //           this.highSeverity++;
    //         }

    //         const matchedCategory = this.categoryData.find(
    //           (category: any) =>
    //             category.categoryName && category.id === data.issue.issueType
    //         );
    //         if (matchedCategory) {
    //           this.categoryCounts.push(matchedCategory.categoryName);
    //         }
    //       }
    //       console.log('tempLabel', tempLabel);
    //       const label = tempLabel.split(' - ')[0];
    //       if (label.includes('Open')) {
    //         this.openCount++;
    //       } else if (label.includes('Assign') || label.includes('Awaiting')) {
    //         this.inprogressCount++;
    //       } else if (label.includes('Closed') || label.includes('Resolved')) {
    //         this.closedCount++;
    //         console.log(
    //           'closedCount',
    //           this.closedCount,
    //           data?.progress[data.progress?.length - 1]
    //         );
    //         this.getClosedCountEvent(tempLabel.split(' - ')[1]);
    //         this.getAvgResolutionTime(data);
    //       }
    //     })
    // )
    Promise.all(
      this.vehicleIssueEntryTotal &&
      this.vehicleIssueEntryTotal.map(async (data: any) => {
        let tempLabel = '';
        // console.log("vehicleIssueEntryTotalxyz", this.vehicleIssueEntryTotal);
        const reportDate = this.parseDateSafe(data.dateReported);

        if (
          reportDate &&
          reportDate >= this.startDate &&
          reportDate <= this.endDate &&
          data?.selectedVehicle
        ) {
          this.totalFaults++;
          if (this.startDate !== undefined && this.endDate !== undefined) {
            if (data) {
              // tempLabel = data.lastItem.label;

              const severity = (data?.priorityLevel || '').trim().toLowerCase();

              if (severity === 'low') this.lowSeverity++;
              else if (severity === 'medium') this.mediumSeverity++;
              else if (severity === 'high') this.highSeverity++;


              const matchedCategory = this.categoryData.find(
                (category: any) =>
                  category.categoryName && category.id === data?.issueType
              );
              if (matchedCategory) {
                this.categoryCounts.push(matchedCategory.categoryName);
              }

              if (data?.serviceProviderId) {
                const provider = this.serviceProviderData.find(
                  (x: any) => x.id === data.serviceProviderId
                );

                if (provider) {
                  serviceProvider.push(
                    provider.locationType && provider.locationType.includes('Garage')
                      ? 'Inhouse Garage'
                      : 'Outside Service Center'
                  );
                }
              }
              // serviceProvider.push(
              //   x.locationType && x.locationType === 'Garage'
              //     ? 'Inhouse Garage'
              //     : 'Outside Service Center'
              // );
              // }
              // });

              // console.log("serviceProvider map new data", serviceProvider)
            } else tempLabel = '';
            // } 
            // else {
            // tempLabel = data && data.progress[data.progress?.length - 1].label;
            // console.log("tempLabel", tempLabel);
            console.log("data", data);

            // if (data?.priorityLevel === 'Low') {
            //   this.lowSeverity++;
            // } else if (data?.priorityLevel === 'Medium') {
            //   this.mediumSeverity++;
            // } else if (data?.priorityLevel === 'High') {
            //   this.highSeverity++;
            // }

            // const matchedCategory = this.categoryData.find(
            //   (category: any) =>
            //     category.categoryName && category.id === data.issueType
            // );
            // if (matchedCategory) {
            //   this.categoryCounts.push(matchedCategory.categoryName);
            // }
          }
          const faultStatus = (data?.faultStatus || '').trim().toLowerCase();

          if (faultStatus === 'open') {
            this.openCount++;
          }
          else if (
            faultStatus === 'assign' ||
            faultStatus === 'awaiting approval' ||
            faultStatus === 'awaiting parts' ||
            faultStatus === 'inprogress' ||
            faultStatus === 'inrepair'
          ) {
            this.inprogressCount++;
          }
          else if (
            faultStatus === 'closed' ||
            faultStatus === 'resolved'
          ) {
            this.closedCount++;

            if (!this.issueProgressData || !Array.isArray(this.issueProgressData)) {
              return;
            }

            let dateOfIssueProgressData = this.issueProgressData.find(
              (x: any) => x?.issueId == data?.id
            );

            this.getClosedCountEvent(
              dateOfIssueProgressData?.lastItem?.label?.split(' - ')[1]
            );

            this.getAvgResolutionTime(data);
          }
        }
      })
    )
      .then(() => {
        const serviceProviderCounts = serviceProvider.reduce(
          (acc: any, type: string) => {
            acc[type] = (acc[type] || 0) + 1;
            return acc;
          },
          { 'Inhouse Garage': 0, 'Outside Service Center': 0 }
        );

        console.log('serviceProviderCounts', serviceProviderCounts);
        console.log('serviceProvider', serviceProvider);

        const total = serviceProvider.length || 0;

        this.totalServiceProvider = total > 0
          ? [
            +((serviceProviderCounts['Inhouse Garage'] / total) * 100).toFixed(2),
            +((serviceProviderCounts['Outside Service Center'] / total) * 100).toFixed(2),
          ]
          : [0, 0];


        console.log("totalServiceProvider", this.totalServiceProvider);


        const counts = this.categoryCounts.reduce((acc: any, category: any) => {
          acc[category] = (acc[category] || 0) + 1;
          return acc;
        }, {});
        // this.totalCategoryCounts =
        // this.categories &&
        // this.categories.map((category: any) => counts[category] || 0);
        // console.log('totalCategoryCounts Value', this.totalCategoryCounts);

        if (this.categories) {
          this.totalCategoryCounts = this.categories.map(
            (category: any) => counts[category] || 0
          );
        }

        /* 🔥 FILTER ZERO COUNT CATEGORIES */
        const filteredData = this.categories
          .map((category: any, index: number) => ({
            category,
            count: this.totalCategoryCounts[index]
          }))
          .filter((item: any) => item.count > 0);

        // update only non-zero categories
        const filteredCategories = filteredData.map((item: any) => item.category);
        const filteredCounts = filteredData.map((item: any) => item.count);

        console.log('Filtered Categories:', filteredCategories);
        console.log('Filtered TotalCategoryCounts:', filteredCounts);


        /* SAFETY FOR APEX */
        if (!this.categories.length) {
          this.categories = [];
          this.totalCategoryCounts = [];
        }

        console.log('Filtered Categories:', this.categories);
        console.log('Filtered TotalCategoryCounts:', this.totalCategoryCounts);

        this.getChangeCountEvent();
        this.calculateFaultCost();

        // console.log(
        //   'openCount',
        //   this.openCount,
        //   'inprogressCount',
        //   this.inprogressCount,
        //   'closedCount',
        //   this.closedCount
        // );
        console.log(
          'Counts Closed',
          this.yearCloseCount,
          this.monthCloseCount,
          this.weekCloseCount
        );
        this.closedCount = Math.abs(this.closedCount);
        this.isLoading = false;
        console.log('issueData updated', this.issueProgressData);
      });
  }


  // getChangeCountEvent() { // issueProgressData data change to this.vehicleIssueEntryTotal
  //   this.yearCount = new Array(12).fill(0);
  //   this.monthCount = new Array(5).fill(0);
  //   this.weekCount = new Array(7).fill(0);
  //   if (this.issueProgressData && this.issueProgressData?.length) {
  //     Promise.all(
  //       this.issueProgressData.map(async (data: any) => {
  //         if (this.startDate !== undefined && this.endDate !== undefined) {
  //           if (data && data.lastItem) {
  //             let reportDate: any = data.issue.dateReported.toDate();
  //             reportDate = new Date(reportDate);
  //             reportDate.setHours(0, 0, 0, 0);
  //             // this year count
  //             const currentYear = new Date().getFullYear();
  //             if (
  //               reportDate.getFullYear() === currentYear &&
  //               reportDate >= this.startDate &&
  //               reportDate <= this.endDate
  //             ) {
  //               const currentMonth = reportDate.getMonth();
  //               this.yearCount[currentMonth]++;
  //             }
  //             // this month count
  //             const currentMonth = new Date().getMonth();
  //             if (
  //               reportDate.getFullYear() === currentYear &&
  //               reportDate.getMonth() === currentMonth &&
  //               reportDate >= this.startDate &&
  //               reportDate <= this.endDate
  //             ) {
  //               const weekOfMonth = Math.floor(reportDate.getDate() / 7);
  //               this.monthCount[weekOfMonth]++;
  //             }
  //             // this week count
  //             const currentWeekStartDate = new Date();
  //             currentWeekStartDate.setDate(
  //               currentWeekStartDate.getDate() - currentWeekStartDate.getDay()
  //             );
  //             const currentWeekEndDate = new Date(currentWeekStartDate);
  //             currentWeekEndDate.setDate(currentWeekStartDate.getDate() + 6);
  //             if (
  //               reportDate.getFullYear() === currentYear &&
  //               reportDate >= currentWeekStartDate &&
  //               reportDate <= currentWeekEndDate
  //             ) {
  //               const dayOfWeek = reportDate.getDay();
  //               this.weekCount[dayOfWeek]++;
  //             }
  //           }
  //         }
  //       })
  //     );
  //   }
  //   console.log('Counts', this.yearCount, this.monthCount, this.weekCount);
  // }


  //this is working code but year month and week is not dynamic  *********************8
  // getChangeCountEvent() { // issueProgressData data change to this.vehicleIssueEntryTotal
  //   this.yearCount = new Array(12).fill(0);
  //   this.monthCount = new Array(5).fill(0);
  //   this.weekCount = new Array(7).fill(0);
  //   if (this.vehicleIssueEntryTotal && this.vehicleIssueEntryTotal?.length) {
  //     Promise.all(
  //       this.vehicleIssueEntryTotal.map(async (data: any) => {
  //         if (this.startDate !== undefined && this.endDate !== undefined) {
  //           if (data) {
  //             let reportDate: any = data?.dateReported.toDate();
  //             reportDate = new Date(reportDate);
  //             reportDate.setHours(0, 0, 0, 0);
  //             // this year count
  //             const currentYear = new Date().getFullYear();
  //             if (
  //               reportDate.getFullYear() === currentYear &&
  //               reportDate >= this.startDate &&
  //               reportDate <= this.endDate
  //             ) {
  //               const currentMonth = reportDate.getMonth();
  //               this.yearCount[currentMonth]++;
  //             }
  //             // this month count
  //             const currentMonth = new Date().getMonth();
  //             if (
  //               reportDate.getFullYear() === currentYear &&
  //               reportDate.getMonth() === currentMonth &&
  //               reportDate >= this.startDate &&
  //               reportDate <= this.endDate
  //             ) {
  //               const weekOfMonth = Math.floor(reportDate.getDate() / 7);
  //               this.monthCount[weekOfMonth]++;
  //             }
  //             // this week count
  //             const currentWeekStartDate = new Date();
  //             currentWeekStartDate.setDate(
  //               currentWeekStartDate.getDate() - currentWeekStartDate.getDay()
  //             );
  //             const currentWeekEndDate = new Date(currentWeekStartDate);
  //             currentWeekEndDate.setDate(currentWeekStartDate.getDate() + 6);
  //             if (
  //               reportDate.getFullYear() === currentYear &&
  //               reportDate >= currentWeekStartDate &&
  //               reportDate <= currentWeekEndDate
  //             ) {
  //               const dayOfWeek = reportDate.getDay();
  //               this.weekCount[dayOfWeek]++;
  //             }
  //           }
  //         }
  //       })
  //     );
  //   }
  //   console.log('Counts', this.yearCount, this.monthCount, this.weekCount);
  // }


  //this year is dynamic

  getChangeCountEvent() {
    this.categoriesYear = this.getMonthDifference(this.startDate, this.endDate);
    console.log("Generated Months:", this.categoriesYear);

    if (!Array.isArray(this.categoriesYear)) {
      this.categoriesYear = [];
    }

    this.yearCount = new Array(this.categoriesYear.length).fill(0);


    if (this.vehicleIssueEntryTotal && this.vehicleIssueEntryTotal?.length) {
      Promise.all(
        this.vehicleIssueEntryTotal.map(async (data: any) => {
          if (this?.startDate !== undefined && this?.endDate !== undefined) {
            if (data) {
              let reportDate: any = this.parseDateSafe(data?.dateReported);
              if (!reportDate) return;
              if (reportDate >= this.startDate && reportDate <= this.endDate && data?.selectedVehicle) {
                const startMonth = new Date(this.startDate)?.getMonth();
                const reportMonth = reportDate?.getMonth();

                // Calculate the correct index in categoriesYear
                const monthIndex = (reportMonth >= startMonth)
                  ? reportMonth - startMonth
                  : 12 - startMonth + reportMonth;

                if (monthIndex >= 0 && monthIndex < this.yearCount.length) {
                  this.yearCount[monthIndex]++;
                }
              }
            }
          }
        })
      );
    }

    console.log('Counts', this.yearCount);
  }



  getClosedCountEvent(date: any) {
    if (!date || typeof date !== 'string') return;

    const parts = date.split('/');
    if (parts.length !== 3) return;

    const dateStr = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
    const closedDate = new Date(`${dateStr}T00:00:00`);
    closedDate.setHours(0, 0, 0, 0);

    if (closedDate >= this.startDate && closedDate <= this.endDate) {
      const startMonth = new Date(this.startDate).getMonth();
      const reportMonth = closedDate.getMonth();

      const monthIndex =
        reportMonth >= startMonth
          ? reportMonth - startMonth
          : 12 - startMonth + reportMonth;

      if (monthIndex >= 0 && monthIndex < this.yearCloseCount.length) {
        this.yearCloseCount[monthIndex]++;
      }
    }
  }

  // getClosedCountEvent(date: any) {
  //   console.log("getClosedCountEvent", date);
  //   const dateStr = `${date.split('/')[2]}-${`0${date.split('/')[1]}`.slice(
  //     -2
  //   )}-${`0${date.split('/')[0]}`.slice(-2)}`;
  //   console.log("dateStr", dateStr);
  //   date = new Date(`${dateStr}T00:00:00`);
  //   // date = new Date(date);
  //   date.setHours(0, 0, 0, 0);
  //   console.log('date', date);
  //   // this year count
  //   const currentYear = new Date().getFullYear();
  //   if (
  //     date.getFullYear() === currentYear &&
  //     date >= this.startDate &&
  //     date <= this.endDate
  //   ) {
  //     const currentMonth = date.getMonth();
  //     this.yearCloseCount[currentMonth]--;//change previous count negative store value to now storing postive value count
  //   }

  // // this month count
  // const currentMonth = new Date().getMonth();
  // if (
  //   date.getFullYear() === currentYear &&
  //   date.getMonth() === currentMonth &&
  //   date >= this.startDate &&
  //   date <= this.endDate
  // ) {
  //   const weekOfMonth = Math.floor(date.getDate() / 7);
  //   this.monthCloseCount[weekOfMonth]--;
  // }

  // // this week count
  // const currentWeekStartDate = new Date();
  // currentWeekStartDate.setDate(
  //   currentWeekStartDate.getDate() - currentWeekStartDate.getDay()
  // );
  // const currentWeekEndDate = new Date(currentWeekStartDate);
  // currentWeekEndDate.setDate(currentWeekStartDate.getDate() + 6);
  // if (
  //   date.getFullYear() === currentYear &&
  //   date >= currentWeekStartDate &&
  //   date <= currentWeekEndDate
  // ) {
  //   const dayOfWeek = date.getDay();
  //   this.weekCloseCount[dayOfWeek]--;
  // }
  // } 

  // getAvgResolutionTime(data: any) {
  //   let reportDate: any = data?.issue?.dateReported.toDate();
  //   reportDate = new Date(reportDate);
  //   reportDate.setHours(0, 0, 0, 0);

  //   let closeDate: any = data.lastItem.label.split(' - ')[1];
  //   const dateStr = `${closeDate.split('/')[2]}-${`0${
  //     closeDate.split('/')[1]
  //   }`.slice(-2)}-${`0${closeDate.split('/')[0]}`.slice(-2)}`;
  //   closeDate = new Date(`${dateStr}T00:00:00`);
  //   closeDate.setHours(0, 0, 0, 0);

  //   if (
  //     reportDate >= this.startDate &&
  //     reportDate <= this.endDate &&
  //     closeDate >= this.startDate &&
  //     closeDate <= this.endDate
  //   ) {
  //     this.resolutionCount++;
  //     this.resolutionAvgCount += Math.ceil(
  //       (closeDate.getTime() - reportDate.getTime()) / (1000 * 60 * 60 * 24)
  //     );
  //   }
  // }

  getAvgResolutionTime(data: any) {
    let reportDate: any = data?.dateReported?.toDate?.();
    if (!reportDate) return;

    reportDate = new Date(reportDate);
    reportDate.setHours(0, 0, 0, 0);

    if (!Array.isArray(this.issueProgressData)) return;

    const dateOfIssueProgressData = this.issueProgressData.find(
      (x: any) => x?.issueId === data?.id
    );

    const label = dateOfIssueProgressData?.lastItem?.label;
    if (!label || !label.includes(' - ')) return;

    const closeDateStr = label.split(' - ')[1];
    if (!closeDateStr) return;

    const parts = closeDateStr.split('/');
    if (parts.length !== 3) return;

    const dateStr = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
    const closeDate = new Date(`${dateStr}T00:00:00`);
    closeDate.setHours(0, 0, 0, 0);

    if (
      reportDate >= this.startDate &&
      reportDate <= this.endDate &&
      closeDate >= this.startDate &&
      closeDate <= this.endDate
    ) {
      this.resolutionCount++;
      this.resolutionAvgCount += Math.ceil(
        (closeDate.getTime() - reportDate.getTime()) /
        (1000 * 60 * 60 * 24)
      );
    }
  }




  getMonthDifference(startDate: any, endDate: any): string[] {
    const start = new Date(startDate);
    const end = new Date(endDate);

    // Normalize both dates to 1st of month
    start.setDate(1);
    start.setHours(0, 0, 0, 0);

    end.setDate(1);
    end.setHours(0, 0, 0, 0);

    const months: string[] = [];
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    const maxMonths = 12;

    while (start.getTime() <= end.getTime() && months.length < maxMonths) {
      months.push(monthNames[start.getMonth()]);
      start.setMonth(start.getMonth() + 1);
    }


    return months;
  }
  calculateFaultCost() {

    this.faultYearLabourCost = new Array(this.categoriesYear.length).fill(0);
    this.faultYearPartCost = new Array(this.categoriesYear.length).fill(0);

    const startDateOnly = new Date(this.startDate);
    const endDateOnly = new Date(this.endDate);

    startDateOnly.setHours(0, 0, 0, 0);
    endDateOnly.setHours(23, 59, 59, 999);

    (this.vehicleIssueEntryTotal || []).forEach((fault: any) => {

      console.log("CHECKING FAULT:", fault.refId);

      const status = (fault?.faultStatus || '').trim().toLowerCase();

      if (status !== 'resolved' && status !== 'closed') {
        console.log("❌ SKIPPED STATUS:", fault.refId);
        return;
      }

      const faultDate =
        this.parseDateSafe(fault?.dateReported) ||
        this.parseDateSafe(fault?.refDate);

      if (!faultDate) {
        console.log("❌ NO FAULT DATE:", fault.refId);
        return;
      }

      if (!(faultDate >= startDateOnly && faultDate <= endDateOnly)) {
        console.log("❌ FAULT DATE OUTSIDE RANGE:", fault.refId, faultDate);
        return;
      }

      const diffMonths =
        (faultDate.getFullYear() - this.startDate.getFullYear()) * 12 +
        (faultDate.getMonth() - this.startDate.getMonth());

      const monthIndex = diffMonths;

      if (monthIndex < 0 || monthIndex >= this.categoriesYear.length) {
        return;
      }

      let labourTotal = 0;
      let partTotal = 0;

      //------------------------------------------------
      // FIND ALL SERVICES FOR THIS VEHICLE
      //------------------------------------------------

      const vehicleId = fault?.selectedVehicle;

      const relatedServices =
        (this.maintenanceServiceEntryData || []).filter(
          (s: any) => s.selectedVehicle === vehicleId
        );

      relatedServices.forEach((service: any) => {

        const serviceDate = this.parseDateSafe(service?.serviceDate);

        if (!serviceDate) return;

        if (!(serviceDate >= startDateOnly && serviceDate <= endDateOnly)) {
          return;
        }

        (service.serviceList || []).forEach((listItem: any) => {

          (listItem.selectedObjs || []).forEach((item: any) => {

            if (
              String(item?.issueId).trim() === String(fault?.id).trim() ||
              String(item?.issueId).trim() === String(fault?.refId).trim() ||
              String(item?.itemName).trim() === String(fault?.faultType).trim()
            ) {

              const labour =
                Number(item?.labour) ||
                Number(item?.totalLabourRate) || 0;

              const part =
                Number(item?.parts) ||
                Number(item?.totalPartRate) || 0;

              labourTotal += labour;
              partTotal += part;

              console.log(
                "✅ COUNTED SERVICE:",
                service.refId,
                labour,
                part
              );

            }

          });

        });

      });

      //------------------------------------------------
      // ADD COST
      //------------------------------------------------

      this.faultYearLabourCost[monthIndex] += labourTotal;
      this.faultYearPartCost[monthIndex] += partTotal;

    });

    this.totalFaultLabourCost =
      this.faultYearLabourCost.reduce((a, b) => a + b, 0);

    this.totalFaultPartCost =
      this.faultYearPartCost.reduce((a, b) => a + b, 0);

    console.log("TOTAL LABOUR:", this.totalFaultLabourCost);
    console.log("TOTAL PART:", this.totalFaultPartCost);

  }
  // getAllStatus() {
  //   // let lastItem: any;
  //   // console.log('startDate', this.startDate, this.endDate);
  //   this.openCount = 0;
  //   this.inprogressCount = 0;
  //   this.closedCount = 0;
  //   // if (
  //   //   this.issueProgressData.length > 0 &&
  //   //   // eslint-disable-next-line no-prototype-builtins
  //   //   this.issueProgressData[this.issueProgressData.length - 1].hasOwnProperty(
  //   //     'lastItem'
  //   //   )
  //   // ) {
  //   //   // Remove the last element
  //   //   this.issueProgressData.pop();
  //   // }

  //   // this.issueProgressData.forEach((obj: any) => {
  //   //   // eslint-disable-next-line no-prototype-builtins
  //   //   if (obj.hasOwnProperty('lastItem')) {
  //   //     delete obj.lastItem;
  //   //   }
  //   // });

  //   if (this.startDate !== undefined && this.endDate !== undefined) {
  //     this.issueProgressData.forEach((issueData: any) => {
  //       issueData?.progress.forEach(async (issue: any) => {
  //         const givenDate: any = issue.label.split(' - ')[1];
  //         const startDateParts: any = this.formatDate(this.startDate).split(
  //           '/'
  //         );
  //         const startDate: any = new Date(
  //           startDateParts[2],
  //           startDateParts[1] - 1,
  //           startDateParts[0]
  //         );
  //         const endDateParts: any = this.formatDate(this.endDate).split('/');
  //         const endDate: any = new Date(
  //           endDateParts[2],
  //           endDateParts[1] - 1,
  //           endDateParts[0]
  //         );
  //         const givenDateParts = givenDate.split('/');
  //         const givenDates: any = new Date(
  //           givenDateParts[2],
  //           givenDateParts[1] - 1,
  //           givenDateParts[0]
  //         );
  //         // console.log('givenDates', givenDates, startDate, endDate);
  //         if (givenDates >= startDate && givenDates <= endDate) {
  //           const differenceInDays1 = Math.round(
  //             (givenDates - startDate) / (1000 * 60 * 60 * 24)
  //           );
  //           const differenceInDays2 = Math.round(
  //             (givenDates - endDate) / (1000 * 60 * 60 * 24)
  //           );
  //           const differenceInDays3 = Math.round(
  //             (endDate - startDate) / (1000 * 60 * 60 * 24)
  //           );
  //           issueData.lastItem = await issue;
  //         }
  //       });
  //     });
  //   }
  //   this.issueProgressData.forEach(async (data: any) => {
  //     let tempLabel;
  //     if (this.startDate !== undefined && this.endDate !== undefined) {
  //       if (data && data?.lastItem) {
  //         tempLabel = data?.lastItem?.label;
  //       } else tempLabel = '';
  //     } else {
  //       tempLabel = data && data.progress[data.progress.length - 1].label;
  //     }
  //     console.log('tempLabel', tempLabel);
  //     const label = tempLabel.split(' - ')[0];
  //     if (label.includes('Open')) {
  //       await this.openCount++;
  //     } else if (label.includes('Assign') || label.includes('Awaiting')) {
  //       await this.inprogressCount++;
  //     } else if (label.includes('Closed') || label.includes('Resolved')) {
  //       await this.closedCount++;
  //     }
  //   });
  //   console.log(
  //     'openCount',
  //     this.openCount,
  //     'inprogressCount',
  //     this.inprogressCount,
  //     'closedCount',
  //     this.closedCount
  //   );
  //   console.log('issueData updated', this.issueProgressData);

  //   // const label = data && data[data.length - 1].label;
  //   // console.log('label', label);
  //   // // if dates not selected
  //   // if (label.includes('Open')) {
  //   //   this.openCount++;
  //   // } else if (label.includes('Assign') || label.includes('Awaiting')) {
  //   //   this.inprogressCount++;
  //   // } else if (label.includes('Closed') || label.includes('Resolved')) {
  //   //   this.closedCount++;
  //   // }

  //   // let filtered;
  //   // this.issueProgressData.forEach((issueData: any) => {
  //   //   const progress = issueData.progress;

  //   //   // Filter progress entries based on start and end dates
  //   //   const filteredProgress = progress.filter((entry: any) => {
  //   //     const labelDate = entry.label.split(' - ')[1];
  //   //     console.log('labelDate', labelDate);
  //   //     const entryDate = new Date(labelDate);
  //   //     return entryDate >= this.startDate && entryDate <= this.endDate;
  //   //   });

  //   //   console.log('filteredProgress', filteredProgress);
  //   //   // Extract the last status for each period
  //   //   const lastStatus =
  //   //     filteredProgress.length > 0
  //   //       ? filteredProgress[filteredProgress.length - 1]
  //   //       : null;

  //   //   // Output formatted result
  //   //   if (lastStatus) {
  //   //     console.log('lastStatus', lastStatus);
  //   //     const labelDate = lastStatus.label.split(' - ')[1];
  //   //     const formattedDate = this.formatsDate(new Date(labelDate));
  //   //     console.log(`${formattedDate}: ${lastStatus.label}`);
  //   //   }
  //   // });

  //   // this.issueProgressData.map((x: any) => {
  //   // const data = x.progress;
  //   // if dates selected
  //   // this.issueProgressData.map(async (x: any) => {
  //   //   if (this.startDate && this.endDate) {
  //   //     x.progress.map(async (y: any) => {
  //   //       const labelDate = y.label.split(' - ')[1];
  //   //       console.log('y -? labelDate', labelDate);
  //   //       const label = y.label.split(' - ')[0];
  //   //       const labelDateAsDate = new Date(labelDate);
  //   //       console.log(
  //   //         'labelDate...',
  //   //         y,
  //   //         labelDateAsDate,
  //   //         new Date(this.startDate),
  //   //         new Date(this.endDate),
  //   //         labelDateAsDate >= new Date(this.startDate)
  //   //       );
  //   //       if (
  //   //         labelDateAsDate >= new Date(this.startDate) &&
  //   //         labelDateAsDate <= new Date(this.endDate)
  //   //       ) {
  //   //         console.log('ddddddddddd', labelDateAsDate);
  //   //         // console.log(
  //   //         //   'labelDate',
  //   //         //   labelDate,
  //   //         //   labelDateAsDate >= new Date(this.startDate),
  //   //         //   labelDateAsDate <= new Date(this.endDate)
  //   //         // );
  //   //         // if (label.includes('Open')) {
  //   //         //   this.openCount++;
  //   //         //   return;
  //   //         // } else if (label.includes('Assign') || label.includes('Awaiting')) {
  //   //         //   this.inprogressCount++;
  //   //         //   return;
  //   //         // } else if (label.includes('Closed') || label.includes('Resolved')) {
  //   //         //   this.closedCount++;
  //   //         //   return;
  //   //         // } else {
  //   //         //   return;
  //   //         // }
  //   //       }
  //   //     });
  //   //     // x.progress.map((y: any) => {
  //   //     //   const labelDate = y.label.split(' - ')[1];
  //   //     //   return labelDate >= this.formatDate(this.startDate);
  //   //     // });
  //   //   }
  //   // });

  //   // return filteredData;

  //   // if (this.startDate && this.endDate) {
  //   //   // data = x.progress.filter((y: any) => {

  //   //   // });
  //   //   // const filteredProgress = x.map((issue: any) => {
  //   //   filtered = x.progress.filter(async (progress: any) => {
  //   //     const labelDate = progress.label.split(' - ')[1];
  //   //     console.log(
  //   //       'progress',
  //   //       progress,
  //   //       labelDate,
  //   //       this.formatDate(this.endDate),
  //   //       this.formatDate(this.startDate),
  //   //       'greater',
  //   //       labelDate >= this.formatDate(this.startDate)
  //   //     );
  //   //     if (labelDate >= this.formatDate(this.startDate)) {
  //   //       return await x;
  //   //     }
  //   //   });
  //   // }

  //   // const label = data && data[data.length - 1].label;
  //   // console.log('label', label);
  //   // // if dates not selected
  //   // if (label.includes('Open')) {
  //   //   this.openCount++;
  //   // } else if (label.includes('Assign') || label.includes('Awaiting')) {
  //   //   this.inprogressCount++;
  //   // } else if (label.includes('Closed') || label.includes('Resolved')) {
  //   //   this.closedCount++;
  //   // }

  //   // });
  //   // console.log('fi', filtered);
  //   // console.log(
  //   //   'openCount',
  //   //   this.openCount,
  //   //   this.closedCount,
  //   //   this.inprogressCount
  //   // );
  // }

  /** High-severity faults as % of all severity-classified faults in the selected range */
  get highSeveritySharePct(): number {
    const t = this.lowSeverity + this.mediumSeverity + this.highSeverity;
    if (!t) return 0;
    return Math.round((this.highSeverity / t) * 1000) / 10;
  }

  /** Resolved/closed faults as % of status counts in the selected range */
  get closedFaultsSharePct(): number {
    const t = this.openCount + this.inprogressCount + this.closedCount;
    if (!t) return 0;
    return Math.round((this.closedCount / t) * 1000) / 10;
  }

  /** Mean calendar days from report to closure (range-filtered) */
  get avgResolutionDays(): number {
    if (!this.resolutionCount) return 0;
    return Math.round((this.resolutionAvgCount / this.resolutionCount) * 10) / 10;
  }

  ngOnDestroy() {
    if (this.issueProgressSub) {
      this.issueProgressSub.unsubscribe();
    }
  }

}
