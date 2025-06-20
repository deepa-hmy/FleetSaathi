//Common Imports
import { ChangeDetectorRef, Component } from '@angular/core';
import {
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { ScrollStrategy, ScrollStrategyOptions } from '@angular/cdk/overlay';
import { Subject, take, takeUntil } from 'rxjs';
import * as moment from 'moment';

//Module Imports
import { DocumentRenewalFormComponent } from './document-renewal-form/document-renewal-form.component';
import { DocumentService } from './document.service';
import { VehicleRegisterService } from '../vehicle-register/vehicle-register.service';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { DocumentSchedule } from 'src/app/shared/interfaces/document-schedule';
import { DocumentRenewalModel } from 'src/app/shared/interfaces/document-renewal-model';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { RolesBasedAuthorization } from 'src/app/shared/interfaces/roles-based-auth';
import { AuthService } from 'src/app/shared/services/auth.service';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { DocumentScheduleService } from '../document-schedule/document-schedule.service';
import { DocumentMasterService } from '../document-master/document-master.service';
import { BackendService } from 'src/app/shared/services/backend.service';

@Component({
  selector: 'app-document',
  templateUrl: './document.component.html',
  styleUrls: ['./document.component.scss']
})
export class DocumentComponent {
  scrollStrategy: ScrollStrategy;
  accessRoles: RolesBasedAuthorization;
  destroy$: Subject<boolean> = new Subject<boolean>();

  allVehicles: any[] = [];
  tempVehicleList: VehicleMaster[] = [];
  // userVehicles: DocumentData[] = []
  selectedVehicle: any[] = [];

  documentTypes: any[] = [];
  tempDocumentTypes: any[] = [];
  selectedTypes: any[] = [];

  allDocumentRenewalData: DocumentRenewalModel[] = [];
  filterDocumentRenewalData: any = [];
  renewalDocumentCardInfo: any = [];
  documentTypeData: any = [];

  allDocumentScheduleData: DocumentSchedule[] = [];
  filterDocumentScheduleData: any = [];
  filterDocumentScheduleDataForExpired: any = [];
  DocumentRenewalData: any = [];
  documentCardInfo: DocumentCardInfo[] = [];
  searchValue: string = '';

  // Card Filter
  timePeriodsExpired = ['All', 'Last Week', 'Last Month', 'Last Quater'];
  timePeriodsUpcomingDue = ['Next Week', 'Next Month', 'Next Quater'];
  timePeriodsCompleted = ['Last Week', 'Last Month', 'Last Quater'];
  selectedPeriodExpired = 'All';
  selectedPeriodUpcomingDue = 'Next Month';
  selectedPeriodCompleted = 'Last Month';
  filteredRenewalDocumentsLength: number = 0;
  documentMasterData: import("@angular/fire/firestore").DocumentData[];
  vehicleMake: any[] = [];
  vehicleModel: any[] = [];

  constructor(
    public dialog: MatDialog,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public createFormDialogRef: MatDialogRef<DocumentRenewalFormComponent>,
    public documentService: DocumentService,
    public vehicleService: VehicleRegisterService,
    private cdRef: ChangeDetectorRef,
    private authService: AuthService,
    private rolesBasedAuthService: RolesBasedAuthService,
    private documentScheduleService: DocumentScheduleService,
    private documentMasterService: DocumentMasterService,
    private backendService: BackendService,
  ) {

    this.getAccessRoles();
    this.documentMasterService.getAllDocumentTypes().subscribe(data => {
      this.documentTypeData = data;
    })

    this.vehicleService.vehicleMakes().subscribe((data: any) => {
      this.vehicleMake = data
    })
    this.vehicleService.vehicleModels().subscribe((data: any) => {
      this.vehicleModel = data
    })
    this.scrollStrategy = this.scrollStrategyOptions.noop();

    // this.backendService.getAllVehicleMasterOfLoggedInUser().subscribe((data) => {
    //   console.log("this.userVehicles", data);
    //   this.userVehicles = data
    // })

    this.documentService
      .getVehicles()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {

          res.forEach((item: any) => {
            const makeData = this.vehicleMake.find((make: any) => make.id === item.makeListId);
            item['make'] = makeData ? makeData.value : null;

            const modelData = this.vehicleModel.find((model: any) => model.id === item.modelListId);
            item['model'] = modelData ? modelData.value : null;
          });

          this.allVehicles = res;
          console.log("this.allVehicles123", res);

          this.findVehicle(null);
          this.findType(null);
          this.documentService.getAllDocumentSchedules().subscribe(DocumentScheduleInfo => {
            console.log("DocumentScheduleInfo", DocumentScheduleInfo);
            this.allDocumentScheduleData = DocumentScheduleInfo;
            // this.documentService.getAllDocumentRenewals().subscribe(DocumentRenewalInfo => {
            //   this.allDocumentRenewalData = DocumentRenewalInfo;
            //   console.log("allDocumentRenewalData", this.allDocumentRenewalData);
            this.processData();
            // });
          });
        },
      });

    this.documentService.getAllDocumentRenewals().subscribe(DocumentRenewalInfo => {
      this.DocumentRenewalData = DocumentRenewalInfo;
      console.log("DocumentRenewalData", this.DocumentRenewalData);

      this.documentMasterService.getAllDocumentTypes().subscribe((data) => {
        this.documentTypes = data
        this.tempDocumentTypes = data
        console.log("documentTypes", data);
        // this.storeValueToIdInDocument('type', data, this.DocumentRenewalData, 'documentRenewal')
      })

      // this.allDocumentRenewalData = DocumentRenewalInfo;
      if (this.DocumentRenewalData) {
        this.processDataRenewal()
      }
    });

    this.documentService.getAllDocumentMaster().subscribe(data => {
      console.log("documentMaster$", data);
      this.documentMasterData = data;
    })
  }


  ngOnInit(): void {
    // Nothing here
  }

  async getAccessRoles() {
    try {
      // console.log('Checking role auth for user id:', this.authService.userSubject.getValue()?.uid);
      const data: any = await this.rolesBasedAuthService.getRolesBasedAuthorization(
        this.authService.userSubject.getValue()?.uid as string,
        'Document',
        ''
      );

      // console.log("data",data);


      const flattenedArray = data.reduce((acc: any, obj: any) => {
        const newObj: any = {};
        for (const key in obj) {
          newObj[key] = obj[key] === true;
        }
        return { ...acc, ...newObj };
      }, {});

      // console.log("flattenedArray",flattenedArray);


      this.accessRoles = flattenedArray;
    } catch (error) {
      console.log('Error while fetching data:', error);
    }
  }

  openCreateUpdateFormDialog(enterAnimationDuration: string,
    exitAnimationDuration: string, action: string, document?: DocumentCardInfo | RenewalDocumentCardInfo, hasAuthortiyToUpdate: any = null, type: any = null
  ): void {
    if (action == 'create') {
      hasAuthortiyToUpdate = true;
    }
    console.log("hasAuthortiyToUpdate", hasAuthortiyToUpdate);

    console.log("document in parent", document);
    //open document renewal form form dialog
    //if mobile then open router link instead of dialog

    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    // dialogConfig.width = '90vw';
    // dialogConfig.height = '100vh';
    // dialogConfig.maxWidth = '90vw';
    // dialogConfig.maxHeight = '100vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: action,
      vehicleId: document?.vehicleId,
      docMasterId: document?.docMasterId,
      documentData: document?.documentData,
      hasAuthortiyToUpdate: hasAuthortiyToUpdate,
      type: type,
      documents: this.documentMasterData,
      documentTypes: this.documentTypeData,

    };

    const dialogRef = this.dialog.open(
      DocumentRenewalFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      this.cdRef.detectChanges();
      console.log(`DocumentRenewalFormComponent Dialog result: ${result}`);
    });
  }

  deleteRecord(documentData: any) {
    console.log("document", documentData);
    //show confirmation dialog
    const enterAnimationDuration = '225ms';
    const exitAnimationDuration = '225ms';
    const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '350px',
      enterAnimationDuration,
      exitAnimationDuration,
      data: {
        title: 'Are you sure?',
        message: 'Do you want to delete the record?',
        confirmButtonText: 'Yes',
        cancelButtonText: 'No',
      },
    });
    consfirmDialogRef.afterClosed().subscribe(result => {
      if (result) {
        console.log("result", result);

        this.documentService.deleteDocumentRenewal(documentData.documentData.id).then((success: any) => {
          if (success) {
            this.documentService.getDocumentRenewalByVehicleIdAndDocumentMasterIdWithReceiptDate(documentData.vehicleId, documentData.docMasterId, documentData.documentData.receiptDate).subscribe((data => {
              if (data.length > 0) {
                data.sort((a: any, b: any) => {
                  return b.receiptDate - a.receiptDate;
                });
                let previousReceiptData = data?.[0]
                console.log("sort previousReceiptData", previousReceiptData);
                this.documentService.getDocumentScheduleByVehicleIdAndDocumentMasterId(previousReceiptData?.vehicleId, previousReceiptData?.docMasterId).pipe(take(1)).subscribe(async (data: any) => {
                  let formValueData = data?.[0];
                  // Update the dataArray with new values
                  // const updatedDataArray = data.map(item => ({
                  //   ...item,
                  //   lastRenewal: previousReceiptData.validityPeriodFromDate,
                  //   nextRenewal: previousReceiptData.validityPeriodToDate
                  // }));

                  // const formValueData = updatedDataArray.reduce((accumulator: any, currentObject: any) => {
                  //   return { ...accumulator, ...currentObject };
                  // }, {});

                  formValueData['lastRenewed'] = previousReceiptData.validityPeriodFromDate;
                  formValueData['nextRenewal'] = previousReceiptData.validityPeriodToDate;

                  console.log('formValueData final Data', formValueData);

                  try {
                    const checkUpdate = await this.documentService.updateDocumentScheduleByVehicleIdAndDocumentMasterId(formValueData.id, formValueData);
                    console.log("checkUpdate--", checkUpdate);

                    // Assuming resetForm doesn't cause re-subscription
                  } catch (error) {
                    console.error("Update failed", error);
                  }

                })

              }
              else {
                console.log("documentData.id", documentData.documentData.id);
                this.documentService.deleteDocumentSchedule(documentData).then((sucess: any) => {
                  // this.documentScheduleService.deleteDocumentSchedule(documentData.docMasterId)
                  console.log(success)
                })
              }

            }))

          }
        })




      }
    });
  }

  // getFilteredDocuments(documentCardInfo: DocumentCardInfo[], documentListtype: string, selectedPeriod: string) {
  //   // console.log("documentCardInfo",documentCardInfo);
  //   // console.log("documentListtype",documentListtype);
  //   // console.log("selectedPeriod",selectedPeriod);

  //   let periodStart = moment().format('YYYY-MM-DD');
  //   if (documentListtype === 'EXPIRED') {
  //     switch (selectedPeriod) {
  //       case 'All':
  //         return documentCardInfo.filter(x => moment(x.dueDate).add(1, 'days').isSameOrBefore(moment().format('YYYY-MM-DD')))
  //           .sort((a, b) => {
  //             if (moment(a.dueDate).isAfter(b.dueDate)) {
  //               return 1;
  //             }
  //             if (moment(a.dueDate).isBefore(b.dueDate)) {
  //               return -1;
  //             }
  //             return 0;
  //           });
  //         break;
  //       case 'Last Week':
  //         periodStart = moment().subtract(1, 'week').format('YYYY-MM-DD');
  //         break;
  //       case 'Last Month':
  //         periodStart = moment().subtract(1, 'month').format('YYYY-MM-DD');
  //         break;
  //       case 'Last Quater':
  //         periodStart = moment().subtract(3, 'months').format('YYYY-MM-DD');
  //         break;
  //       default:
  //         periodStart = moment().subtract(1, 'month').format('YYYY-MM-DD');
  //     }
  //     return documentCardInfo.filter(x => moment(x.dueDate).isSameOrBefore(moment().format('YYYY-MM-DD'))
  //       && moment(x.dueDate).isSameOrAfter(periodStart))
  //       .sort((a, b) => {
  //         if (moment(a.dueDate).isAfter(b.dueDate)) {
  //           return 1;
  //         }
  //         if (moment(a.dueDate).isBefore(b.dueDate)) {
  //           return -1;
  //         }
  //         return 0;
  //       });
  //   }
  //   else {
  //     // Define period end based on selectedPeriod    
  //     switch (selectedPeriod) {
  //       case 'Next Week':
  //         periodStart = moment().add(1, 'week').endOf('week').format('YYYY-MM-DD');
  //         break;
  //       case 'Next Month':
  //         periodStart = moment().add(1, 'month').endOf('month').format('YYYY-MM-DD');
  //         break;
  //       case 'Next Quarter':
  //         periodStart = moment().add(3, 'months').endOf('month').format('YYYY-MM-DD');
  //         break;
  //       default:
  //         periodStart = moment().add(1, 'month').endOf('month').format('YYYY-MM-DD');
  //     }

  //     // Filter data from current date to periodStart
  //     const filteredData = documentCardInfo.filter(x =>
  //       moment(x.dueDate).isSameOrAfter(moment().startOf('day'), 'day') && // From today onwards
  //       moment(x.dueDate).isSameOrBefore(periodStart, 'day') // Up to the period end
  //     ).sort((a, b) => moment(a.dueDate).diff(moment(b.dueDate))); // Sort by dueDate (ascending)

  //     // console.log("Filtered Data:", filteredData);
  //     return filteredData;
  //   }

  //   //  else {
  //   //   switch (selectedPeriod) {
  //   //     case 'Next Week':
  //   //       periodStart = moment().add(1, 'week').format('YYYY-MM-DD');
  //   //       break;
  //   //     case 'Next Month':
  //   //       periodStart = moment().add(1, 'month').format('YYYY-MM-DD');
  //   //       break;
  //   //     case 'Next Quater':
  //   //       periodStart = moment().add(3, 'months').format('YYYY-MM-DD');
  //   //       break;
  //   //     default:
  //   //       periodStart = moment().add(1, 'month').format('YYYY-MM-DD');
  //   //   }
  //   //   let filteredData = documentCardInfo.filter(x => moment(x.dueDate).isSameOrAfter(moment().format('YYYY-MM-DD'))
  //   //     && moment(x.dueDate).isSameOrBefore(periodStart))
  //   //     .sort((a, b) => {
  //   //       if (moment(a.dueDate).isAfter(b.dueDate)) {
  //   //         return 1;
  //   //       }
  //   //       if (moment(a.dueDate).isBefore(b.dueDate)) {
  //   //         return -1;
  //   //       }
  //   //       return 0;
  //   //     });
  //   //     console.log("filteredData",filteredData);
  //   //     return filteredData;
  //   // }
  // }



  getFilteredDocuments(selectedPeriod: string, documentListtype: string) {
    console.log("this.documentCardInfo", this.documentCardInfo);
    console.log("selectedPeriod", selectedPeriod);

    const currentDate = new Date();
    const futureDate = new Date();
    const pastDate = new Date();

    if (documentListtype === 'PENDING') {

      // Determine the periodStart based on the selected period
      switch (selectedPeriod) {
        case 'Next Week':
          futureDate.setDate(currentDate.getDate() + 7);
          break;
        case 'Next Month':
          futureDate.setDate(currentDate.getDate() + 30);
          break;
        case 'Next Quater':
          futureDate.setDate(currentDate.getDate() + 90);
          break;
        default:
          futureDate.setDate(currentDate.getDate() + 30);
      }


      this.filterDocumentScheduleData = this.documentCardInfo.filter((x: any) => {
        const nextRenewal = x?.dueDate instanceof Timestamp ? x?.dueDate?.toDate() : x?.dueDate;
        const nextRenewalOnly = new Date(nextRenewal?.setHours(0, 0, 0, 0));
        const currentDateOnly = new Date(currentDate?.setHours(0, 0, 0, 0));
        console.log("currentDateOnly", currentDateOnly)
        console.log("futureDate", futureDate)
        return nextRenewalOnly && nextRenewalOnly >= currentDateOnly && nextRenewal <= futureDate;
      })
        .sort((a: any, b: any) => {
          const dateA = a.dueDate instanceof Timestamp ? a?.dueDate?.toDate() : a?.dueDate;
          const dateB = b.dueDate instanceof Timestamp ? b?.dueDate?.toDate() : b?.dueDate;
          // Sort by receiptDate in descending order
          if (dateA > dateB) {
            return -1;
          }
          if (dateA < dateB) {
            return 1;
          }
          return 0;
        });

      console.log("filterDocumentScheduleData", this.filterDocumentScheduleData);
      this.filteredRenewalDocumentsLength = this.filterDocumentRenewalData.length;
      return this.filterDocumentScheduleData;
    }

    else {
      switch (selectedPeriod) {
        case 'Last Week':
          pastDate.setDate(currentDate.getDate() - 7);
          break;
        case 'Last Month':
          pastDate.setDate(currentDate.getDate() - 30);
          break;
        case 'Last Quater':
          pastDate.setDate(currentDate.getDate() - 90);
          break;
        default:
          this.filterDocumentScheduleDataForExpired = this.documentCardInfo.filter((x: any) => {
            const nextRenewal = x?.dueDate instanceof Timestamp ? x?.dueDate?.toDate() : x?.dueDate;
            const nextRenewalOnly = new Date(nextRenewal?.setHours(0, 0, 0, 0));
            const currentDateOnly = new Date(currentDate?.setHours(0, 0, 0, 0));
            return nextRenewalOnly && nextRenewalOnly <= currentDateOnly;
          })
          this.filteredRenewalDocumentsLength = this.filterDocumentRenewalData.length;
          return;
        // pastDate.setDate(currentDate.getDate() - 30);
      }

      console.log("pastDate", pastDate)
      console.log("currentDate", currentDate)

      this.filterDocumentScheduleDataForExpired = this.documentCardInfo.filter((x: any) => {
        const nextRenewal = x?.dueDate instanceof Timestamp ? x?.dueDate?.toDate() : x?.dueDate;
        const nextRenewalOnly = new Date(nextRenewal?.setHours(0, 0, 0, 0));
        const currentDateOnly = new Date(currentDate?.setHours(0, 0, 0, 0));
        console.log("currentDateOnly", currentDateOnly)
        console.log("currentDate", currentDate)
        return nextRenewalOnly && nextRenewalOnly <= currentDateOnly && nextRenewal >= pastDate;
      })

        .sort((a: any, b: any) => {
          const dateA = a.dueDate instanceof Timestamp ? a?.dueDate?.toDate() : a?.dueDate;
          const dateB = b.dueDate instanceof Timestamp ? b?.dueDate?.toDate() : b?.dueDate;
          // Sort by receiptDate in descending order
          if (dateA > dateB) {
            return -1;
          }
          if (dateA < dateB) {
            return 1;
          }
          return 0;
        });

      console.log("filterDocumentScheduleDataForExpired", this.filterDocumentScheduleDataForExpired);
      this.filteredRenewalDocumentsLength = this.filterDocumentRenewalData.length;
      return this.filterDocumentScheduleDataForExpired;
    }


    // if (documentListtype === 'PENDING') {
    //   let periodStart: Date;
    //   let periodEnd: Date;

    //   // Determine the periodStart and periodEnd based on the selected period
    //   switch (selectedPeriod) {
    //     case 'Next Week':
    //       // Get next Monday (start of next week)
    //       periodStart = new Date(currentDate);
    //       periodStart.setDate(currentDate.getDate() + (7 - currentDate.getDay()) + 1); // Next Monday
    //       periodStart.setHours(0, 0, 0, 0);

    //       // Get the following Sunday (end of next week)
    //       periodEnd = new Date(periodStart);
    //       periodEnd.setDate(periodStart.getDate() + 6); // Next Sunday
    //       periodEnd.setHours(23, 59, 59, 999);
    //       break;

    //     case 'Next Month':
    //       // Start of next month
    //       periodStart = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
    //       periodStart.setHours(0, 0, 0, 0);

    //       // End of next month
    //       periodEnd = new Date(periodStart.getFullYear(), periodStart.getMonth() + 1, 0);
    //       periodEnd.setHours(23, 59, 59, 999);
    //       break;

    //     case 'Next Quarter':
    //       const currentMonth = currentDate.getMonth();
    //       const nextQuarterStartMonth = Math.floor(currentMonth / 3) * 3 + 3; // Next quarter start month
    //       const nextQuarterYear = nextQuarterStartMonth >= 12 ? currentDate.getFullYear() + 1 : currentDate.getFullYear();

    //       // Start of next quarter
    //       periodStart = new Date(nextQuarterYear, nextQuarterStartMonth, 1);
    //       periodStart.setHours(0, 0, 0, 0);

    //       // End of next quarter
    //       periodEnd = new Date(nextQuarterYear, nextQuarterStartMonth + 3, 0);
    //       periodEnd.setHours(23, 59, 59, 999);
    //       break;

    //     default:
    //       // Default to next month
    //       periodStart = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
    //       periodStart.setHours(0, 0, 0, 0);
    //       periodEnd = new Date(periodStart.getFullYear(), periodStart.getMonth() + 1, 0);
    //       periodEnd.setHours(23, 59, 59, 999);
    //   }

    //   this.filterDocumentScheduleData = this.documentCardInfo.filter((x: any) => {
    //     const nextRenewal = x?.dueDate instanceof Timestamp ? x?.dueDate?.toDate() : x?.dueDate;
    //     const nextRenewalOnly = new Date(nextRenewal?.setHours(0, 0, 0, 0));

    //     return nextRenewalOnly && nextRenewalOnly >= periodStart && nextRenewalOnly <= periodEnd;
    //   })
    //     .sort((a: any, b: any) => {
    //       const dateA = a.dueDate instanceof Timestamp ? a?.dueDate?.toDate() : a?.dueDate;
    //       const dateB = b.dueDate instanceof Timestamp ? b?.dueDate?.toDate() : b?.dueDate;
    //       return dateA - dateB; // Sort in ascending order
    //     });

    //   console.log("filterDocumentScheduleData", this.filterDocumentScheduleData);
    //   this.filteredRenewalDocumentsLength = this.filterDocumentScheduleData.length;
    //   return this.filterDocumentScheduleData;
    // }

    // else {
    //   let pastDate: Date;
    //   let periodEnd: Date;

    //   switch (selectedPeriod) {
    //     case 'Last Week':
    //       // Get the Monday of last week
    //       pastDate = new Date(currentDate);
    //       pastDate.setDate(currentDate.getDate() - (currentDate.getDay() || 7) - 6); // Last week's Monday
    //       pastDate.setHours(0, 0, 0, 0);

    //       // Get the Sunday of last week
    //       periodEnd = new Date(pastDate);
    //       periodEnd.setDate(pastDate.getDate() + 6); // Last week's Sunday
    //       periodEnd.setHours(23, 59, 59, 999);
    //       break;

    //     case 'Last Month':
    //       // Start of last month
    //       pastDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
    //       pastDate.setHours(0, 0, 0, 0);

    //       // End of last month
    //       periodEnd = new Date(currentDate.getFullYear(), currentDate.getMonth(), 0);
    //       periodEnd.setHours(23, 59, 59, 999);
    //       break;

    //     case 'Last Quarter':
    //       const currentMonth = currentDate.getMonth();
    //       const lastQuarterStartMonth = Math.floor((currentMonth - 3) / 3) * 3; // Last quarter start month
    //       const lastQuarterYear = lastQuarterStartMonth < 0 ? currentDate.getFullYear() - 1 : currentDate.getFullYear();

    //       // Start of last quarter
    //       pastDate = new Date(lastQuarterYear, lastQuarterStartMonth + 3, 1);
    //       pastDate.setHours(0, 0, 0, 0);

    //       // End of last quarter
    //       periodEnd = new Date(lastQuarterYear, lastQuarterStartMonth + 6, 0);
    //       periodEnd.setHours(23, 59, 59, 999);
    //       break;

    //     default:
    //       // Default case: expired documents (before today)
    //       this.filterDocumentScheduleDataForExpired = this.documentCardInfo.filter((x: any) => {
    //         const nextRenewal = x?.dueDate instanceof Timestamp ? x?.dueDate?.toDate() : x?.dueDate;
    //         const nextRenewalOnly = new Date(nextRenewal?.setHours(0, 0, 0, 0));
    //         const currentDateOnly = new Date(currentDate?.setHours(0, 0, 0, 0));
    //         return nextRenewalOnly && nextRenewalOnly < currentDateOnly;
    //       });

    //       this.filteredRenewalDocumentsLength = this.filterDocumentScheduleDataForExpired.length;
    //       return;
    //   }

    //   // Filter for expired documents in the selected period
    //   this.filterDocumentScheduleDataForExpired = this.documentCardInfo.filter((x: any) => {
    //     const nextRenewal = x?.dueDate instanceof Timestamp ? x?.dueDate?.toDate() : x?.dueDate;
    //     const nextRenewalOnly = new Date(nextRenewal?.setHours(0, 0, 0, 0));
    //     return nextRenewalOnly && nextRenewalOnly >= pastDate && nextRenewalOnly <= periodEnd;
    //   })
    //     .sort((a: any, b: any) => {
    //       const dateA = a.dueDate instanceof Timestamp ? a?.dueDate?.toDate() : a?.dueDate;
    //       const dateB = b.dueDate instanceof Timestamp ? b?.dueDate?.toDate() : b?.dueDate;
    //       return dateB - dateA; // Sort in descending order
    //     });

    //   console.log("filterDocumentScheduleDataForExpired", this.filterDocumentScheduleDataForExpired);
    //   this.filteredRenewalDocumentsLength = this.filterDocumentScheduleDataForExpired.length;
    //   return this.filterDocumentScheduleDataForExpired;
    // }




  }





  // switch (selectedPeriod) {
  //   case 'Last Week':
  //     // Get the Monday of last week
  //     pastDate = new Date(currentDate);
  //     pastDate.setDate(currentDate.getDate() - (currentDate.getDay() || 7) - 6); // Last week's Monday
  //     pastDate.setHours(0, 0, 0, 0);

  //     // Get the Sunday of last week
  //     periodEnd = new Date(pastDate);
  //     periodEnd.setDate(pastDate.getDate() + 6); // Last week's Sunday
  //     periodEnd.setHours(23, 59, 59, 999);
  //     break;

  //   case 'Last Month':
  //   default:
  //     // Default to last month if selectedPeriod is invalid
  //     pastDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
  //     pastDate.setHours(0, 0, 0, 0);

  //     periodEnd = new Date(currentDate.getFullYear(), currentDate.getMonth(), 0);
  //     periodEnd.setHours(23, 59, 59, 999);
  //     break;

  //   case 'Last Quarter':
  //     const currentMonth = currentDate.getMonth();
  //     const lastQuarterStartMonth = Math.floor((currentMonth - 3) / 3) * 3; // Corrected quarter start month
  //     const lastQuarterYear = lastQuarterStartMonth < 0 ? currentDate.getFullYear() - 1 : currentDate.getFullYear();

  //     // Start of last quarter
  //     pastDate = new Date(lastQuarterYear, lastQuarterStartMonth, 1);
  //     pastDate.setHours(0, 0, 0, 0);

  //     // End of last quarter
  //     periodEnd = new Date(lastQuarterYear, lastQuarterStartMonth + 3, 0);
  //     periodEnd.setHours(23, 59, 59, 999);
  //     break;
  // }


  // getFilteredRenewalDocuments(selectedPeriod: string) {
  //   console.log("renewalDocumentCardInfo", this.renewalDocumentCardInfo);
  //   console.log("selectedPeriod", selectedPeriod);

  //   if (this.renewalDocumentCardInfo) {
  //     const currentDate = new Date();
  //     let pastDate = new Date();


  //     switch (selectedPeriod) {
  //       case 'Last Week':
  //         pastDate.setDate(currentDate.getDate() - 7);
  //         break;
  //       case 'Last Month':
  //         pastDate.setDate(currentDate.getDate() - 30);
  //         break;
  //       case 'Last Quarter':
  //         pastDate.setDate(currentDate.getDate() - 90);
  //         break;
  //       default:
  //         this.filterDocumentScheduleDataForExpired = this.documentCardInfo.filter((x: any) => {
  //           const nextRenewal = x?.dueDate instanceof Timestamp ? x?.dueDate?.toDate() : x?.dueDate;
  //           const nextRenewalOnly = new Date(nextRenewal?.setHours(0, 0, 0, 0));
  //           const currentDateOnly = new Date(currentDate?.setHours(0, 0, 0, 0));
  //           return nextRenewalOnly && nextRenewalOnly <= currentDateOnly;
  //         })
  //         this.filteredRenewalDocumentsLength = this.filterDocumentRenewalData.length;
  //         return;
  //       // pastDate.setDate(currentDate.getDate() - 30);
  //     }

  //     // Filter documents within the date range
  //     this.filterDocumentRenewalData = this.renewalDocumentCardInfo.filter((x: any) => {
  //       const receiptDate = x?.receiptDate instanceof Timestamp ? x?.receiptDate.toDate() : x?.receiptDate;
  //       const receiptDateOnly = new Date(receiptDate);
  //       receiptDateOnly.setHours(0, 0, 0, 0); // Normalize time for accurate comparison

  //       return receiptDateOnly && receiptDateOnly >= pastDate && receiptDateOnly <= currentDate;
  //     })
  //     .sort((a: any, b: any) => {
  //       const dateA = a.receiptDate instanceof Timestamp ? a?.receiptDate.toDate() : a?.receiptDate;
  //       const dateB = b.receiptDate instanceof Timestamp ? b?.receiptDate.toDate() : b?.receiptDate;
  //       return dateB - dateA; // Sort in descending order
  //     });

  //     // Update length
  //     console.log("filterDocumentRenewalData", this.filterDocumentRenewalData);
  //     this.filteredRenewalDocumentsLength = this.filterDocumentRenewalData.length;
  //   }
  // }



  getFilteredRenewalDocuments(selectedPeriod: string) {
    console.log("renewalDocumentCardInfo", this.renewalDocumentCardInfo);
    console.log("selectedPeriod", selectedPeriod);

    if (this.renewalDocumentCardInfo) {
      const currentDate = new Date();
      let pastDate = new Date();

      switch (selectedPeriod) {
        case 'Last Week':
          pastDate.setDate(currentDate.getDate() - 7); // 7 days ago
          break;
        case 'Last Month':
          pastDate.setDate(currentDate.getDate() - 30); // 30 days ago
          break;
        case 'Last Quater':
          pastDate.setDate(currentDate.getDate() - 90); // 90 days ago
          break;
        default:
          pastDate.setDate(currentDate.getDate() - 30); // Default: Last 30 days
      }

      // Normalize dates (set time to beginning of the day)
      pastDate.setHours(0, 0, 0, 0);
      currentDate.setHours(23, 59, 59, 999); // Set to end of the day

      console.log("pastDate", pastDate)
      console.log("currentDate", currentDate)

      // 🔥 Filter documents based on past N days
      this.filterDocumentRenewalData = this.renewalDocumentCardInfo.filter((x: any) => {
        const receiptDate = x?.receiptDate instanceof Timestamp ? x?.receiptDate.toDate() : x?.receiptDate;
        const receiptDateOnly = new Date(receiptDate);
        receiptDateOnly.setHours(0, 0, 0, 0); // Normalize time

        // 🔥 Condition: receiptDate should be within the range (pastDate to currentDate)
        return receiptDateOnly >= pastDate && receiptDateOnly <= currentDate;
      })
        .sort((a: any, b: any) => {
          const dateA = a.receiptDate instanceof Timestamp ? a?.receiptDate.toDate() : a?.receiptDate;
          const dateB = b.receiptDate instanceof Timestamp ? b?.receiptDate.toDate() : b?.receiptDate;
          return dateB - dateA; // Sort in descending order (latest first)
        });

      // Update length
      console.log("Filtered Data:", this.filterDocumentRenewalData);
      this.filteredRenewalDocumentsLength = this.filterDocumentRenewalData.length;
    }
  }




  // filterDocumentsByPeriod(listType: string) {
  //   switch (listType) {
  //     case 'expired':
  //       this.getFilteredDocuments(this.documentCardInfo, 'EXPIRED', this.selectedPeriodExpired);
  //       break;
  //     case 'upcomingDue':
  //       this.getFilteredDocuments(this.documentCardInfo, 'PENDING', this.selectedPeriodUpcomingDue);
  //       break;
  //     case 'completed':
  //       this.getFilteredRenewalDocuments(this.renewalDocumentCardInfo, this.selectedPeriodCompleted);
  //        break;
  //   }
  // }

  getTimestampToDate(timestamp: Timestamp | Date): Date {
    if (timestamp instanceof Timestamp) {
      return timestamp?.toDate();  // Convert Timestamp to Date
    } else if (timestamp instanceof Date) {
      return timestamp;  // Already a Date object
    } else {
      // Handle cases where timestamp might be null or undefined
      return timestamp;  // Return current date or handle as needed
    }
  }

  truncateTitle(title: string, maxLength: number = 19) {
    let docMaster = this.documentMasterData?.filter(data => data['id'] == title)
    let titleValue = docMaster[0]?.['title']
    return titleValue?.length > maxLength ? titleValue?.substring(0, maxLength)?.toUpperCase() + '...' : titleValue?.toUpperCase();
    // return titleValue?.length > maxLength ? titleValue?.substring(0, maxLength)?.toUpperCase() + '...' : title;
    // return titleValue
  }

  getTitleName(title: string) {
    let docMaster = this.documentMasterData?.filter(data => data['id'] == title)
    let titleValue = docMaster[0]?.['title']
    return titleValue;
  }

  // truncateTitle(title: string, callback: (truncatedTitle: string) => void, maxLength: number = 19): void {
  //   console.log("title", title);
  //   this.documentMasterService.getDocumentMaster(title).then(docMaster => {
  //     console.log("docMaster", docMaster);
  //     let titleValue = docMaster?.['title'] || title;
  //     const truncated = titleValue.length > maxLength ? titleValue.substring(0, maxLength) + '...' : titleValue;
  //     callback(truncated); // Call the callback with the truncated title
  //   }).catch(error => {
  //     console.error("Error fetching title:", error);
  //     callback('Error loading title'); // Handle error if needed
  //   });
  // }

  processData() {
    console.log("selectedVehicles1", this.selectedVehicle);
    console.log("selectedTypes1", this.selectedTypes);

    let data = this.allDocumentScheduleData;
    // let data = this.allDocumentScheduleData.filter(document =>
    //   this.userVehicles.some(vehicle => vehicle['id'] === document.vehicleId)
    // );
    // let renewalData = this.allDocumentRenewalData;
    // console.log("allDocumentScheduleData123",data);
    // console.log("allDocumentRenewalData",renewalData);

    this.documentCardInfo = [];

    data.forEach((data: any) => {
      const vehicleInfo: any = this.allVehicles.find((x: { id: any; }) => x.id == data.vehicleId);
      // console.log("this.allVehicles",this.allVehicles ,vehicleInfo);
      if (vehicleInfo) {
        if (data.vehicleId != null && data.docMasterId != null) {
          console.log("on condition");
          this.documentCardInfo.push({
            // documentTitle: data.title,
            documentTitle: data.docMasterId,
            documentType: data.type,
            vehicleImg: vehicleInfo.vehicleImg,
            numberPlate: vehicleInfo.numberPlate,
            dueDate: data.nextRenewal?.toDate(),
            cost: data.renewalCost != null ? data.renewalCost : 0,
            docMasterId: data.docMasterId,
            vehicleId: data.vehicleId,
            status: data.status,
            documentData: data
          });
        }
      }
      // console.log("this.documentCardInfo",this.documentCardInfo);

    });

    // console.log("this.renewalData",renewalData);
    // console.log("this.allVehicles",this.allVehicles);
    // renewalData.forEach((renewalData: any) => {
    //   const vehicleInfo: any = this.allVehicles.find((x: { id: any; }) => x.id == renewalData.vehicleId);
    //   console.log("vehicleInfo", vehicleInfo);
    //   if (vehicleInfo) {
    //     if (renewalData.vehicleId != null && renewalData.docMasterId !== null) {
    //       let scheduleData: any = data.filter(x => x.vehicleId == renewalData.vehicleId && x.docMasterId == renewalData.docMasterId);
    //       this.renewalDocumentCardInfo.push({
    //         documentTitle: renewalData.title,
    //         documentType: renewalData.type,
    //         vehicleImg: vehicleInfo.vehicleImg,
    //         numberPlate: vehicleInfo.numberPlate,
    //         dueDate: scheduleData[0]?.nextRenewal?.toDate(),
    //         receiptDate: renewalData?.receiptDate?.toDate(),
    //         cost: renewalData.otherCharges != null ? renewalData.renewalCost + renewalData.otherCharges : renewalData.renewalCost,
    //         docMasterId: renewalData.docMasterId,
    //         vehicleId: renewalData.vehicleId,
    //         documentData: renewalData
    //       });
    //     }
    //   }
    // });

    // filter by vehicle
    if (this.selectedVehicle && this.selectedVehicle.length > 0) {
      this.documentCardInfo = this.documentCardInfo.filter(
        document => this.selectedVehicle.includes(document.vehicleId)
      );
      this.renewalDocumentCardInfo = this.renewalDocumentCardInfo.filter(
        (document: any) => this.selectedVehicle.includes(document.vehicleId)
      );
    }

    // filter by type
    if (this.selectedTypes && this.selectedTypes.length > 0) {
      // this.documentCardInfo = this.documentCardInfo.filter(
      //   // const type = this.documentTypes.find((x) => x.id ===)
      // document => this.selectedTypes.includes(document.documentType)
      // );

      this.documentCardInfo = this.documentCardInfo.filter(document => {
        // Find the document type object that matches the documentType ID
        const matchedType = this.documentTypes.find(type => type.id === document.documentType);

        // Check if the found type's value exists in selectedTypes
        return matchedType && this.selectedTypes.includes(matchedType.value);
      });

      this.renewalDocumentCardInfo = this.renewalDocumentCardInfo.filter(

        (document: any) => this.selectedTypes.includes(document.documentType)
      );
    }

    // filter by search bar
    if (this.searchValue) {
      this.documentCardInfo = this.documentCardInfo.filter(x =>
        this.getIdToValue("title", x?.documentTitle)?.toLowerCase().includes(this.searchValue.toLowerCase()) ||
        x.documentType.toLowerCase().includes(this.searchValue.toLowerCase()) ||
        x.cost == Number(this?.searchValue) ||
        x.numberPlate.toLowerCase().includes(this.searchValue.toLowerCase()));

      // this.renewalDocumentCardInfo = this.renewalDocumentCardInfo.filter((x: any) =>
      //   x.documentTitle.toLowerCase().includes(this.searchValue.toLowerCase()) ||
      //   x.documentType.toLowerCase().includes(this.searchValue.toLowerCase()) ||
      //   x.numberPlate.toLowerCase().includes(this.searchValue.toLowerCase()));
    }
    this.getFilteredDocuments(this.selectedPeriodUpcomingDue, 'PENDING')
    this.getFilteredDocuments(this.selectedPeriodUpcomingDue, 'EXPIRED')
  }

  processDataRenewal() {
    console.log("processDataRenewal", this.DocumentRenewalData);
    console.log("selectedVehicles2", this.selectedVehicle);
    let data = this.DocumentRenewalData;
    this.renewalDocumentCardInfo = [];

    // let data = this.DocumentRenewalData.filter((document: { vehicleId: any; }) =>
    //   this.userVehicles.some(vehicle => vehicle['id'] === document.vehicleId)
    // );
    // console.log("allDocumentScheduleData",data);
    // console.log("allDocumentRenewalData",renewalData);


    // console.log("this.renewalData",renewalData);
    // console.log("this.allVehicles",this.allVehicles);
    data.forEach((renewalData: any) => {
      const vehicleInfo: any = this.allVehicles.find((x: { id: any; }) => x.id == renewalData.vehicleId);
      console.log("vehicleInfo", vehicleInfo);
      if (vehicleInfo) {
        if (renewalData.vehicleId != null && renewalData.docMasterId !== null) {
          let scheduleData: any = data.filter((x: any) => x.vehicleId == renewalData.vehicleId && x.docMasterId == renewalData.docMasterId);
          this.renewalDocumentCardInfo.push({
            documentTitle: renewalData.title,
            documentType: renewalData.type,
            vehicleImg: vehicleInfo.vehicleImg,
            numberPlate: vehicleInfo.numberPlate,
            dueDate: scheduleData[0]?.nextRenewal?.toDate(),
            receiptDate: renewalData?.receiptDate?.toDate(),
            cost: renewalData.otherCharges != null ? renewalData.renewalCost + renewalData.otherCharges : renewalData.renewalCost,
            docMasterId: renewalData.docMasterId,
            vehicleId: renewalData.vehicleId,
            documentData: renewalData
          });
        }
      }
    });

    // filter by search bar
    if (this.searchValue) {
      this.renewalDocumentCardInfo = this.renewalDocumentCardInfo.filter((x: any) =>

        // const matchedType = this.documentTypes.find(type => type.id === x.documentType);

        // Check if the found type's value exists in selectedTypes
        // matchedType && this.selectedTypes.includes(matchedType.value);


        this.getIdToValue("title", x?.docMasterId)?.toLowerCase().includes(this.searchValue.toLowerCase()) ||
        // matchedType.toLowerCase().includes(this.searchValue.toLowerCase()) ||
        x.numberPlate.toLowerCase().includes(this.searchValue.toLowerCase()) ||
        x.cost == Number(this?.searchValue)

      );


    }

    if (this.selectedVehicle && this.selectedVehicle.length > 0) {
      this.renewalDocumentCardInfo = this.renewalDocumentCardInfo.filter(
        (document: any) => this.selectedVehicle.includes(document.vehicleId)
      );
    }

    // filter by type
    if (this.selectedTypes && this.selectedTypes.length > 0) {
      // this.renewalDocumentCardInfo = this.renewalDocumentCardInfo.filter(
      //   (document: any) => this.selectedTypes.includes(document.documentType)
      // );

      this.renewalDocumentCardInfo = this.renewalDocumentCardInfo.filter((document: any) => {
        // Find the document type object that matches the documentType ID
        const matchedType = this.documentTypes.find(type => type.id === document.documentType);

        // Check if the found type's value exists in selectedTypes
        return matchedType && this.selectedTypes.includes(matchedType.value);
      });
    }

    if (this.renewalDocumentCardInfo) {
      this.getFilteredRenewalDocuments(this.selectedPeriodCompleted);
    }

  }

  getIdToValue(type: string, id: string) {
    if (type == 'title') {
      let filterData = this.documentMasterData.find(item => item?.['id'] == id)
      return filterData?.['title']
    }
  }

  // findVehicle(value: string | null) {
  //   if (value) {
  //     this.tempVehicleList = this.allVehicles.filter(option => option.numberPlate.replace(/\s+/g, '').toLowerCase().includes(value.toLowerCase()));
  //   } else {
  //     this.tempVehicleList = this.allVehicles;
  //   }
  // }

  findVehicle(value: string | null) {
    if (value) {
      const filteredList = this.allVehicles.filter(option =>
        option?.numberPlate?.replace(/\s+/g, '')?.toLowerCase()?.includes(value?.toLowerCase())
      );

      const selectedVehicles = this.allVehicles.filter(vehicle =>
        this.selectedVehicle.includes(vehicle.id)
      );

      this.tempVehicleList = [...new Map([...selectedVehicles, ...filteredList].map(v => [v.id, v])).values()];
    } else {
      this.tempVehicleList = [...this.allVehicles];
    }
  }


  // findType(value: string | null) {
  //   if (value) {
  //     const filteredList = this.documentTypes.filter(option => option?.value?.toLowerCase()?.includes(value?.toLowerCase()));

  //     const selectedTypes = this.documentTypes.filter(value =>
  //       this.selectedTypes.includes(value.id)
  //     );
  //     // this.tempDocumentTypes = this.documentTypes.filter(option => option.value.replace(/\s+/g, '').toLowerCase().includes(value.toLowerCase()));
  //     this.tempDocumentTypes = [...new Map([...selectedTypes, ...filteredList].map(v => [v.id, v])).values()]
  //     console.log("tempDocumentTypes", this.tempDocumentTypes);

  //   } else {
  //     this.tempDocumentTypes = [...this.documentTypes];
  //     console.log("tempDocumentTypes", this.tempDocumentTypes);
  //   }
  // }

  findType(value: string | null) {
    if (value) {
      const filteredList = this.documentTypes.filter(option =>
        option?.value?.toLowerCase()?.includes(value?.toLowerCase())
      );
      const selectedTypes = this.documentTypes.filter(value =>
        this.selectedTypes.includes(value.value)
      );

      this.tempDocumentTypes = [
        ...new Map([...selectedTypes, ...filteredList].map(v => [v.id, v])).values()
      ];

    } else {
      this.tempDocumentTypes = [...this.documentTypes];
    }
  }


  chekFirstDocumentOfVehicle(vehicleId: string, receiptDate: any): boolean {
    if (!this.filterDocumentRenewalData || this.filterDocumentRenewalData.length === 0) {
      return false;
    }
    const filterVehicleData = this.filterDocumentRenewalData
      .filter((x: any) => x.vehicleId === vehicleId)
      .sort((a: any, b: any) => new Date(b.receiptDate).getTime() - new Date(a.receiptDate).getTime());

    return filterVehicleData.length > 0 && new Date(filterVehicleData[0].receiptDate).getTime() === new Date(receiptDate).getTime();
  }



  // Destroy Cleanup
  ngOnDestroy(): void {
    this.destroy$.next(true);
  }
}
export interface DocumentCardInfo {
  documentTitle: string;
  documentType: string;
  vehicleImg: string;
  numberPlate: string;
  dueDate: Date;
  cost: number;
  docMasterId: string;
  vehicleId: string;
  status: string;
  documentData: DocumentSchedule
}

export interface RenewalDocumentCardInfo {
  documentTitle: string;
  documentType: string;
  vehicleImg: string;
  numberPlate: string;
  dueDate: Date;
  receiptDate: Date;
  cost: number;
  docMasterId: string;
  vehicleId: string;
  documentData: DocumentRenewalModel
}