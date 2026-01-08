import { ScrollStrategy, ScrollStrategyOptions } from '@angular/cdk/overlay';
import { Component, ElementRef, ViewChild } from '@angular/core';
import {
  MatDialog,
  MatDialogRef,
  MatDialogConfig,
} from '@angular/material/dialog';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as XLSX from 'xlsx';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { PetroCardFormComponent } from '../petro-card/petro-card-form/petro-card-form.component';
import { PetroCardService } from '../petro-card/petro-card.service';
import { VendorMasterService } from '../vendor-master/vendor-master.service';
import { InspectionsEntryFormComponent } from './inspections-entry-form/inspections-entry-form.component';
import { FuelEntryMaster } from 'src/app/shared/interfaces/fuel-entry';
import { InspectionsEntryService } from './inspections-entry.service';
import { Timestamp } from '@angular/fire/firestore';
import { VehicleRegisterService } from '../vehicle-register/vehicle-register.service';
import { EmployeeMasterService } from '../employee-master/employee-master.service';
// import { InspectionEntryService } from '../inspection-entry/inspection-entry.service';
import { InspectionsEntry } from 'src/app/shared/interfaces/inspections-entry';
import { InspectionTemplateService } from '../inspection-template/inspection-template.service';
import { InspectionItemMasterService } from '../inspection-item-master/inspection-item-master.service';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { firstValueFrom } from 'rxjs';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { InspectionScheduleService } from '../inspection-schedule/inspection-schedule.service';
import * as moment from 'moment';
import { UploadService } from 'src/app/shared/services/upload.service';
import { ReportService } from 'src/app/shared/services/report.service';
import { ServiceCategoryMasterService } from '../service-category-master/service-category-master.service';
@Component({
  selector: 'app-inspections-entry',
  templateUrl: './inspections-entry.component.html',
  styleUrls: ['./inspections-entry.component.scss'],
})
export class InspectionsEntryComponent {
  filterInspectionData: any;
  InspectionData: any;
  filterInspectionTemplateData: any;
  InspectiontemplateData: any;
  InspectionTemplateData: any;
  faultItems: any[] = [];
  checkfirstDocumentOfVehicleByListing(arg0: any, arg1: any, arg2: any): any {
    throw new Error('Method not implemented.');
  }
  displayedColumns: string[] = [];
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  scrollStrategy: ScrollStrategy;
  dataSource = new MatTableDataSource<InspectionsEntry>();
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  originalData: InspectionsEntry[] = [];
  allInspectionData: any = [];
  searchValue = '';
  // set table columns
  columnConfigs: ColumnConfig[] = [];
  vendorData: any[] = [];
  vehicleList: any[] = [];
  fuelStationList: any[] = [];
  driverList: any[] = [];
  petroCards: any[] = [];
  templateList: any[] = [];
  inspectionItemsList: any[] = [];
  vehicleModel: any[] = [];
  vehicleMake: any[] = [];

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;

  getAccessRole: any;
  overview: any;
  checklist: any;
  photos: any;
  faultData: any;
  categoryData: any
  faultItemList: any;
  constructor(
    public dialog: MatDialog,
    private vendorMasterService: VendorMasterService,
    private vehicleRegisterService: VehicleRegisterService,
    private employeeMasterService: EmployeeMasterService,
    private inspectionItems: InspectionItemMasterService,
    private inspectionsEntryService: InspectionsEntryService,
    private inspectionTemplateService: InspectionTemplateService,
    private inspectionScheduleService: InspectionScheduleService,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public rolesBasedAuthService: RolesBasedAuthService,
    public authService: AuthService,
    public uploadService: UploadService,
    public reportService: ReportService,
    private validationService: ValidationService,
    public createFormDialogRef: MatDialogRef<PetroCardFormComponent>,
    public categoryMasterService: ServiceCategoryMasterService
  ) {
    this.categoryMasterService.getAllCategoryMaster().subscribe(data => {
      this.categoryData = data;
    });
    this.scrollStrategy = this.scrollStrategyOptions.noop();
    this.getTemplateList();
    this.getInspectionItems();
  }

  //set table default columns
  defaultColumns: string[] = [
    'referenceNumber',
    'inspectionDate',
    'formType',
    'inspectorName',
    // 'inspector',
    // 'vehicle',
    'vehicleName',
    // 'template',
    'status',
    'items',
    'action',
  ];




  // Logic for edit view delte 
  checkFirstInspectionOfVehicle(vehicleId: string, inspectionDate: any, templateId: any = null): boolean {
    // console.log("vehicleId, inspectionDate, templateId",vehicleId, inspectionDate, templateId)

    if (!this.filterInspectionTemplateData || this.filterInspectionTemplateData.length === 0) {
      // console.log("filterDocumentRenewalData false");
      return false;
    }
    const filterVehicleData = this.filterInspectionTemplateData
      .filter((x: any) => x.vehicleId === vehicleId && x.template === templateId)
      .sort((a: any, b: any) => new Date(b.inspectionDate).getTime() - new Date(a.inspectionDate).getTime());

    // console.log("filterVehicleData",type,vehicleId,receiptDate,filterVehicleData)
    const result = filterVehicleData.length > 0 && new Date(filterVehicleData[0].inspectionDate).getTime() === new Date(inspectionDate).getTime();
    // console.log("filterDocumentRenewalData result",result);
    return result
  }


  //logic 2
  checkFirstInspectionOfVehicleByListing(vehicleId: string, inspectionDate: any, title: any = null): boolean {

    if (!this.InspectiontemplateData || this.InspectionTemplateData.length === 0) {
      // console.log("filterDocumentRenewalData false");
      return false;
    }
    const filterVehicleData = this.InspectionTemplateData
      .filter((x: any) => x.vehicleId === vehicleId && x.TemplateId === title)
      .sort((a: any, b: any) => new Date(b.inspectionDate).getTime() - new Date(a.inspectionDate).getTime());

    // console.log("filterVehicleData",type,vehicleId,receiptDate,filterVehicleData)
    const result = filterVehicleData.length > 0 && new Date(filterVehicleData[0].inspectionDate).getTime() === new Date(inspectionDate).getTime();
    // console.log("filterDocumentRenewalData result",result);
    return result
  }


  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  async ngOnInit() {
    //===
    this.inspectionsEntryService.getFaultAllFaults().subscribe(data => {
      this.faultItems = data || [];
    });
    //===
    this.vehicleList = await firstValueFrom(this.vehicleRegisterService.getAllVehicleMaster());
    let data = await firstValueFrom(this.employeeMasterService.getAllEmployeeMaster())
    this.vehicleMake = await firstValueFrom(this.vehicleRegisterService.vehicleMakes())
    this.vehicleModel = await firstValueFrom(this.vehicleRegisterService.vehicleModels())
    this.driverList = data.filter(
      (element: any) =>
        element.status === 'Active' && element.type === 'employee'
    );
    this.getAccessRoles()
    this.getDatasource()
    this.displayedColumns = this.defaultColumns.slice();
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;

    this.vendorMasterService
      .getServiceCenterVendorMaster('fuel')
      .then((data: any) => {
        this.vendorData = data;
      });
    this.columnConfigs = [
      {
        columnDef: 'referenceNumber',
        header: 'Reference Number',
        cell: (element: InspectionsEntry) => `${element.referenceNumber}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'inspectionDate',
        header: 'Inspection Date',
        cell: (element: InspectionsEntry) => {
          const date: any = element.inspectionDate instanceof Timestamp ? element.inspectionDate?.toDate() : element.inspectionDate;
          if (date) {
            return `${this.formatDate(date)}`;
          } else return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      // {
      //   columnDef: 'vehicle',
      //   header: 'Vehicle Number',
      //   cell: (element: InspectionsEntry) => {
      //     const matchingVehicle = this.vehicleList.find(
      //       (x: any) => x.id === element.vehicle
      //     );
      //     return matchingVehicle ? matchingVehicle.numberPlate : '-';
      //   },
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'vehicleName',
        header: 'Vehicle Number',
        cell: (element: InspectionsEntry) => `${element.vehicleName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'formType',
        header: 'Inspection Type',
        cell: (element: InspectionsEntry) => {
          if (element.formType === 'unschedule') return 'Unschedule';
          if (element.formType === 'schedule') return 'Schedule';
          return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'odometerReading',
        header: 'Odometer Reading (km)',
        cell: (element: InspectionsEntry) => `${element.odometerReading}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'status',
        header: 'Status',
        cell: (element: InspectionsEntry) => `${element.status}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      // {
      //   columnDef: 'inspector',
      //   header: 'Inspector',
      //   cell: (element: InspectionsEntry) => {
      //     const fuelVal = this.driverList.find(
      //       (x: any) => x.id === element.inspector
      //     );
      //     return fuelVal ? fuelVal.name : '-';
      //   },
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'inspectorName',
        header: 'Inspector',
        cell: (element: InspectionsEntry) => `${element.inspectorName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      // {
      //   columnDef: 'template',
      //   header: 'Template',
      //   cell: (element: InspectionsEntry) => {
      //     const matchingVehicle = this.templateList.find(
      //       (x: any) => x.id === element.template
      //     );
      //     return matchingVehicle ? matchingVehicle.templateName : '-';
      //   },
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'items',
        header: 'Items',
        cell: (element: InspectionsEntry) => {
          const matchingItems = element.itemList.map((item: any) => {
            const matchingItem = this.inspectionItemsList.find(
              (x: any) => x.id === item.item
            );
            return {
              item: matchingItem ? matchingItem.itemName : '-',
            };
          });
          return matchingItems.length > 0
            ? matchingItems.map(x => `${x.item}`).join(', ')
            : '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
    ];
  }

  getDatasource() {
    // this.inspectionsEntryService.getAllInspectionsEntry("both").subscribe((data: any) => {
    //   let itemArray = data

    //   itemArray.forEach((item: any) => {
    //     const vehicle = this.vehicleList.find((x: any) => x.id === item.vehicle);
    //     item['vehicleName'] = vehicle ? vehicle.numberPlate : null
    //     const date = item?.inspectionDate instanceof Timestamp ? item?.inspectionDate?.toDate() : item?.inspectionDate;
    //     item.inspectionDate = date ?? null;
    //   })

    //   itemArray.forEach((item: any) => {
    //     const inspector = this.driverList.find((x: any) => x.id === item.inspector);
    //     item['inspectorName'] = inspector ? inspector.name : null
    //   })

    //   itemArray.sort((a: any, b: any) => {
    //     return b.inspectionDate - a.inspectionDate
    //   })


    //   console.log('data', itemArray);
    //   this.originalData = itemArray as InspectionsEntry[];
    //   this.dataSource.data = [...this.originalData];
    //   this.allInspectionData = JSON.parse(JSON.stringify(this.originalData));

    //   this.applyFilters();
    // });

    this.inspectionsEntryService.getAllInspectionsEntry("both").subscribe((data: any) => {
      let itemArray = data;

      // ✅ Step 1: Add vehicle & date info
      itemArray.forEach((item: any) => {
        const vehicle = this.vehicleList.find((x: any) => x.id === item.vehicle);
        item['vehicleName'] = vehicle ? vehicle.numberPlate : null;

        const date = item?.inspectionDate instanceof Timestamp
          ? item?.inspectionDate.toDate()
          : item?.inspectionDate;
        item.inspectionDate = date ?? null;
      });

      // ✅ Step 2: Add inspector info
      itemArray.forEach((item: any) => {
        const inspector = this.driverList.find((x: any) => x.id === item.inspector);
        item['inspectorName'] = inspector ? inspector.name : null;
      });

      // ✅ Step 3: Sort by inspectionDate (descending)
      itemArray.sort((a: any, b: any) => b.inspectionDate - a.inspectionDate);

      console.log('data', itemArray);

      // ✅ Step 4: Always update current table data
      this.originalData = itemArray as InspectionsEntry[];
      this.dataSource.data = [...this.originalData];

      // ✅ Step 6: Apply filters (works with updated data)
      this.applyFilters();
    });

  }
  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  getTemplateList() {
    this.inspectionTemplateService
      .getAllInspectionTemplate()
      .subscribe((data: any) => {
        this.templateList = data;
      });
  }

  async getAccessRoles() {
    try {
      console.log("this.authService.userSubject.getValue()?.uid", this.authService.userSubject.getValue()?.uid);

      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'Inspection',
          'inspectionEntry',
        );
      this.getAccessRole = data[0];
      console.log("roleBasedAuthData", data);
    } catch (error) {
      console.log('error while fetching data');
    }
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

  getInspectionItems() {
    this.inspectionItems.getAllItemMaster().subscribe((data: any) => {
      this.inspectionItemsList = data;
    });
  }

  numberWithCommas(x: any) {
    const indianCurrencyFormatter = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const formattedValue = indianCurrencyFormatter.format(x);
    return formattedValue.replace('.00', '');
  }

  deleteSingleRecord(id: string, element: any) {
    //show confirmation dialog
    const enterAnimationDuration = '225ms';
    const exitAnimationDuration = '225ms';
    const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '350px',
      enterAnimationDuration,
      exitAnimationDuration,
      data: {
        title: 'Are you sure?',
        message: `Do you want to delete this record?`,
        confirmButtonText: 'Yes',
        cancelButtonText: 'No',
      },
    });
    console.log('element', element);
    consfirmDialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.inspectionsEntryService
          .getInspectionsEntry(id)
          .then((success1: any) => {
            console.log('success1', success1);
            const filteredData = success1.itemList.filter(
              (item: any) => item.uuid !== element.uuid
            );
            success1.itemList = filteredData;
            this.inspectionsEntryService
              .updateInspectionsEntry(id, success1)
              .then((success2: any) => {
                console.log('success2', success2);
              })
              .catch((err: any) => {
                console.log('error', err);
              });
          })
          .catch((err: any) => {
            console.log('err', err);
          });
      }
    });
  }

  getFuelStation() {
    this.vendorMasterService
      .getServiceCenterVendorMaster('fuel')
      .then((data: any) => {
        this.fuelStationList = data;
        this.vendorData = data;
      })
      .catch((error: any) => {
        console.log('error', error);
      });
  }

  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      title: 'entry',
      canDelete: this.getAccessRole.canDelete
    };
    const dialogRef = this.dialog.open(
      InspectionsEntryFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`PetroCardForm Dialog result: ${result}`);
    });
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  openViewFormDialog(docId: string): void {
    //if mobile then open router link instead of dialog
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = '250ms';
    dialogConfig.exitAnimationDuration = '250ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'view',
      id: docId,
    };
    const dialogRef = this.dialog.open(
      InspectionsEntryFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`InspectionsEntryFormComponent Dialog result: ${result}`);
    });
  }

  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      id: docId,
      title: 'entry',
      canDelete: this.getAccessRole.canDelete
    };

    const dialogRef = this.dialog.open(
      InspectionsEntryFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`InspectionsEntryFormComponent Dialog result: ${result}`);
    });
  }

  async deleteRecord(id: string, element: any) {
    console.log("element", element)
    this.allInspectionData = this.originalData.map(item => ({ ...item }));
    //show confirmation dialog
    let isOdometerMatch = await firstValueFrom(this.validationService.checkLastOdometerMatch(element?.inspectionDate, element?.vehicle));
    const enterAnimationDuration = '225ms';
    const exitAnimationDuration = '225ms';
    const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '350px',
      enterAnimationDuration,
      exitAnimationDuration,
      data: {
        title: 'Are you sure?',
        message: ` Do you want to delete this record?`,
        confirmButtonText: 'Yes',
        cancelButtonText: 'No',
      },
    });
    consfirmDialogRef.afterClosed().subscribe(async (result) => {
      if (result) {
        // this.inspectionsEntryService.deleteInspectionsEntry(
        console.log("allInspectionData", this.allInspectionData)
        let filterInspection = this.allInspectionData.filter((x: any) => x.vehicle == element.vehicle && x.template == element.template)?.sort((a: any, b: any) => {
          return b.inspectionDate - a.inspectionDate
        })
        console.log("filterInspection", filterInspection);
        if (filterInspection?.length > 1) {
          this.inspectionScheduleService.getInspectionScheduleByVehicle(element?.vehicle).then(async (data: any) => {
            let inspectionSchedule = data?.[0];
            console.log("getInspectionScheduleByVehicle data", data);
            let templateList = inspectionSchedule?.templateList;
            console.log("getInspectionScheduleByVehicle templateList", templateList);
            console.log("formData.template:", element?.template);

            // find the template object (this returns a reference to the object inside templateList)
            let filterByTemplate = templateList?.find(
              (x: any) => x?.template && x?.template?.trim() === element?.template?.trim()
            );
            console.log("filterByTemplate (found)", filterByTemplate);
            if (filterByTemplate) {
              templateList = templateList.map((x: any) => {
                if (x?.template?.trim() === element?.template?.trim()) {
                  let frequencyInTime = Number(x?.frequencyInTime) || 1;
                  let frequencyInTimeType = (x?.frequencyInTimeType || 'days')
                    .toString()
                    .trim()
                    .toLowerCase();

                  let inspectionDate =
                    filterInspection?.[1]?.inspectionDate instanceof Timestamp
                      ? filterInspection?.[1]?.inspectionDate?.toDate()
                      : filterInspection?.[1]?.inspectionDate;

                  console.log("filterInspection?.[1]?.inspectionDate", inspectionDate)

                  const nextDueDate = moment(inspectionDate)
                    .add(frequencyInTime, frequencyInTimeType)
                    .toDate();

                  return {
                    ...x,
                    nextDueDate,
                    lastPerformedDate: inspectionDate,
                    lastPerformedKms: element?.odometerReading ?? null,
                  };
                }
                return x;
              });
              // inspectionSchedule.templateList = templateList;
              console.log("Updated templateList:", templateList);
              let data = {
                templateList: templateList
              };
              let success = await this.validationService.updateSpecificKeyDocumentOfVehicle('inspectionSchedule', inspectionSchedule?.id, data);
              console.log("success", success);
            }
          })
        } else {
          this.inspectionScheduleService
            .getInspectionScheduleByVehicle(element?.vehicle)
            .then(async (data: any) => {
              let inspectionSchedule = data?.[0];
              console.log("getInspectionScheduleByVehicle data", data);
              let templateList = inspectionSchedule?.templateList;
              console.log("getInspectionScheduleByVehicle templateList", templateList);
              console.log("formData.template:", element?.template);

              // find the template object (this returns a reference to the object inside templateList)
              templateList = templateList.filter(
                (x: any) => !(x?.template && x?.template?.trim() === element?.template?.trim())
              );

              console.log("filterByTemplate (found)", templateList);
              let updatedData = {
                templateList: templateList
              };
              let success = await this.validationService.updateSpecificKeyDocumentOfVehicle('inspectionSchedule', inspectionSchedule?.id, updatedData);
            });
        }
        await this.inspectionsEntryService.deleteInspectionsEntryWithFlag(id, element, isOdometerMatch);
      }
    });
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
          if (data[column]?.toLowerCase().includes(value.toLowerCase())) {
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

  downloadAsPDF(item: any) {
    this.validationService.showLoader = true;
    const promises: any = [
      this.getOverview(item),
      this.getChecklist(item.itemList),
      this.getPhotosPromise(item),
      this.getFaultDetails(item),
    ];
    Promise.all(promises)
      .then(() => {
        this.generatePDF();
      })
      .catch(error => {
        console.log('error', error);
      });
  }

  getOverview(item: any) {
    const matchingVehicle = this.vehicleList.find(
      (x: any) => x.id === item.vehicle
    );
    const vehicle = matchingVehicle
      ? `${matchingVehicle.numberPlate}, ${matchingVehicle.yearOfManufacture} - ${this.getMake(matchingVehicle.makeListId)} ${this.getModel(matchingVehicle.modelListId)} `
      : '-';
    const driver = this.driverList.find((x: any) => x.id === item.inspector);
    let inspectionDate = item?.inspectionDate instanceof Date ? item.inspectionDate : item?.inspectionDate?.toDate ? item.inspectionDate.toDate() : item.inspectionDate
    this.overview = {
      date: item?.inspectionDate ? this.formatDate(inspectionDate) : null,
      odometerReading: item.odometerReading,
      formType: item.formType === 'schedule' ? 'Schedule' : 'Unschedule',
      vehicle,
      driver: driver ? driver.name : '-',
      result: item.result === 'repairNeeded' ? 'Repair Needed' : 'Completed',
      totalFaults: item.totalFault,
      referenceNumber: item.referenceNumber,
    };
  }

  getMake(makeId: string) {
    return this.vehicleMake.find(x => x.id == makeId)?.value;
  }

  getModel(modelId: string) {
    return this.vehicleModel.find(x => x.id == modelId)?.value;
  }

  getChecklist(items: any) {
    const result: any = [];
    items.forEach((item: any) => {
      const itemListDataItem = this.inspectionItemsList.find(
        (i: any) => i.id === item.item
      );
      const categoryName =
        this.categoryData?.find((category: any) => category.id === item.category)
          ?.categoryName || '';
      result.push({
        category: categoryName,
        item: itemListDataItem?.itemName || '',
        status: item.status,
        comment: item.comment,
      });
    });
    result.sort((a: any, b: any) => {
      if (a.category.toLowerCase() < b.category.toLowerCase()) return -1;
      if (a.category.toLowerCase() > b.category.toLowerCase()) return 1;
      if (a.item.toLowerCase() < b.item.toLowerCase()) return -1;
      if (a.item.toLowerCase() > b.item.toLowerCase()) return 1;
      return 0;
    });
    this.checklist = result;
  }

  getPhotosPromise(item: any): Promise<any> {
    const result: any = [];
    item.itemList.forEach((item: any) => {
      const itemListDataItem = this.inspectionItemsList.find(
        (i: any) => i.id === item.item
      );
      if (item.file) {
        item.file.forEach((element: any) => {
          result.push({
            photo: element,
            item: itemListDataItem?.itemName || '',
            status:
              item.status === 'pass'
                ? 'Pass'
                : item.status === 'fail'
                  ? 'Fail'
                  : 'N/A',
          });
        });
      }
    });
    const promises = result.map((item: any) =>
      this.uploadService.getFileUpload(item.photo)
    );
    return Promise.all(promises).then((files: any) => {
      files.forEach(async (file: any, index: any) => {
        result[index].file = await file;
      });
      this.photos = result;
    });
  }

  // getFaultDetails(item: any) {
  //   console.log('item to be', item);
  //   this.faultItemList = item?.itemList?.filter(
  //     (item: any) => item.status === 'fail'
  //   );
  //   this.checkForFaultEntry(item);
  //   this.faultItemList = this.faultItemList.map((item: any) => ({
  //     issueDescription: item?.faultItem?.issueDescription,
  //     issueType: item?.faultItem?.issueType
  //       ? this.categoryData?.find(
  //         (category: any) => category.id === item?.faultItem?.issueType
  //       )?.categoryName || ''
  //       : '',
  //     item: item?.faultItem?.item,
  //     priorityLevel: item?.faultItem?.priorityLevel,
  //   }));
  // }

  //===
 
  getFaultDetails(item: any) {

  const failedItems =
    item?.itemList?.filter((x: any) => x.status === 'fail') ?? [];

  this.faultItemList = failedItems.map((el: any) => {

    const inspectionItemObj = this.inspectionItemsList.find(
      (i: any) => i.id === el.item
    );
    const itemName = inspectionItemObj?.itemName || '';
    const comment = el.comment?.trim() || '';

    const faultItem = el.faultItem ?? {};
    const faultTypeObj =
      faultItem?.faultType && this.faultItems?.length
        ? this.faultItems.find((f: any) => f.id === faultItem.faultType)
        : null;

    return {
      issueDescription: itemName,
      issueType:
        faultItem?.issueType
          ? this.categoryData?.find(
              (c: any) => c.id === faultItem.issueType
            )?.categoryName || ''
          : '',
      item: faultTypeObj?.faultType || '-',

      priorityLevel:
        faultItem?.priorityLevel || 'Low',
    };
  });

  console.log('FINAL faultItemList:', this.faultItemList);
}

  //===

  // checkForFaultEntry(item: any) {
  //   if (item.result === 'repairNeeded' && item.totalFault > 0) {
  //     if (this.faultItemList.length > 0) {
  //       this.faultItemList.map((element: any) => {
  //         element.faultItem = {
  //           refDate: element?.faultItem?.refDate ?? item?.inspectionDate,
  //           dateReported:
  //             element?.faultItem?.dateReported ?? item?.inspectionDate,
  //           issueDescription: element?.faultItem?.comment
  //             ? element?.faultItem?.comment
  //             : element?.comment
  //               ? element?.comment
  //               : '',
  //           issueType: element?.faultItem?.category ?? element?.category,
  //           selectedVehicle: item?.vehicle,
  //           priorityLevel: element?.faultItem?.priorityLevel ?? 'Low',
  //           reportedBy: item?.inspector,
  //           beforeFix: element?.faultItem?.beforeFix
  //             ? element?.faultItem?.beforeFix
  //             : element?.file
  //               ? element?.file
  //               : null,
  //           item: element?.faultItem?.item ?? 'fault1',
  //           faultItemId: element?.faultItem?.faultItemId ?? null,
  //         };
  //       });
  //     }
  //   }
  // }

  async generatePDF() {
    const company = this.reportService?.companyDetails[0];
    const obj: any = {
      header: `Inspection Entry`,
      layout: 'portrait',
      companyName: company?.companyName ?? '',
      companyLogo: company?.companyLogo ?? '',
      tempalate: 'inspection-report',
    };
    obj['data'] = {
      overview: this.overview,
      checklist: this.checklist,
      photos: this.photos,
      faultItemList: this.faultItemList,
    };
    console.log('obj', obj);
    this.reportService.exportAsPDF(obj).subscribe({
      next: data => {
        const dataArray: any = Object.values(data.data);
        try {
          const uint8Array = new Uint8Array(dataArray);
          const blob = new Blob([uint8Array], {
            type: 'application/pdf',
          });
          const url = window.URL.createObjectURL(blob);
          // const scale = 1.3;
          // const pdfUrlWithScale = `${url}#zoom=${scale * 100}`;
          // this.pdfBlobUrl =
          //   this.sanitizer.bypassSecurityTrustResourceUrl(pdfUrlWithScale);
          // this.cdRef.detectChanges();
          const a = document.createElement('a');
          a.href = url;
          a.download = `inspection-report.pdf`;
          a.style.display = 'none';
          document.body.appendChild(a);
          a.click();
          setTimeout(() => {
            window.open(url, '_blank');
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
          }, 0);
          this.validationService.showLoader = false;
        } catch (error) {
          this.validationService.showLoader = false;
          console.error('Error generating PDF:', error);
        }
      },
    });
  }


  exportAsExcel() {
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    XLSX.writeFile(wb, 'FuelEntry.xlsx');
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
        { text: 'Fuel Entry', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };
    pdfMake.createPdf(docDefinition).download('Fuel Entry' + '.pdf');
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

  getBadgeColor(cellValue: string) {
    if (cellValue === 'Unschedule' || cellValue === 'Inactive') {
      return 'text-soft-danger';
    } else if (cellValue === 'Schedule' || cellValue === 'Active') {
      return 'text-soft-success';
    } else return;
  }

  toggleColumnFiltering() {
    this.resetFilters();
    this.columnFilteringEnabled = !this.columnFilteringEnabled;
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

  chekFirstDocumentOfVehicleByListing(vehicleId: string, inspectionDate: any, title: any = null): boolean {
    if (!this.originalData || this.originalData.length === 0) {
      return false;
    }

    const filterVehicleData: any = this.originalData
      .filter((x: any) => x?.vehicle === vehicleId && x?.template === title)
      .sort((a: any, b: any) => {
        const dateA = a?.inspectionDate instanceof Date
          ? a.inspectionDate
          : a?.inspectionDate?.toDate
            ? a.inspectionDate.toDate()
            : new Date(a.inspectionDate);

        const dateB = b?.inspectionDate instanceof Date
          ? b.inspectionDate
          : b?.inspectionDate?.toDate
            ? b.inspectionDate.toDate()
            : new Date(b.inspectionDate);

        return dateB.getTime() - dateA.getTime(); // latest first
      });


    if (filterVehicleData.length === 0) return false;

    const latestInspectionDate = filterVehicleData[0].inspectionDate instanceof Date
      ? filterVehicleData[0].inspectionDate
      : filterVehicleData[0].inspectionDate?.toDate
        ? filterVehicleData[0].inspectionDate.toDate()
        : new Date(filterVehicleData[0].inspectionDate);

    const compareDate =
      inspectionDate instanceof Date
        ? inspectionDate
        : inspectionDate?.toDate
          ? inspectionDate.toDate()
          : new Date(inspectionDate);

    const result =
      latestInspectionDate.getTime() === compareDate.getTime();

    return result;
  }

}
