import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  ViewChild,
} from '@angular/core';
import { FormBuilder } from '@angular/forms';
import {
  MatDialogRef,
  MatDialog,
  MatDialogConfig,
} from '@angular/material/dialog';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { UtilityService } from 'src/app/shared/services/utility.service';
import { EmployeeMasterService } from '../employee-master/employee-master.service';
import { MaintenanceScheduleService } from '../maintenance-schedule/maintenance-schedule.service';
import { MaintenanceTemplateService } from '../maintenance-template/maintenance-template.service';
import { ServiceItemMasterFormComponent } from '../service-item-master/service-item-master-form/service-item-master-form.component';
import { ServiceItemMasterService } from '../service-item-master/service-item-master.service';
import { VehicleRegisterService } from '../vehicle-register/vehicle-register.service';
import { MaintenanceScheduleFormComponent } from '../maintenance-schedule/maintenance-schedule-form/maintenance-schedule-form.component';
import { InspectionFormComponent } from './inspection-schedule-form/inspection-form.component';
import { InspectionScheduleService } from './inspection-schedule.service';
import { MatTableDataSource } from '@angular/material/table';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as XLSX from 'xlsx';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { Timestamp } from '@angular/fire/firestore';
import { InspectionTemplateService } from '../inspection-template/inspection-template.service';
import { result } from 'lodash';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';

@Component({
  selector: 'app-inspection-schedule',
  templateUrl: './inspection-schedule.component.html',
  styleUrls: ['./inspection-schedule.component.scss'],
})
export class InspectionScheuleComponent {
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  @ViewChild('filterValue1') filterValue1: any;
  action: string;
  tempVehicleList: any = [];
  vehicleList: any = [];
  selectedVehicle: any;
  dataSource = new MatTableDataSource<any>();
  originalData: any[];
  columnConfigs: ColumnConfig[] = [];
  displayedColumns: string[] = [];
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  filters: { [key: string]: string[] } = {};
  searchValue = '';
  templateList: any[];
  getAccessRole: any;

  //set table default columns
  defaultColumns: string[] = [
    'templateName',
    'lastPerformedDate',
    'nextDueDate',
    // 'status',
    'docStatus',
    'action',
  ];

  constructor(
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<ServiceItemMasterFormComponent>,
    public itemMasterService: ServiceItemMasterService,
    public maintenanceTemplateService: MaintenanceTemplateService,
    public maintenanceScheduleService: MaintenanceScheduleService,
    public vehicleMasterService: VehicleRegisterService,
    public empMasterService: EmployeeMasterService,
    public inspectionScheduleService: InspectionScheduleService,
    public inspectionTemplateService: InspectionTemplateService,
    public utilityService: UtilityService,
    private cdRef: ChangeDetectorRef,
    public dialog: MatDialog,
    private rolesBasedAuthService: RolesBasedAuthService,
    private authService: AuthService,
  ) {
    this.vehicleMasterService.getAllVehicleMaster().subscribe(data => {
      this.vehicleList = data;
    });
    this.inspectionTemplateService
      .getAllInspectionTemplate()
      .subscribe(data => {
        this.templateList = data;
      });

    this.getAccessRoles()
  }

  async getAccessRoles() {
    try {
      console.log("this.authService.userSubject.getValue()?.uid", this.authService.userSubject.getValue()?.uid);

      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'Inspection',
          'Inspection Schedule',
        );
      this.getAccessRole = data[0];
      console.log("roleBasedAuthData", data);
    } catch (error) {
      console.log('error while fetching data');
    }
  }

  ngOnInit(): void {
    this.initializeData();
    this.displayedColumns = this.defaultColumns.slice();
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;

    this.columnConfigs = [
      {
        columnDef: 'templateName',
        header: 'Template Name',
        // cell: (element: any) => {
        //   const matchingVehicle = this.templateList.find(
        //     (x: any) => x.id === element.template
        //   );
        //   return matchingVehicle ? matchingVehicle.templateName : '';
        // },
        cell: (element: any) => `${element.templateName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'lastPerformedDate',
        header: 'Last Performed Date',
        cell: (element: any) => {
          const date: any = element.lastPerformedDate;
          if (date && date instanceof Timestamp) {
            // return this.formatDate(date.toDate());
            return this.formatDate?.call(this, date.toDate()); 
          } else return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'nextDueDate',
        header: 'Next Due Date',
        cell: (element: any) => {
          const date: any = element?.nextDueDate;
          if (date && date instanceof Timestamp) {
            return this.formatDate(date.toDate());
          } else return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'frequencyInTime',
        header: 'Frequency (In Time)',
        cell: (element: any) =>
          `${element.frequencyInTime} ${element?.frequencyInTimeType}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'frequencyInKm',
        header: 'Frequency (In Kms)',
        cell: (element: any) => `${element?.frequencyInKm} Km`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      // {
      //   columnDef: 'status',
      //   header: 'Status',
      //   cell: (element: any) => `${element?.status}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'docStatus',
        header: 'Inspection Status',
        cell: (element: any) => `${this.getInspectioinStatus(element?.nextDueDate)}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
    ];
  }

  getInspectioinStatus(dueDate: any) {
    const nextDueDate = dueDate instanceof Timestamp ? dueDate.toDate() : dueDate;
    const today = new Date();
    const next15Days = new Date(today);
    next15Days.setDate(today.getDate() + 15);
    // console.log("today", today)
    // console.log("nextDueDate", nextDueDate)
    // console.log("next30Days", next15Days)
    if (nextDueDate < today) {
      return "EXPIRED";
    }
    else if (nextDueDate <= next15Days) {
      return "UPCOMING";
    }
    else {
      return "COMPLETED";
    }
  }

  initializeData() {
    // forkJoin({
    //   CategoryData: firstValueFrom(this.vehicleService.getVehicleCategories()),
    // }).subscribe(
    //   (results) => {
    //     this.vehicleCategorieData = results.vehicleCategories;
    //     this.vehicleMake = results.vehicleMakes;
    //     this.vehicleModel = results.vehicleModels;
    //     this.vehicleTypeMasterData = results.vehicleTypeMaster;

    //     console.log('All data initialized:', results);
    //     this.getAllVehicleMasterOfLoggedIn();

    //   },
    //   (error) => {
    //     console.error('Error initializing data:', error);
    //   }
    // );

    this.inspectionTemplateService
      .getAllInspectionTemplate("Active").subscribe(data => {
        this.templateList = data;

        this.getAllInspectionScheduleByVehicleId()
      });
  }

  getAllInspectionScheduleByVehicleId() {
    this.inspectionScheduleService
      .getInspectionScheduleByVehicle(this?.selectedVehicle?.id)
      .then((data: any) => {

        let itemArray = data && data[0].templateList
        console.log("data", itemArray, data);


        itemArray.forEach((item: any) => {
          const template = this.templateList.find((x: any) => x.id === item.template)
          item['templateName'] = template ? template.templateName : null
        })

        this.originalData = data && data[0]?.templateList.filter((x: any) => x.status !== "Delete").sort((x: any, y: any) => x?.templateName.localeCompare(y?.templateName));
        this.dataSource.data = data && data[0]?.templateList.filter((x: any) => x.status !== "Delete").sort((x: any, y: any) => x?.templateName.localeCompare(y?.templateName));
        this.cdRef.detectChanges();
      })
      .catch((error: any) => {
        console.log('error', error);
      });
  }



  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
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

  onFilterApplied(flag: string) {
    if (flag === 'filterValue1') {
      const filterText = (
        this.filterValue1.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();
      this.tempVehicleList = this.vehicleList.filter(
        (x: any) =>
          (x.yearOfManufacture &&
            x.yearOfManufacture
              .toString()
              .trim()
              .toLowerCase()
              .includes(filterText)) ||
          x.make.trim().toLowerCase().includes(filterText) ||
          x.model.trim().toLowerCase().includes(filterText) ||
          x.numberPlate.trim().toLowerCase().includes(filterText) ||
          x.vehicleTypeMaster.trim().toLowerCase().includes(filterText)
      );
    }
  }

  // applyFilters() {
  //   const activeFilters = Object.entries(this.filters).reduce(
  //     (acc, [column, values]) => {
  //       if (values.length > 0) {
  //         acc.push({ column, values });
  //       }
  //       return acc;
  //     },
  //     [] as { column: string; values: string[] }[]
  //   );

  //   this.activeFilters = activeFilters;

  //   if (activeFilters.length === 0) {
  //     this.dataSource.filter = '';
  //     this.dataSource.data = this.originalData;
  //     this.applySearch();
  //     return;
  //   }

  //   this.dataSource.filterPredicate = (data: any, filter: string) => {
  //     const filters = JSON.parse(filter) as {
  //       column: string;
  //       values: string[];
  //     }[];

  //     for (const filterItem of filters) {
  //       const { column, values } = filterItem;
  //       let found = false;
  //       for (const value of values) {
  //         if (data[column].toLowerCase().includes(value.toLowerCase())) {
  //           found = true;
  //           break;
  //         }
  //       }
  //       if (!found) {
  //         return false;
  //       }
  //     }
  //     return true;
  //   };

  //   this.dataSource.filter = JSON.stringify(activeFilters);
  //   const searchValue = this.searchValue.trim().toLowerCase();

  //   if (!searchValue || searchValue === '') {
  //     this.applySearch();
  //   }
  // }
//   getAllInspectionScheduleByVehicleId() {
//   this.inspectionScheduleService
//     .getInspectionScheduleByVehicle(this?.selectedVehicle?.id)
//     .then((data: any) => {
//       let templateList = data && data[0]?.templateList || [];

//       // ✅ Map and enhance each item with templateName and converted dates
//       templateList = templateList.map((item: any) => {
//         const template = this.templateList.find((x: any) => x.id === item.template);

//         return {
//           ...item,
//           templateName: template ? template.templateName : null,
//           lastPerformedDate: item?.lastPerformedDate?.toDate?.() || item?.lastPerformedDate || null,
//           nextDueDate: item?.nextDueDate?.toDate?.() || item?.nextDueDate || null,
//         };
//       });

//       // ✅ Filter deleted and sort by templateName
//       this.originalData = templateList
//         .filter((x: any) => x.status !== "Delete")
//         .sort((a: any, b: any) => a.templateName?.localeCompare(b.templateName));

//       this.dataSource.data = [...this.originalData];

//       this.cdRef.detectChanges();
//     })
//     .catch((error: any) => {
//       console.log('error', error);
//     });
// }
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
      let fieldValue = data[column];

      // ✅ Format date fields before comparing
      if (column === 'lastPerformedDate' || column === 'nextDueDate') {
        if (fieldValue instanceof Date) {
          fieldValue = this.formatDate(fieldValue);
        } else if (fieldValue?.toDate) {
          fieldValue = this.formatDate(fieldValue.toDate());
        } else {
          fieldValue = '';
        }
      }

      let found = false;
      for (const value of values) {
        if (
          fieldValue &&
          fieldValue.toString().toLowerCase().includes(value.toLowerCase())
        ) {
          found = true;
          break;
        }
      }

      if (!found) return false;
    }
    return true;
  };

  this.dataSource.filter = JSON.stringify(activeFilters);

  const searchValue = this.searchValue.trim().toLowerCase();
  if (!searchValue || searchValue === '') {
    this.applySearch();
  }
}


  applySearch() {
    const searchValue = this.searchValue.trim().toLowerCase();
    if (searchValue !== '') {
      const filteredData =
        this.columnFilteringEnabled && this.activeFilters.length > 0
          ? this.dataSource.filteredData
          : this.originalData;
      const filteredDataWithId = filteredData.map((data: any) => {
        const newData: any = { ...data };
        newData.templateName = this.templateList.find(
          (x: any) => x.id === data.template
        )?.templateName;
        return newData;
      });
      const matchedIndices = filteredDataWithId.reduce(
        (indices, data, index) => {
          const matchesSearch = Object.values(data).some((value: any) => {
            if (value) {
              return value.toString().toLowerCase().includes(searchValue);
            }
            return false;
          });

          if (matchesSearch) {
            indices.push(index);
          }
          return indices;
        },
        [] as number[]
      );
      const filteredDataResults = filteredData.filter((_, index) =>
        matchedIndices.includes(index)
      );
      this.dataSource.data = filteredDataResults;
    } else {
      this.dataSource.data = this.originalData;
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

  restoreDefaultColumns() {
    this.displayedColumns = this.defaultColumns.slice();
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

  toggleColumnFiltering() {
    this.resetFilters();
    this.columnFilteringEnabled = !this.columnFilteringEnabled;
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

  selectColumn($event: MouseEvent, col: string) {
    $event.stopPropagation();
    $event.preventDefault();
    const index = this.displayedColumns.indexOf(col);
    if (index > -1) {
      this.displayedColumns.splice(index, 1);
    } else {
      this.displayedColumns.splice(this.displayedColumns.length - 1, 0, col);
    }
  }

  deleteRecord(doc: any) {
    //show confirmation dialog
    const enterAnimationDuration = '225ms';
    const exitAnimationDuration = '225ms';
    const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '350px',
      enterAnimationDuration,
      exitAnimationDuration,
      data: {
        title: 'Are you sure?',
        message: 'Do you want to remove the record?',
        confirmButtonText: 'Yes',
        cancelButtonText: 'No',
      },
    });
    consfirmDialogRef.afterClosed().subscribe(result => {
      if (result) {
        const obj: any = {
          vehicle: this.selectedVehicle.id,
          templateList: doc.template,
          action: 'delete',
        };
        this.inspectionScheduleService
          .createInspectionSchedule(<any>obj)
          .then(result => {
            if (!result) return;
            // this.inspectionScheduleService
            //   .getInspectionScheduleByVehicle(this.selectedVehicle?.id)
            //   .then((data: any) => {
            //     this.originalData = data && data[0]?.templateList;
            //     this.dataSource.data = data && data[0]?.templateList;
            //     this.cdRef.detectChanges();
            //   })
            //   .catch((error: any) => {
            //     console.log('error', error);
            //   });
            this.getAllInspectionScheduleByVehicleId()
          })
          .catch(error => {
            console.log('error', error);
          });
      }
    });
  }

  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    doc: string
  ) {
    console.log(
      'update doc',
      doc,
      enterAnimationDuration,
      exitAnimationDuration
    );
    //open maintenance template form dialog
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '70vw';
    dialogConfig.maxWidth = '70vw';
    dialogConfig.maxHeight = '70vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      vehicle: this.selectedVehicle,
      templateList: this.originalData || [],
      data: doc,
      canDelete: this.getAccessRole.canDelete
    };
    const dialogRef = this.dialog.open(InspectionFormComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`Inspection Schedule Form Dialog result: ${result}`);
      // if (!result) return;
      // this.inspectionScheduleService
      //   .getInspectionScheduleByVehicle(this.selectedVehicle.id)
      //   .then((data: any) => {
      //     console.log('data', data);
      //     this.originalData = data && data[0]?.templateList;
      //     this.dataSource.data = data && data[0]?.templateList;
      //     this.cdRef.detectChanges();
      //   })
      //   .catch((error: any) => {
      //     console.log('error', error);
      //   });
      this.getAllInspectionScheduleByVehicleId()
    });
  }

  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    //open maintenance template form dialog
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '70vw';
    dialogConfig.maxWidth = '70vw';
    dialogConfig.maxHeight = '70vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      vehicle: this.selectedVehicle,
      templateList: this.originalData || [],
      canDelete: this.getAccessRole.canDelete
    };
    const dialogRef = this.dialog.open(InspectionFormComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`Inspection Schedule Form Dialog result: ${result}`);
      if (!result) return;
      // this.inspectionScheduleService
      //   .getInspectionScheduleByVehicle(this.selectedVehicle.id)
      //   .then((data: any) => {
      //     console.log('data', data);
      //     this.originalData = data && data[0]?.templateList;
      //     this.dataSource.data = data && data[0]?.templateList;
      //     this.cdRef.detectChanges();
      //   })
      //   .catch((error: any) => {
      //     console.log('error', error);
      //   });
      this.getAllInspectionScheduleByVehicleId()
    });
  }

  applyFilter(event: Event, flag: string) {
    if (flag === 'filterValue1') {
      const filterText = (
        this.filterValue1.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();
      console.log('flag', flag);
      this.tempVehicleList = this.vehicleList.filter(
        (x: any) =>
          x.numberPlate.trim().toLowerCase().includes(filterText) ||
          x.vehicleTypeMaster.trim().toLowerCase().includes(filterText)
      );
    }
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  onInputBlur(flag: string) {
    if (this.filterValue1) {
      this.filterValue1.nativeElement.value = '';
    }
  }

  async onInputFocus(flag: string) {
    if (flag === 'filterValue1') {
      console.log('flag', flag);
      this.tempVehicleList = this.vehicleList;
    }
  }

  selectVehicle(element: any) {
    console.log('element', element);
    this.selectedVehicle = element;
    this.tempVehicleList = [];
    // this.filterValue1.nativeElement.value = '';
    // this.inspectionScheduleService
    //   .getInspectionScheduleByVehicle(element.id)
    //   .then((data: any) => {
    //     console.log('data', data);
    //     this.originalData = data && data[0]?.templateList;
    //     this.dataSource.data = data && data[0]?.templateList;
    //     this.cdRef.detectChanges();
    //   })
    //   .catch((error: any) => {
    //     console.log('error', error);
    //   });
    this.initializeData()
  }

  deSelectVehicle(element: any) {
    this.selectedVehicle = undefined;
    this.tempVehicleList = this.vehicleList;
    this.originalData = [];
    this.dataSource.data = [];
  }

  exportAsExcel() {
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    XLSX.writeFile(wb, 'ReportIssueTracker.xlsx');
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
        { text: 'Report Issue Tracker', style: 'header' },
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


  getBgColor(cellValue: string): string {
    // if (value === 'status') {
    if (cellValue === 'Active') {
      return 'text-soft-success';
    } else if (cellValue === 'Inactive') {
      return 'text-soft-dark';
    } else {
      return 'text-soft-primary';
    }

  }
}
