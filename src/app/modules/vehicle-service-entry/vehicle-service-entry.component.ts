import { ScrollStrategy, ScrollStrategyOptions } from '@angular/cdk/overlay';
import { ChangeDetectorRef, Component, ElementRef, ViewChild } from '@angular/core';
import {
  MatDialog,
  MatDialogRef,
  MatDialogConfig,
} from '@angular/material/dialog';
import { VehicleServiceEntryFormComponent } from './vehicle-service-entry-form/vehicle-service-entry-form.component';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { Timestamp } from '@angular/fire/firestore';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { EmployeeMasterService } from '../employee-master/employee-master.service';
import { ReportIssueEntryComponent } from '../report-issue-entry/report-issue-entry.component';
import { ReportIssueEntryService } from '../report-issue-entry/report-issue-entry.service';
import { ServiceCategoryMasterService } from '../service-category-master/service-category-master.service';
import { VehicleRegisterService } from '../vehicle-register/vehicle-register.service';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as XLSX from 'xlsx';
import { VehicleServiceEntry } from 'src/app/shared/interfaces/vehicle-service-entry';
import { VehicleServiceEntryService } from './vehicle-service-entry.service';
import { LocationMasterService } from '../location-master/location-master.service';
import { VendorMasterService } from '../vendor-master/vendor-master.service';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { firstValueFrom, forkJoin, map, Subject, takeUntil } from 'rxjs';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { RolesBasedAuthorization } from 'src/app/shared/interfaces/roles-based-auth';
import { MaintenanceTemplateService } from '../maintenance-template/maintenance-template.service';
import { ServiceItemMasterService } from '../service-item-master/service-item-master.service';
import * as moment from 'moment';
import { MaintenanceScheduleService } from '../maintenance-schedule/maintenance-schedule.service';
import { FaultItemsService } from '../fault-items/fault-items.service';


@Component({
  selector: 'app-vehicle-service-entry',
  templateUrl: './vehicle-service-entry.component.html',
  styleUrls: ['./vehicle-service-entry.component.scss'],
})
export class VehicleServiceEntryComponent {

  serviceProviderData: any;
  getAccessRole: any;
  scrollStrategy: ScrollStrategy;
  searchValue: string = '';
  selectedVehicle: any = [];
  allServiceScheduleData: any = [];
  filterServiceScheduleData: any = [];
  filterDocumentScheduleDataForExpired: any = [];
  serviceCardInfo: any = [];
  selectedTypes: any = [];
  renewalserviceCardInfo: any = [];
  tempVehicleList: VehicleMaster[] = [];
  allVehicles: any = [];
  maintenanceServiceData: any = [];
  maintenanceServiceCard: any = [];
  filterMaintenanceData: any = [];
  mainListData: any = [];
  serviceData: any = [];
  vehicleMake: any = [];
  vehicleModel: any = [];
  maintenanceListData: any = [];
  itemListData: any = [];
  categoryData: any = [];
  destroy$: Subject<boolean> = new Subject<boolean>();
  selectedPeriodExpired = 'All';
  // timePeriodsExpired = ['All', 'Last Week', 'Last Month', 'Last Quater'];
  timePeriodsExpired = ['All', 'Last Week', 'Last Month', 'Last Quarter'];
  timePeriodsUpcomingDue = ['Next Week', 'Next Month', 'Next Quarter'];
  timePeriodsCompleted = ['Last Week', 'Last Month', 'Last Quarter'];
  selectedPeriodUpcomingDue = 'Next Month';
  selectedPeriodCompleted = 'Last Month';
  filteredRenewalDocumentsLength: number = 0;
  selectedRole: string = 'card';

  activeVehicleIds: Set<string> = new Set();



  constructor(
    public dialog: MatDialog,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public createFormDialogRef: MatDialogRef<ReportIssueEntryComponent>,
    // public categoryMasterService: ServiceCategoryMasterService,
    // public vehicleMasterService: VehicleRegisterService,
    public empMasterService: EmployeeMasterService,
    // public reportIssueEntryService: ReportIssueEntryService,
    public locationMasterService: LocationMasterService,
    public vendorMasterService: VendorMasterService,
    public vehicleServiceEntryService: VehicleServiceEntryService,
    private rolesBasedAuthService: RolesBasedAuthService,
    private authService: AuthService,
    private maintenanceTemplateService: MaintenanceTemplateService,
    private itemMasterService: ServiceItemMasterService,
    private vehicleRegisterService: VehicleRegisterService,
    private faultItemsService: FaultItemsService,
    // private backendService: BackendService,
    private validationService: ValidationService,
    private categoryMasterService: ServiceCategoryMasterService,
    private backendService: BackendService,
    private cdRef: ChangeDetectorRef,
    private maintenanceScheduleService: MaintenanceScheduleService,
  ) {
    this.vehicleServiceEntryService.getAllVehicleServiceEntry();
    // this.vehicleRegisterService.getAllVehicleMaster();
    this.scrollStrategy = this.scrollStrategyOptions.noop();
    this.getAccessRoles();

    // this.vehicleServiceEntryService.getAllVehicleServiceEntry().pipe(takeUntil(this.destroy$),
    //   map((data: any) =>
    //      data.map((service: any) => ({
    //         ...service,
    //         serviceList: service?.serviceList?.filter((item: any) => item.itemType === "Schedule"),
    //       })).filter((service: any) => service?.serviceList?.length > 0)

    //     )
    //   )
    // const maintenanceTemplateDataPromise = firstValueFrom(this.maintenanceTemplateService.getAllMaintenanceTemplate('Active'))

    this.getAllDataForIdToValue()

  }

  async getAllDataForIdToValue() {

    const itemMasterData = await firstValueFrom(this.itemMasterService.getAllItemMaster());
    console.log("this.itemListData", itemMasterData);
    this.itemListData = itemMasterData.map(x => ({ ...x, type: 'Item' }));

    const maintenanceTemplateData = await firstValueFrom(this.maintenanceTemplateService.getAllMaintenanceTemplate('Active'));
    console.log("this.maintenanceListData", maintenanceTemplateData);
    this.maintenanceListData = maintenanceTemplateData.map(x => ({ ...x, type: 'Template' }));

    this.categoryData = await firstValueFrom(this.categoryMasterService.getAllCategoryMaster());
    console.log("this.categoryMasterService", this.categoryData);

    let faultItemData = await firstValueFrom(this.faultItemsService.getAllFaultItems());
    console.log("faultItemData", faultItemData);

    if (this?.itemListData && this?.maintenanceListData) {
      this.mainListData = [...this.itemListData, ...this.maintenanceListData, ...this.categoryData, ...faultItemData];
      console.log("this.mainListData 131", this.mainListData);
    }

  }


  // async ngOnInit() {
  //   const data1 = await this.locationMasterService.getGarageLocationMaster(
  //     'Garage'
  //   );
  //   const data2 = await this.vendorMasterService.getServiceCenterVendorMaster(
  //     'serviceCenter'
  //   );
  //   const tempArray = [...data1, ...data2];
  //   this.serviceData = tempArray.sort((a: any, b: any) =>
  //     (a.locationName || a.vendorName)
  //       .toUpperCase()
  //       .localeCompare((b.locationName || b.vendorName).toUpperCase())
  //   );

  //   console.log("this.serviceData", this.serviceData);
  // }

  async ngOnInit() {
    this.initializeData();
    console.log('serviceProviderData 163', this.serviceProviderData);
    console.log('serviceData 164', this.serviceData);
    this.displayedColumns = this.defaultColumns.slice();
    // this.dataSource.paginator = this.paginator;
    // this.dataSource.sort = this.sort;
    // this.vehicleServiceEntryService
    //   .getAllVehicleServiceEntry()
    //   .subscribe(data => {
    //     let allData = data.sort((a: any, b: any) => {
    //       const refIdA = a.refId || "";
    //       const refIdB = b.refId || "";
    //       return refIdB.localeCompare(refIdA);
    //     });
    //     console.log("allData reports", allData);
    //     this.originalData = allData as VehicleServiceEntry[];
    //     this.dataSource.data = allData as VehicleServiceEntry[];
    //     this.applyFilters();
    //   });

    this.vehicleRegisterService.getAllVehicleMaster().subscribe(data => {
      this.vehicleList = data;
    });

    this.empMasterService.getAllEmployeeMaster().subscribe(data => {
      this.empList = data;
    });
    this.columnConfigs = [
      {
        columnDef: 'refId',
        header: 'Maintenance Ref#',
        cell: (element: VehicleServiceEntry) => `${element.refId}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      // {
      //   columnDef: 'serviceProviderName',
      //   header: 'Service Provider',
      //   cell: (element: VehicleServiceEntry) => `${element.serviceProviderName}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'vehicle',
        header: 'Vehicle',
        cell: (element: VehicleServiceEntry) => `${element.vehicle}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      // {
      //   columnDef: 'selectedVehicle',
      //   header: 'Vehicle Name',
      //   cell: (element: VehicleServiceEntry) => {
      //     const matchingVehicle = this.vehicleList.find(
      //       (x: any) => x.id === element.selectedVehicle
      //     );
      //     return matchingVehicle ? matchingVehicle.numberPlate : '';
      //   },
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'serviceDate',
        header: 'Service Date',
        cell: (element: VehicleServiceEntry) => {
          const serviceDate: any = element.serviceDate;
          if (serviceDate && serviceDate instanceof Timestamp) {
            return this.formatDate(serviceDate.toDate());
          } else return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'odometerReading',
        header: 'Odometer Reading',
        cell: (element: VehicleServiceEntry) => `${element.odometerReading} km`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      // {
      //   columnDef: 'serviceProvider',
      //   header: 'Service Provider',
      //   cell: (element: VehicleServiceEntry) => {
      //     const matchingVehicle = this.serviceProviderData.find(
      //       (x: any) => x.id === element.serviceProvider
      //     );
      //     return matchingVehicle &&
      //       (matchingVehicle?.locationName || matchingVehicle?.vendorName)
      //       ? matchingVehicle?.vendorName || matchingVehicle?.locationName
      //       : '-';
      //   },
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
    ];
  }



  initializeData() {
    forkJoin({
      vehicleMakes: firstValueFrom(this.vehicleRegisterService.vehicleMakes()),
      vehicleModels: firstValueFrom(this.vehicleRegisterService.vehicleModels()),
      // vehicles: firstValueFrom(this.vehicleServiceEntryService.getVehicles().pipe(takeUntil(this.destroy$))),

      vehicles: firstValueFrom(this.backendService.getAllVehicleMasterOfLoggedInUser("Active")),
      data1: this.locationMasterService.getGarageLocationMaster('Garage'),
      data2: this.vendorMasterService.getServiceCenterVendorMaster('serviceCenter')
    }).subscribe(
      (results) => {
        this.vehicleMake = results.vehicleMakes;
        this.vehicleModel = results.vehicleModels;
        this.allVehicles = results.vehicles
        // this.allVehicles = [...(results.vehicles ?? [])];

        //===
        // vehilce make,model mapping
        this.allVehicles = (this.allVehicles ?? []).map((v: any) => {
          const makeObj = (this.vehicleMake ?? []).find((m: any) => m.id === v?.makeListId);
          const modelObj = (this.vehicleModel ?? []).find((m: any) => m.id === v?.modelListId);

          return {
            ...v,
            make: v?.make || makeObj?.value || "-",
            model: v?.model || modelObj?.value || "-",
          };
        });

        this.activeVehicleIds = new Set((this.allVehicles ?? []).map((v: any) => v.id));
        //===

        const tempArray = [...results.data1, ...results.data2];
        this.serviceProviderData = tempArray.sort((a: any, b: any) =>
          (a.locationName || a.vendorName)
            .toUpperCase()
            .localeCompare((b.locationName || b.vendorName).toUpperCase())
        );
        this.serviceData = [...this.serviceProviderData]

        console.log('All data initialized:', results);
        console.log('maintenanceServiceData:::::::::::;', this.maintenanceServiceData);
        this.getAllVehicleMasterOfLoggedIn();

      },
      (error) => {
        console.error('Error initializing data:', error);
      }
    );
  }

  //==
  onRoleChange() {
    if (this.selectedRole === 'list') {
      setTimeout(() => {
        this.dataSource.paginator = this.paginator;
        this.dataSource.sort = this.sort;
        this.paginator.firstPage();
      });
    }
  }

  //==

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;

    // this.vehicleServiceEntryService.getAllVehicleServiceEntry()
    //   .subscribe(data => {
    //     this.originalData = data as VehicleServiceEntry[];
    //     this.dataSource.data = data as VehicleServiceEntry[];
    //     this.applyFilters();
    //   });
  }

  async getAllVehicleMasterOfLoggedIn() {
    // this.serviceProviderData = await this.getServiceProviderData();

    // this.vehicleServiceEntryService.getVehicles().pipe(takeUntil(this.destroy$))
    //   .subscribe({
    //     next: async res => {

    //       let itemArray = await res;

    //       itemArray.forEach((item: any) => {
    //         const makeData = this.vehicleMake.find((make: any) => make.id === item.makeListId);
    //         item['make'] = makeData ? makeData.value : null;

    //         const modelData = this.vehicleModel.find((model: any) => model.id === item.modelListId);
    //         item['model'] = modelData ? modelData.value : null;
    //       });

    //       this.allVehicles = itemArray;
    //       console.log("this.allVehicles123", this.allVehicles);

    this.findVehicle(null);
    // this.findType(null);

    this.vehicleServiceEntryService.getAllMaintenanceSchedule().subscribe({
      next: docs => {
        this.allServiceScheduleData = docs.map(doc => ({
          ...doc,
          vehicleNumberPlate: doc?.['selectedVehicle'] ?
            this.allVehicles.find((vehicle: any) => vehicle.id === doc?.['selectedVehicle'])?.numberPlate
            : doc?.['selectedVehicle']
        }));
        console.log("allServiceScheduleData", this.allServiceScheduleData)
        this.processData();
        console.log("Total Scheduled Records:", this.allServiceScheduleData?.length || 0);
        // this.processDataRenewal()
      },
    });

    //await
    await this.vehicleServiceEntryService.vehicleServiceEntry$.subscribe((data: any) => {

      let source = data
      //==
      // let source = (data ?? []).filter((item: any) => {
      //   //  Only entries whose selectedVehicle exists in active vehicles list
      //   return item?.selectedVehicle && this.activeVehicleIds.has(item.selectedVehicle);
      // });
      //==

      // this.maintenanceServiceData = data.map((service: any) => ({
      //   ...service,
      //   serviceList: service?.serviceList?.filter((item: any) => item.itemType === "Schedule"),
      // })).filter((service: any) => service?.serviceList?.length > 0)

      source.forEach((item: any) => {
        const vehicle = this.allVehicles.find((x: any) => x.id === item.selectedVehicle);
        item['vehicle'] = vehicle ? vehicle.numberPlate : null;

        const serviceProvider = this.serviceProviderData.find((model: any) => model.id === item.serviceProvider);
        item['serviceProviderName'] = (serviceProvider?.locationName || serviceProvider?.vendorName)
          ? serviceProvider?.vendorName || serviceProvider?.locationName
          : '-';
      });

      // this.maintenanceServiceData = data;
      this.maintenanceServiceData = source;
      this.originalData = source as VehicleServiceEntry[];
      this.dataSource.data = source as VehicleServiceEntry[];

      console.log("getAllVehicleServiceEntry", this.dataSource.data);
      this.applyFilters();

      console.log("maintenanceServiceData 142", this.maintenanceServiceData);
      this.processDataRenewal();

    })

    // },
    // });
  }


  // findVehicle(value: string | null) {
  //   if (value) {
  //     this.tempVehicleList = this.allVehicles.filter((option: any) => option.numberPlate.replace(/\s+/g, '').toLowerCase().includes(value.toLowerCase()));
  //   } else {
  //     this.tempVehicleList = this.allVehicles;
  //   }
  // }

  findVehicle(value: string | null) {
    if (value) {
      const filteredList = this.allVehicles.filter((option: any) =>
        option.numberPlate.replace(/\s+/g, '').toLowerCase().includes(value.toLowerCase())
      );

      const selectedVehicles = this.allVehicles.filter((vehicle: any) =>
        this.selectedVehicle.includes(vehicle.id)
      );

      this.tempVehicleList = [...new Map([...selectedVehicles, ...filteredList].map(v => [v.id, v])).values()];
    } else {
      this.tempVehicleList = [...this.allVehicles];
    }
  }

  openCreateUpdateFormDialog(enterAnimationDuration: string,
    exitAnimationDuration: string, action: string, document?: any, hasAuthortiyToUpdate: any = null, type: any = null
  ): void {
    let setDocumentData: any = {};
    if (action == 'create') {
      hasAuthortiyToUpdate = true;
      // setDocumentData = document?.documentData?.selectedItems?.[0] ?? {};

      // Only set 'id' if setDocumentData is an object
      // if (typeof setDocumentData === 'object' && setDocumentData !== null) {
      //   setDocumentData['id'] = document?.documentData?.id ?? null;
      // }
    }

    console.log("hasAuthortiyToUpdate", hasAuthortiyToUpdate);
    console.log("document in parent", document);
    //open document renewal form form dialog
    //if mobile then open router link instead of dialog

    let selectedVehicle = this.allVehicles.find((x: any) => x.id == document?.vehicleId)

    const dialogConfig = new MatDialogConfig();
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.maxWidth = '80vw';
    dialogConfig.maxHeight = '80vh';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: action,
      selectedVehicle: selectedVehicle,
      docMasterId: document?.docId ?? null,
      // documentData: document?.documentData ?? document,
      hasAuthortiyToUpdate: hasAuthortiyToUpdate,
      // itemName: document.serviceItemName,
      // setDocumentData: setDocumentData,
      type: type,
      id: document.docId,
      // documents: this.documentMasterData
    };

    const dialogRef = this.dialog.open(
      VehicleServiceEntryFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      this.cdRef.detectChanges();
      console.log(`DocumentRenewalFormComponent Dialog result: ${result}`);
    });
  }

  getFilteredDocuments(selectedPeriod: string, documentListtype: string) {
    // this.serviceCardInfo = this.allServiceScheduleData; // after processData then get the  serviceCardInfo
    console.log("this.serviceCardInfo", this.serviceCardInfo);
    console.log("TOTAL BEFORE EXPIRED FILTER:", this.serviceCardInfo.length);
    console.log("selectedPeriod", selectedPeriod);

    const currentDate = new Date();
    const futureDate = new Date(); ``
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
        case 'Next Quarter':
          futureDate.setDate(currentDate.getDate() + 90);
          break;
        default:
          futureDate.setDate(currentDate.getDate() + 30);
      }

      this.filterServiceScheduleData = this.serviceCardInfo.filter((x: any) => {

        const nextRenewal =
          x?.dueDate instanceof Timestamp
            ? x?.dueDate?.toDate()
            : x?.dueDate;

        console.log("Record:", x);
        console.log("Due Date:", nextRenewal);
        console.log("Today:", currentDate);

        const nextRenewalOnly = new Date(nextRenewal?.setHours(0, 0, 0, 0));
        const currentDateOnly = new Date(currentDate?.setHours(0, 0, 0, 0));
        const dateUpcoming =
          nextRenewalOnly &&
          nextRenewalOnly >= currentDateOnly &&
          nextRenewal <= futureDate;

        const kmUpcoming =
          x?.lastodometerReading >= (x?.nextDueKms - 2000) &&
          x?.lastodometerReading < x?.nextDueKms;
        const kmExpired =
          x?.lastodometerReading >= x?.nextDueKms;
        // if (x?.dateExpired || kmExpired) {
        //   return false;
        // }
        return dateUpcoming || kmUpcoming;
        // return (
        //   nextRenewalOnly &&
        //   nextRenewalOnly >= currentDateOnly &&
        //   nextRenewal <= futureDate
        // );
      })

        .sort((a: any, b: any) => {
          const dateA = a.dueDate instanceof Timestamp ? a?.dueDate?.toDate() : a?.dueDate;
          const dateB = b.dueDate instanceof Timestamp ? b?.dueDate?.toDate() : b?.dueDate;
          // Sort by receiptDate in descending order
         
          return dateA - dateB;
        });

      console.log("filterDocumentScheduleData", this.filterServiceScheduleData);
      console.log("Upcoming Services Count:", this.filterServiceScheduleData?.length || 0);
      // this.filteredRenewalDocumentsLength = this.filterDocumentRenewalData.length;
      return this.filterServiceScheduleData;
    }
    else {
      switch (selectedPeriod) {
        case 'Last Week':
          pastDate.setDate(currentDate.getDate() - 7);
          break;
        case 'Last Month':
          pastDate.setDate(currentDate.getDate() - 30);
          break;
        case 'Last Quarter':
          pastDate.setDate(currentDate.getDate() - 90);
          break;
        default:
          // this.filterDocumentScheduleDataForExpired = this.serviceCardInfo.filter((x: any) => {
          //   const nextRenewal = x?.dueDate instanceof Timestamp ? x?.dueDate?.toDate() : x?.dueDate;
          //   const nextRenewalOnly = new Date(nextRenewal?.setHours(0, 0, 0, 0));
          //   const currentDateOnly = new Date(currentDate?.setHours(0, 0, 0, 0));
          //   return nextRenewalOnly && nextRenewalOnly <= currentDateOnly;
          // })
          this.filterDocumentScheduleDataForExpired = this.serviceCardInfo.filter((x: any) => {

            const nextRenewal = x?.dueDate instanceof Timestamp
              ? x?.dueDate.toDate()
              : x?.dueDate;

            const nextRenewalOnly = new Date(nextRenewal);
            nextRenewalOnly.setHours(0, 0, 0, 0);

            const currentDateOnly = new Date();
            currentDateOnly.setHours(0, 0, 0, 0);

            const dateExpired = nextRenewalOnly <= currentDateOnly;

            const kmExpired = x?.nextDueKms && x?.lastodometerReading
              ? x.nextDueKms <= x.lastodometerReading
              : false;

            return dateExpired || kmExpired;

          }).sort((a: any, b: any) => {
          const dateA = a.dueDate instanceof Timestamp ? a?.dueDate?.toDate() : a?.dueDate;
          const dateB = b.dueDate instanceof Timestamp ? b?.dueDate?.toDate() : b?.dueDate;
          // Sort by receiptDate in descending order
          
          return dateA - dateB;
        });
          // this.filteredRenewalDocumentsLength = this.filterDocumentRenewalData.length;
          return;
      }

      this.filterDocumentScheduleDataForExpired = this.serviceCardInfo.filter((x: any) => {
        const nextRenewal = x?.dueDate instanceof Timestamp ? x?.dueDate?.toDate() : x?.dueDate;
        const nextRenewalOnly = new Date(nextRenewal?.setHours(0, 0, 0, 0));
        const currentDateOnly = new Date(currentDate?.setHours(0, 0, 0, 0));
        return nextRenewalOnly && nextRenewalOnly <= currentDateOnly && nextRenewal >= pastDate;
        // || x?.nextDueKms < x?.lastodometerReading
      }).sort((a: any, b: any) => {
        const dateA = a?.dueDate instanceof Timestamp ? a?.dueDate?.toDate() : a?.dueDate;
        const dateB = b?.dueDate instanceof Timestamp ? b?.dueDate?.toDate() : b?.dueDate;
        
        return dateA - dateB;
      });

      console.log("filterDocumentScheduleDataForExpired", this.filterDocumentScheduleDataForExpired);
      console.log("EXPIRED FILTER RESULT:", this.filterDocumentScheduleDataForExpired?.length || 0);
      // this.filteredRenewalDocumentsLength = this.filterDocumentRenewalData.length;
      return this.filterDocumentScheduleDataForExpired;
    }
  }

  getFilteredMaintenanceServiceDocuments(selectedPeriod: string) {
    console.log("maintenanceServiceData", this.maintenanceServiceCard);
    console.log("selectedPeriod", selectedPeriod);

    //     // Get the current date
    //     const now = moment();
    //     // Format the current date as 'YYYY-MM-DD'
    // let periodStart = now.clone().startOf('day'); // Start of today
    if (this.maintenanceServiceCard) {
      const currentDate = new Date();
      const pastDate = new Date();

      // Determine the periodStart based on the selected period
      switch (selectedPeriod) {
        case 'Last Week':
          // periodStart = now.clone().subtract(1, 'week').startOf('day');
          pastDate.setDate(currentDate.getDate() - 7);
          break;
        case 'Last Month':
          // periodStart = now.clone().subtract(1, 'month').startOf('day');
          pastDate.setDate(currentDate.getDate() - 30);
          break;
        case 'Last Quarter':
          // periodStart = now.clone().subtract(3, 'months').startOf('day');
          pastDate.setDate(currentDate.getDate() - 90);
          break;
        default:
          pastDate.setDate(currentDate.getDate() - 30);
        // periodStart = now.clone().subtract(1, 'month').startOf('day');
      }

      // Filter documents to include those within the date range
      this.filterMaintenanceData = this.maintenanceServiceCard.filter((x: any) => {


        const serviceDate = x?.serviceDate instanceof Timestamp ? x?.serviceDate?.toDate() : x?.serviceDate;
        const serviceDateOnly = new Date(serviceDate);
        const currentDateOnly = new Date(currentDate);
        // const currentDateOnly = new Date(currentDate?.setHours(0, 0, 0, 0));
        return serviceDateOnly && serviceDateOnly <= currentDateOnly && serviceDate >= pastDate;

        // const serviceDate = moment(x.serviceDate instanceof Date ? x.receipDate : x.receipDate?.toDate());
        // Check if serviceDate is within the specified range
        // return serviceDate.isSameOrBefore(now) && serviceDate.isSameOrAfter(periodStart);
      })
        .sort((a: any, b: any) => {
          const dateA = a.serviceDate instanceof Timestamp ? a?.serviceDate?.toDate() : a?.serviceDate;
          const dateB = b.serviceDate instanceof Timestamp ? b?.serviceDate?.toDate() : b?.serviceDate;
          // Sort by receiptDate in descending order
          
          return dateA - dateB;
        });

      // Update the length of the filtered documents
      console.log("filterDocumentRenewalData", this.filterMaintenanceData);
      this.filteredRenewalDocumentsLength = this.filterMaintenanceData.length;
      console.log("Completed Services Count:", this.filteredRenewalDocumentsLength);
      // Return the filtered and sorted data
      // return this.filterDocumentRenewalData;
    }
  }

  truncateTitle(title: string) {
    let docMaster = this?.mainListData?.find((item: { id: string }) => item.id === title);
    let titleValue = docMaster?.templateName ?? docMaster?.itemName ?? docMaster?.categoryName ?? docMaster?.faultType;
    return titleValue;
  }

  truncateTitleForService(title: string, maxLength: number = 19) {
    let docMaster = this?.mainListData?.find((item: { id: string }) => item.id === title);
    let titleValue = docMaster?.templateName ?? docMaster?.itemName ?? docMaster?.categoryName ?? docMaster?.faultType;
    return titleValue?.length > maxLength ? titleValue?.substring(0, maxLength)?.toUpperCase() + '...' : titleValue?.toUpperCase();
  }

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

  async deleteRecord(data: any, id: string, selectedVehicle: any) {
    //show confirmation dialog
    console.log("deleteRecord", data);
    console.log("filterMaintenanceData", this.filterMaintenanceData);
    let isOdometerMatch = await firstValueFrom(this.validationService.checkLastOdometerMatch(data?.odometerReading, selectedVehicle));
    console.log("isOdometerMatch", isOdometerMatch);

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
    consfirmDialogRef.afterClosed().subscribe(async result => {
      if (result) {
        const activityObj = {
          module: 'maintenance',
          page: 'maintenanceServiceEntry',
          action: 'update',
          title: 'odometer reading',
        };
        if (await isOdometerMatch) {
          console.log("delete the tyre activity, delete from odoemter history recalculate LastOdometer,TotalRunning, DriveRunning, DeadRunning by subtracting the Drive/Dead running of the activity");
          await this.vehicleServiceEntryService.deleteVehicleIssueEntry(id, selectedVehicle, isOdometerMatch);
          await this.deleteMainSchedule(data)
          await this.validationService.deleteAndRecalculate(selectedVehicle, activityObj);

          // await this.updateMaintenanceSchedule(data); old  funciton not use
        }
        else {
          console.log("else deleteVehicleIssueEntry")
          this.vehicleServiceEntryService.deleteVehicleIssueEntry(
            id,
            selectedVehicle, isOdometerMatch
          );
          await this.deleteMainSchedule(data)

          // await this.updateMaintenanceSchedule(data);old  funciton not use
        }
      }
    });
  }


  async deleteMainSchedule(formData: any) {
    console.log("formData.serviceDate", formData.serviceDate);
    console.log("formData.vehicleId", formData.vehicleId);
    let serviceList = formData?.serviceList?.filter((item: any) => item?.itemType === "Schedule");
    console.log("serviceList", serviceList)
    if (serviceList?.length > 0) {
      serviceList.forEach(async (item: any) => {
        console.log("item.itemName", item.itemName);

        const filteredData = this.filterMaintenanceData.filter((entry: any) => {
          const entryServiceDate = entry.serviceDate instanceof Timestamp ? entry.serviceDate.toDate() : entry.serviceDate;
          const formServiceDate = formData.serviceDate instanceof Timestamp ? formData.serviceDate.toDate() : formData.serviceDate
          console.log("entryServiceDate", entryServiceDate);
          const hasMatchingItem = entryServiceDate < formServiceDate && entry.vehicleId === formData.vehicleId &&
            entry.serviceList.some((service: any) =>
              service.itemName === item.itemName
            );
          console.log("hasMatchingItem", hasMatchingItem);
          return hasMatchingItem;
        }).sort((a: any, b: any) => {
          const dateA = a.serviceDate instanceof Timestamp ? a.serviceDate.toDate() : a.serviceDate;
          const dateB = b.serviceDate instanceof Timestamp ? b.serviceDate.toDate() : b.serviceDate;
          return dateB.getTime() - dateA.getTime(); // Sort descending (latest first)
        });
        console.log("Filtered Maintenance Data:", filteredData);
        const latestEntry = filteredData?.length > 0 ? filteredData?.[0] : null;
        console.log("Latest Maintenance Entry:", latestEntry);
        if (latestEntry) {
          console.log("latestEntry", latestEntry);
          let serviceList = latestEntry?.serviceList?.filter((item: any) => item?.itemType === "Schedule");
          serviceList.forEach(async (item: any) => {
            let data = {
              selectedItems: [{
                frequencyInTime: item?.frequencyInTime ?? 1,
                frequencyInTimeType: item?.frequencyInTimeType ?? 'days',
                lastPerformedKms: item?.lastPerformedKms ?? 0,
                lastPerformedDate: item?.lastPerformedDate ?? null,
                nextDueDate: item?.nextDueDate ?? null,
                nextDueKms: item?.nextDueKms ?? null,
                frequencyInKm: item?.frequencyInKm ?? null,
                priorityLevel: item?.priorityLevel ?? null,
                itemName: item?.itemName ?? null,
              }],
              isSampleMode: latestEntry.isSampleMode ?? null,
              status: item?.status ?? 'Active',
              selectedVehicle: latestEntry.vehicleId ?? null,
              id: item?.id ?? null,
            };
            console.log("updateMaintenanceSchedule", data)
            await this.updateAndDeleteMaintenanceSchedule(data)
          })
        }
        else {
          console.log("no Data", item, item?.id, formData?.numberPlate);
          this.maintenanceScheduleService.deleteMaintenanceSchedule(item?.id, formData?.numberPlate);
        }

      });
    }
  }

  async updateAndDeleteMaintenanceSchedule(formData: any = null) {
    const updateData = {
      selectedItems: formData?.selectedItems
    };
    let data = await this.backendService.updateSpecificKeyDocument('maintenanceSchedule', formData?.id, updateData)
    console.log("updateMaintenanceScheduleData", data);
  }


  async updateMaintenanceSchedule(formData: any) {
    try {
      const serviceList = formData?.documentData?.serviceList?.filter(
        (item: any) => item?.itemType === "Schedule"
      );

      if (!serviceList?.length) return;

      const serviceDate = formData?.serviceDate instanceof Timestamp
        ? formData?.serviceDate.toDate()
        : formData?.serviceDate;

      if (!serviceDate) return;

      const updatePromises = serviceList.map(async (item: any) => {
        const updateData = {
          selectedItems: [
            {
              ...item,
              nextDueDate: serviceDate,
              lastPerformedKms: formData?.odometerReading ?? 0,
            }
          ]
        };

        let data = await this.backendService.updateSpecificKeyDocument('maintenanceSchedule', item?.id, updateData)
        // return this.vehicleServiceEntryService
        //   .updateMaintenanceSchedule(item?.id, updateData)
        //   .then(() => {
        //     console.log(`Updated item ${item?.id} successfully`);
        //   })
        //   .catch((err) => {
        //     console.error(`Error updating item ${item?.id}`, err);
        //   });
      });

      await Promise.all(updatePromises);
      console.log("All updates completed successfully.");
    } catch (error) {
      console.error("Error updating maintenance schedule", error);
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next(true);
  }


  displayedColumns: string[] = [];
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  dataSource = new MatTableDataSource<VehicleServiceEntry>();
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  vehicleList: any = [];
  empList: any = [];
  originalData: VehicleServiceEntry[] = [];
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;

  // async getServiceProviderData() {
  //   const data1 = await this.locationMasterService.getGarageLocationMaster(
  //     'Garage'
  //   );
  //   const data2 = await this.vendorMasterService.getServiceCenterVendorMaster(
  //     'serviceCenter'
  //   );
  //   console.log("data2", data2);


  //   const tempArray = [...data1, ...data2];
  //   return tempArray.sort((a: any, b: any) =>
  //     (a.locationName || a.vendorName)
  //       .toUpperCase()
  //       .localeCompare((b.locationName || b.vendorName).toUpperCase())
  //   );
  // }

  async getAccessRoles() {
    try {
      console.log("this.authService.userSubject.getValue()?.uid", this.authService.userSubject.getValue()?.uid);

      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'Maintenance',
          'Maintenance Service Entry',
        );
      this.getAccessRole = data[0];
      console.log("roleBasedAuthData", data);
    } catch (error) {
      console.log('error while fetching data');
    }
  }

  chekFirstDocumentOfVehicle(vehicleId: string, issueDate: any): boolean {
    if (!this.filterMaintenanceData || this.filterMaintenanceData.length === 0) {
      return false;
    }
    // console.log('filterMaintenanceData',this.filterMaintenanceData);

    const filterVehicleData = this.filterMaintenanceData
      .filter((x: any) => x.vehicleId === vehicleId)
      .sort((a: any, b: any) => new Date(b.serviceDate).getTime() - new Date(a.serviceDate).getTime());

    // console.log('filterVehicleData',filterVehicleData);
    return filterVehicleData.length > 0 && new Date(filterVehicleData[0].serviceDate).getTime() === new Date(issueDate).getTime();
  }


  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '100vh';
    dialogConfig.height = '100vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
    };
    const dialogRef = this.dialog.open(
      VehicleServiceEntryFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`Issue Tracker Dialog result: ${result}`);
    });
  }

  // =============== for listiing Data

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  getPageSizeOptions(): number[] {
    if (this.dataSource.data.length < 20) {
      return [20];
    } else if (
      20 < this.dataSource.data.length &&
      this.dataSource.data.length < 50
    ) {
      return [20, this.dataSource.data.length];
    } else if (
      50 < this.dataSource.data.length &&
      this.dataSource.data.length < 100
    ) {
      return [20, 50, this.dataSource.data.length];
    } else {
      return [20, 50, 100, this.dataSource.data.length];
    }
  }

  openActivityLog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    Page: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '80vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.height = '90vh';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'ListPage',
      Page: Page,
    };
    const dialogRef = this.dialog.open(
      ActivityLogDetailComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`ActivitylogDetail Dialog result: ${result}`);
    });
  }

  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '90vw';
    dialogConfig.width = '90vw';
    dialogConfig.maxHeight = '100vh';
    dialogConfig.height = '100vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      id: docId,
    };

    const dialogRef = this.dialog.open(
      VehicleServiceEntryFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`VehicleServiceEntryFormComponent Dialog result: ${result}`);
    });
  }

  //set table default columns
  defaultColumns: string[] = [
    'refId',
    // 'selectedVehicle',
    'vehicle',
    'serviceDate',
    'odometerReading',
    // 'serviceProvider',
    // 'serviceProviderName',
    'action',
  ];

  // // set table columns
  columnConfigs: ColumnConfig[] = [];

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface


  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface

  exportAsExcel() {
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    XLSX.writeFile(wb, 'ReportIssueEntry.xlsx');
  }

  exportAsPDF() {
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    const json = XLSX.utils.sheet_to_json(ws);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const docDefinition: any = {
      pageSize: 'A4',
      content: [
        { text: 'Report Issue Entry', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };
    pdfMake.createPdf(docDefinition).download('Report Issue Entry' + '.pdf');
  }

  _buildTableBody(data: any[], cols: any[]) {
    const body = [];
    body.push(cols);
    data.forEach(function (row: { [x: string]: { toString: () => any } }) {
      // reg obj doesn't have forEach
      const dataRow: any[] = [];
      cols.forEach(function (column: string | number) {
        dataRow.push(row[column].toString());
      });
      body.push(dataRow);
    });
    return body;
  }

  _table(data: any, cols: any) {
    return {
      table: {
        headerRows: 1,
        body: this._buildTableBody(data, cols),
      },
    };
  }

  formatDate(date: Date) {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();
    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;
    return [day, month, year].join('/');
  }

  restoreDefaultColumns() {
    this.displayedColumns = this.defaultColumns.slice();
  }

  applySearch() {
    const searchValue = this.searchValue.trim().toLowerCase();
    if (searchValue !== '') {
      const filteredData =
        this.columnFilteringEnabled && this.activeFilters.length > 0
          ? this.dataSource.filteredData
          : this.originalData;

      const filteredAndSearchedData = filteredData.filter(data =>
        Object.values(data).some(value => {
          if (value) {
            return value.toString().toLowerCase().includes(searchValue);
          }
        })
      );
      this.dataSource.data = filteredAndSearchedData;

    } else {
      this.dataSource.data = this.originalData;
    }

  }

  applyFilterOnEnter(event: KeyboardEvent, column: string) {
    if (event.key === 'Enter') {
      event.preventDefault();
      const value = (event.target as HTMLInputElement).value;
      if (value) {
        if (!this.filters[column]) {
          this.filters[column] = [];
        }
        this.filters[column].push(value);
      }

      this.applyFilters();
      // Clear the filter input value
      const inputElement = document.getElementById(
        `filterInput_${column}`
      ) as HTMLInputElement;
      if (inputElement) {
        inputElement.value = '';
      }
    }
  }

  removeFilter(column: string, value: string) {
    if (this.filters[column]) {
      const index = this.filters[column].indexOf(value);
      if (index !== -1) {
        this.filters[column].splice(index, 1);
        if (this.filters[column].length === 0) {
          delete this.filters[column];
        }
      }
    }
    this.applyFilters();
  }

  resetFilters() {
    this.filters = {};
    this.applyFilters();
    const inputElements = document.getElementsByClassName(
      'filter-input'
    ) as HTMLCollectionOf<HTMLInputElement>;
    for (let i = 0; i < inputElements.length; i++) {
      inputElements[i].value = '';
    }
  }

  applyFilters() {
    const activeFilters = Object.entries(this.filters).reduce(
      (acc, [column, values]) => {
        if (values.length > 0) {
          acc.push({ column, values });
        }
        return acc;
      },
      [] as { column: string; values: string[] }[]
    );

    this.activeFilters = activeFilters;

    if (activeFilters.length === 0) {
      this.dataSource.filter = '';
      this.dataSource.data = this.originalData;
      this.applySearch();
      return;
    }

    this.dataSource.filterPredicate = (data: any, filter: string) => {
      const filters = JSON.parse(filter) as {
        column: string;
        values: string[];
      }[];

      for (const filterItem of filters) {
        const { column, values } = filterItem;
        let found = false;
        for (const value of values) {
          if (data[column].toLowerCase().includes(value.toLowerCase())) {
            found = true;
            break;
          }
        }
        if (!found) {
          return false;
        }
      }
      return true;
    };

    this.dataSource.filter = JSON.stringify(activeFilters);
    const searchValue = this.searchValue.trim().toLowerCase();

    if (!searchValue || searchValue === '') {
      this.applySearch();
    }
  }

  toggleColumnFiltering() {
    this.resetFilters();
    this.columnFilteringEnabled = !this.columnFilteringEnabled;
  }

  selectColumn($event: MouseEvent, col: string) {
    // prevent menu from closing
    $event.stopPropagation();
    $event.preventDefault();
    // toggle selected state on clicked column
    const index = this.displayedColumns.indexOf(col);
    if (index > -1) {
      // only splice array when item is found
      this.displayedColumns.splice(index, 1); // 2nd parameter means remove one item only
    } else {
      this.displayedColumns.splice(this.displayedColumns.length - 1, 0, col);
    }
  }

  // const matchItemLastOdometer = this.vehicleList.find((item: any) =>
  //   item.id === selectedVehicle
  // );
  // let docOdometer = data?.odometerReading;
  // let lastOdometerreading = matchItemLastOdometer?.odometerReading;
  // console.log("lastOdometerreading", lastOdometerreading);
  // console.log("docOdometer", docOdometer);
  // async deleteRecord(data: any, id: string, selectedVehicle: any) {
  //   //show confirmation dialog
  //   console.log("deleteRecord", data);
  //   let isOdometerMatch = await firstValueFrom(this.validationService.checkLastOdometerMatch(data?.odometerReading, selectedVehicle));
  //   console.log("isOdometerMatch", isOdometerMatch);

  //   const enterAnimationDuration = '225ms';
  //   const exitAnimationDuration = '225ms';
  //   const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
  //     width: '350px',
  //     enterAnimationDuration,
  //     exitAnimationDuration,
  //     data: {
  //       title: 'Are you sure?',
  //       message: 'Do you want to delete the record?',
  //       confirmButtonText: 'Yes',
  //       cancelButtonText: 'No',
  //     },
  //   });
  //   consfirmDialogRef.afterClosed().subscribe(async result => {
  //     if (result) {
  //       const activityObj = {
  //         module: 'maintenance',
  //         page: 'maintenanceServiceEntry',
  //         action: 'update',
  //         title: 'odometer reading',
  //       };
  //       if (await isOdometerMatch) {
  //         console.log("delete the tyre activity, delete from odoemter history recalculate LastOdometer,TotalRunning, DriveRunning, DeadRunning by subtracting the Drive/Dead running of the activity");
  //        await  this.vehicleServiceEntryService.deleteVehicleIssueEntry(id,selectedVehicle);
  //         this.validationService.deleteAndRecalculate(selectedVehicle,activityObj);
  //       }
  //       else {
  //         console.log("else deleteVehicleIssueEntry")
  //         this.vehicleServiceEntryService.deleteVehicleIssueEntry(
  //           id,
  //           selectedVehicle
  //         );
  //       }
  //     }
  //   });
  // }

  openViewFormDialog(docId: string): void {
    //if mobile then open router link instead of dialog
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '80vw';
    dialogConfig.width = '80vw';
    dialogConfig.maxHeight = '100vh';
    dialogConfig.height = '100vh';
    dialogConfig.enterAnimationDuration = '250ms';
    dialogConfig.exitAnimationDuration = '250ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'view',
      id: docId,
    };
    const dialogRef = this.dialog.open(
      VehicleServiceEntryFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`ReportIssueEntryForm Dialog result: ${result}`);
    });
  }

  processData() {
    let data = this.allServiceScheduleData;

    this.serviceCardInfo = [];
    this.renewalserviceCardInfo = [];
    console.log("allServiceScheduleData", data)
    data.forEach((data: any) => {
      const vehicleInfo: any = this.allVehicles.find((x: { id: any; }) => x.id == data.selectedVehicle);
      if (vehicleInfo) {
        if (data.selectedVehicle != null && data.id != null) {
          console.log("on condition");
          // this.serviceCardInfo.push({
          //   serviceItemName: data?.selectedItems?.[0]?.itemName,
          //   vehicleImg: vehicleInfo?.vehicleImg,
          //   numberPlate: vehicleInfo?.numberPlate,
          //   lastodometerReading: vehicleInfo?.odometerReading,
          //   dueDate: data?.selectedItems?.[0]?.nextDueDate?.toDate(),
          //   nextDueKms: data?.selectedItems?.[0]?.nextDueKms ?? 0,
          //   lastPerformedKms: data?.selectedItems?.[0]?.lastPerformedKms ?? 0,
          //   docId: data?.id,
          //   vehicleId: data?.selectedVehicle,
          //   status: data?.status,
          //   documentData: data
          // });
          // const dueDate = data?.selectedItems?.[0]?.nextDueDate?.toDate();
          const rawDate = data?.selectedItems?.[0]?.nextDueDate;

          const dueDate =
            rawDate instanceof Timestamp
              ? rawDate.toDate()
              : rawDate;
          const nextDueKms = data?.selectedItems?.[0]?.nextDueKms ?? 0;
          const currentKms = vehicleInfo?.odometerReading ?? 0;

          const today = new Date();

          const kmExpired = currentKms >= nextDueKms;
          const dateExpired = dueDate ? new Date(dueDate) <= today : false;

          this.serviceCardInfo.push({
            serviceItemName: data?.selectedItems?.[0]?.itemName,
            vehicleImg: vehicleInfo?.vehicleImg,
            numberPlate: vehicleInfo?.numberPlate,
            lastodometerReading: currentKms,
            dueDate: dueDate,
            nextDueKms: nextDueKms,
            lastPerformedKms: data?.selectedItems?.[0]?.lastPerformedKms ?? 0,
            docId: data?.id,
            vehicleId: data?.selectedVehicle,
            status: data?.status,

            kmExpired: kmExpired,
            dateExpired: dateExpired,

            documentData: data
          });
        }
      }
    });


    if (this.selectedVehicle && this.selectedVehicle.length > 0) {
      this.serviceCardInfo = this.serviceCardInfo.filter(
        (document: any) => this.selectedVehicle.includes(document.vehicleId)
      );
    }

    // filter by search bar
    if (this?.searchValue) {
      this.serviceCardInfo = this.serviceCardInfo.filter((x: any) =>
        x.nextDueKms?.toString().includes(this?.searchValue) ||
        x?.numberPlate?.toLowerCase().includes(this?.searchValue?.toLowerCase()) ||
        x.serviceItemName?.toLowerCase().includes(this?.searchValue?.toLowerCase()));
    }


    this.getFilteredDocuments(this.selectedPeriodUpcomingDue, 'PENDING')
    // this.getFilteredDocuments(this.selectedPeriodUpcomingDue, 'EXPIRED')
    this.getFilteredDocuments(this.selectedPeriodExpired, 'EXPIRED')
  }


  filterDataByModalChange() {

    this.processData();
    this.processDataRenewal();

  }


  processDataRenewal() {
    let data = this.maintenanceServiceData;
    // ===== BEFORE COUNT LOG =====
    console.log("Total Maintenance Entries:", data?.length || 0);
    console.log("maintenanceServiceData", data);

    this.maintenanceServiceCard = [];

    // data.forEach((serviceData: any) => {
    //   const vehicleInfo: any = this.allVehicles.find((x: { id: any; }) => x.id == serviceData.selectedVehicle);
    //   console.log("vehicleInfo", vehicleInfo);
    //   if (vehicleInfo) {
    //     if (serviceData.selectedVehicle != null && serviceData.id !== null) {
    //       this.maintenanceServiceCard.push({
    //         ...serviceData?.serviceList,
    //         serviceProvider: serviceData.serviceProvider,
    //         vehicleImg: vehicleInfo.vehicleImg,
    //         numberPlate: vehicleInfo.numberPlate,
    //         serviceDate: serviceData?.serviceDate?.toDate(),
    //         docId: serviceData?.id,
    //         odometerReading: serviceData?.odometerReading ?? 0,
    //         vehicleId: serviceData.selectedVehicle,
    //         // documentData: serviceData,
    //       });
    //     }
    //   }
    // });

    data.forEach((serviceData: any) => {
      const vehicleInfo: any = this.allVehicles.find((x: { id: any; }) => x.id == serviceData.selectedVehicle);
      console.log("vehicleInfo", vehicleInfo);
      if (vehicleInfo) {
        if (serviceData?.serviceList?.length > 0) {
          console.log("serviceData.serviceList", serviceData);
          this.maintenanceServiceCard.push({
            serviceList: serviceData?.serviceList,
            serviceProvider: serviceData?.serviceProvider ?? null,
            vehicleImg: vehicleInfo.vehicleImg ?? null,
            numberPlate: vehicleInfo.numberPlate ?? null,
            serviceDate: serviceData?.serviceDate?.toDate() ?? null,
            docId: serviceData?.id ?? null,
            odometerReading: serviceData?.odometerReading ?? 0,
            vehicleId: serviceData?.selectedVehicle ?? null,
            isSampleMode: serviceData?.isSampleMode ?? null,
            // documentData: serviceData,
          });
        }
      }
    });

    console.log("maintenanceServiceCard", this.maintenanceServiceCard);
    // Scheduled services = total records in maintenanceSchedule
    const scheduledCount = this.allServiceScheduleData?.length || 0;

    // Unscheduled = service entries minus scheduled vehicles
    const unscheduledCount = this.maintenanceServiceData?.length - scheduledCount;

    console.log("Scheduled Services Count (From maintenanceSchedule):", scheduledCount);
    console.log("Unscheduled Services Count:", unscheduledCount);
    // ===== AFTER COUNT LOG =====

    // // Scheduled services (has Schedule itemType)
    // const scheduledCount = data.filter((x: any) =>
    //   x?.serviceList?.some((item: any) => item?.itemType === "Schedule")
    // ).length;

    // // Unscheduled services (no Schedule itemType)
    // const unscheduledCount = data.filter((x: any) =>
    //   !x?.serviceList?.some((item: any) => item?.itemType === "Schedule")
    // ).length;

    // console.log("Scheduled Services Count:", scheduledCount);
    // console.log("Unscheduled Services Count:", unscheduledCount);
    console.log("this?.searchValue", this?.searchValue);


    if (this.selectedVehicle && this.selectedVehicle.length > 0) {
      this.maintenanceServiceCard = this.maintenanceServiceCard.filter(
        (document: any) => this.selectedVehicle.includes(document.vehicleId)
      );
    }

    console.log("maintenanceServiceCard includes selectedVehicle Data", this.maintenanceServiceCard);


    // filter by search bar
    if (this?.searchValue) {
      this.maintenanceServiceCard = this.maintenanceServiceCard.filter((x: any) =>
        x?.odometerReading == this?.searchValue ||
        x?.numberPlate.toLowerCase()?.includes(this?.searchValue?.toLowerCase()) ||
        x?.serviceProvider?.toLowerCase()?.includes(this?.searchValue?.toLowerCase()));
    }

    if (this.maintenanceServiceCard) {
      this.getFilteredMaintenanceServiceDocuments(this.selectedPeriodCompleted);
    }

  }

}

