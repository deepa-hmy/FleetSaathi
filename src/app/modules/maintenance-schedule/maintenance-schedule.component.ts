import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ScrollStrategyOptions, ScrollStrategy } from '@angular/cdk/overlay';
import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  ViewChild,
} from '@angular/core';
import {
  MatDialog,
  MatDialogRef,
  MatDialogConfig,
} from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as XLSX from 'xlsx';
import { MaintenanceScheduleFormComponent } from './maintenance-schedule-form/maintenance-schedule-form.component';
import { MaintenanceScheduleService } from './maintenance-schedule.service';
import { MaintenanceSchedule, MaintenanceScheduleList } from 'src/app/shared/interfaces/maintenance-schedule';
import { VehicleRegisterService } from '../vehicle-register/vehicle-register.service';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { Subject, Subscription, takeUntil } from 'rxjs';
import { RolesBasedAuthorization } from 'src/app/shared/interfaces/roles-based-auth';
import { DocumentScheduleService } from '../document-schedule/document-schedule.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { MaintenanceServiceFormComponent } from './maintenance-service-form/maintenance-service-form.component';
import { MaintenanceTemplateService } from '../maintenance-template/maintenance-template.service';
import { ServiceItemMasterService } from '../service-item-master/service-item-master.service';
@Component({
  selector: 'app-maintenance-schedule',
  templateUrl: './maintenance-schedule.component.html',
  styleUrls: ['./maintenance-schedule.component.scss'],
})
export class MaintenanceScheduleComponent {
  getAccessRole: any;
  itemListData: { type: string; }[];
  maintenanceListData: { type: string; }[];
  mainListData: any[];
  constructor(
    private documentScheduleService: DocumentScheduleService,
    public dialog: MatDialog,
    public cdRef: ChangeDetectorRef,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public createFormDialogRef: MatDialogRef<MaintenanceScheduleComponent>,
    public vehicleMasterService: VehicleRegisterService,
    public maintenanceScheduleService: MaintenanceScheduleService,
    public vehicleService: VehicleRegisterService,
    public authService: AuthService,
    public rolesBasedAuthService: RolesBasedAuthService,
    public itemMasterService: ServiceItemMasterService,
    public maintenanceTemplateService: MaintenanceTemplateService,
  ) {
    this.scrollStrategy = this.scrollStrategyOptions.noop();

    this.itemMasterService.getAllItemMaster().subscribe(data => {
      this.itemListData = data.map(x => ({ ...x, type: 'Item' }));
      console.log("this.itemListData", this.itemListData);

      // this.mainListData = [
      //   ...new Set([...this.mainListData, ...this.itemListData]),
      // ];
    });

  }
  scrollStrategy: ScrollStrategy;
  vehicleList: any = [];
  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    //open maintenance template form dialog
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      // action: 'edit',
      vehicle: this.selectedVehicle,
      canDelete: this.getAccessRole?.canDelete
    };
    const dialogRef = this.dialog.open(
      // MaintenanceScheduleFormComponent,
      MaintenanceServiceFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`MaintenanceTemplateForm Dialog result: ${result}`);
    });
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string, element: any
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
      id: element.id,
      canDelete: this.getAccessRole?.canDelete,
      element

    };

    const dialogRef = this.dialog.open(
      // MaintenanceScheduleFormComponent,
      MaintenanceServiceFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`Maintenance Template Form Dialog result: ${result}`);
      this.filterVehicle(this.selectedVehicleId);
    });
  }

  //set table default columns
  defaultColumns: string[] = ['vehicleNo', 'itemName', 'lastPerformedKms', 'frequencyInTime', 'action'];
  // defaultColumns: string[] = ['selectedVehicle', 'itemName', 'lastPerformedKms', 'frequencyInTime', 'action'];

  // set table columns
  columnConfigs: ColumnConfig[] = [];

  //set table columns
  displayedColumns: string[] = [];
  dataSource = new MatTableDataSource<MaintenanceScheduleList>();
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  searchValue = '';
  originalData: any[] = [];
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;

  destroy$: Subject<boolean> = new Subject<boolean>();
  dataSourceSub: Subscription;
  accessRoles: RolesBasedAuthorization;
  action: string;
  // Values
  selectedVehicleId = '';
  selectedVehicle: any = undefined;
  searchTerm = '';
  tempVehicleList: any[] = [];
  @ViewChild('filterValue1') filterValue1: any;

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngOnInit() {
    this.getAccessRoles()
    if (this.filterValue1) {
      this.filterValue1.nativeElement.focus(); // Set focus to the input
    }
    this.displayedColumns = this.defaultColumns.slice();
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    // this.maintenanceScheduleService
    //   .getAllMaintenanceSchedule()
    //   .subscribe(data => {
    //     console.log('data of table', data);
    //     this.originalData = data as MaintenanceScheduleList[];
    //     this.dataSource.data = data as MaintenanceScheduleList[];
    //     this.applyFilters();
    //   });

    this.displayedColumns = [...this.defaultColumns];
    this.vehicleService
      .getAllVehicleMaster()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          console.log({ res });
          this.vehicleList = res;
          this.tempVehicleList = res;
        },
        error: err => {
          console.log(err);
        },
      });

    this.maintenanceTemplateService
      .getAllMaintenanceTemplate()
      .subscribe(data => {
        this.maintenanceListData = data.map(x => ({ ...x, type: 'Template' }));
        console.log("this.maintenanceListData", this.maintenanceListData);

        this.mainListData = [
          ...new Set([...this.itemListData, ...this.maintenanceListData]),
        ];
        this.originalData = [
          ...new Set([...this.itemListData, ...this.maintenanceListData]),
        ];
        console.log("this.mainListData", this.mainListData);

      });

    this.vehicleMasterService.getAllVehicleMaster().subscribe(data => {
      this.vehicleList = data;
    });
    this.columnConfigs = [
      // {
      //   columnDef: 'selectedVehicle',
      //   header: 'Vehicle Name',
      //   cell: (element: MaintenanceSchedule) => {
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
        columnDef: 'itemName',
        header: 'Service Item List',
        // cell: (element: MaintenanceScheduleList) =>
        //   `${element.selectedItems.map(item => {
        //     return item.itemName;
        //   })}`,
        // cell: (element: any) => `${element?.itemName}`,
        cell: (element: any) => {
          const name = this.mainListData?.find((item) => item.id === element?.selectedItems[0]?.itemName)
          // return name ? name.itemName || name.templateName : ''
          return element.itemName || name ? name.itemName || name.templateName : ''
        },
        // `${element.selectedItem[0].itemName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'vehicleNo',
        header: 'Vehicle Name',
        // cell: (element: MaintenanceScheduleList) =>
        //   `${element.selectedItems.map(item => {
        //     return item.itemName;
        //   })}`,
        cell: (element: any) => `${element?.vehicleNo}`,
        // `${element.selectedItem[0].itemName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      // {
      //   columnDef: 'itemName',
      //   header: 'Service Item List',
      //   // cell: (element: MaintenanceScheduleList) =>
      //   //   `${element.selectedItems.map(item => {
      //   //     return item.itemName;
      //   //   })}`,
      //   cell: (element: any) => {
      //     const name = this.mainListData.find((item) => item.id === element?.selectedItems[0]?.itemName)
      //     return name ? name.itemName || name.templateName : ''
      //   },
      //   // `${element.selectedItem[0].itemName}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'lastPerformedDate',
        header: 'Last Performed Date',
        // cell: (element: any) => `${element.selectedItem[0].lastPerformedDate}`,
        cell: (element: any) => {
          const gstWEF: any = element?.selectedItems[0]?.lastPerformedDate;
          if (gstWEF && gstWEF instanceof Timestamp) {
            return this.formatDate(gstWEF.toDate());
          } else return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'lastPerformedKms',
        header: 'Last Performed Kms',
        cell: (element: any) => `${element?.selectedItems[0]?.lastPerformedKms}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'frequencyInTime',
        header: 'Frequency In Time',
        cell: (element: any) => `${element?.selectedItems[0]?.frequencyInTime}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'frequencyInKms',
        header: 'Frequency In Kms',
        cell: (element: any) => `${element?.selectedItems[0]?.frequencyInKms}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'nextDueDate',
        header: 'Next Due Date',
        cell: (element: any) => {
          const gstWEF: any = element?.selectedItems[0]?.nextDueDate;
          if (gstWEF && gstWEF instanceof Timestamp) {
            return this.formatDate(gstWEF.toDate());
          } else return '-';
        },
        // `${element.selectedItem[0].nextDueDate}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'nextDueKms',
        header: 'Next Due Kms',
        cell: (element: any) => `${element?.selectedItems[0]?.nextDueKms}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      // {
      //   columnDef: 'reminderSetting',
      //   header: 'Reminder Setting',
      //   cell: (element: MaintenanceSchedule) => `${element.reminderSetting}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'priorityLevel',
        header: 'Priority Level',
        cell: (element: any) => `${element?.selectedItems[0].priorityLevel}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'status',
        header: 'Status',
        cell: (element: any) => `${element.status}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
    ];
    this.cdRef.detectChanges();
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  truncateTitle(title: string, maxLength: number = 25) {
    // console.log("title", title);
    // let docMaster = this.documentMasterData.filter(data=>data['id'] == title)
    // console.log("docMaster",docMaster[0]?.['title']);
    // let titleValue = docMaster[0]?.['title']
    return title?.length > maxLength ? title?.substring(0, maxLength) + '...' : title;
    // return titleValue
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


  formatDate(date: Date) {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();
    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;
    return [day, month, year].join('/');
  }

  getBgColor(cellValue: string, value: string): string {
    if (value === 'status') {
      if (cellValue === 'Active') {
        return 'text-soft-success';
      } else if (cellValue === 'Inactive') {
        return 'text-soft-dark';
      } else {
        return 'text-soft-primary';
      }
    } else {
      if (cellValue === 'Garage') {
        return 'text-outline-primary';
      } else if (cellValue === 'Office') {
        return 'text-outline-success';
      } else {
        return 'text-outline-info';
      }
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

  exportAsExcel() {
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    XLSX.writeFile(wb, 'ServiceSchedule.xlsx');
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
        { text: 'Service Schedule', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };
    pdfMake.createPdf(docDefinition).download('Service Schedule' + '.pdf');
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
          return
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

  // deleteRecord(id: string, name: string) {
  deleteRecord(id: string, formData: any) {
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
        // this.maintenanceScheduleService.deleteMaintenanceSchedule(id, name);
        this.maintenanceScheduleService.deleteMaintenanceScheduleWithFlag(id, formData);
        // this.maintenanceScheduleService.deleteTestingMaintenanceScheduleWithFlag(id, formData);
      }
    });
  }

  openViewFormDialog(element: any): void {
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
      id: element.id,
      element: element
    };
    const dialogRef = this.dialog.open(
      // MaintenanceScheduleFormComponent,
      MaintenanceServiceFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`MaintenanceTemplateForm Dialog result: ${result}`);
    });
  }


  OpenActivityLog(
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




  filterVehicle(value: any) {
    console.log('filterVehicle', value);
    this.selectedVehicleId = value;

    if (this.dataSourceSub) this.dataSourceSub.unsubscribe();

    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.sort.active = 'title';
    this.sort.direction = 'asc';

    // If no vehicle selected , no need to execute query;
    if (['', 'All', null, undefined].includes(this.selectedVehicleId)) {
      this.originalData = [];
      this.dataSource.data = [];
      return;
    }

    // this.dataSourceSub = this.documentScheduleService
    //   .getDocumentsWithVehicleId(this.selectedVehicleId)
    //   .pipe(takeUntil(this.destroy$))
    //   .subscribe({
    //     next: (data: MaintenanceScheduleList[]) => {
    //       this.originalData = data as MaintenanceScheduleList[];
    //       this.dataSource.data = data as MaintenanceScheduleList[];
    //       console.log('Filtered', data);
    //     },
    //     error: (error: any) => {
    //       console.log({ error });
    //     },
    //   });


    this.dataSourceSub = this.maintenanceScheduleService
      .getMaintenanceScheduleWithVehicleId(this.selectedVehicleId, "both").pipe(takeUntil(this.destroy$))
      .subscribe((data: any) => {

        let itemArray = data

        console.log('selcted vehicle id', this.selectedVehicleId);

        itemArray.forEach((item: any) => {
          const itemValue = this.originalData.find((type: any) => type.id === item.selectedItems[0].itemName);
          item['itemName'] = itemValue ? itemValue.itemName || itemValue.templateName : null;

          const vehicle = this.vehicleList.find((x: any) => x.id === item.selectedVehicle)
          item['vehicleNo'] = vehicle ? vehicle.numberPlate : null;

        });

        console.log('this.selectedVehicleId', this.selectedVehicleId);
        this.originalData = itemArray as MaintenanceScheduleList[];
        this.dataSource.data = itemArray as MaintenanceScheduleList[];
        console.log('data of table', this.dataSource.data);
        this.applyFilters();
      })
  }

  async onInputFocus(flag: string) {
    if (flag === 'filterValue1') {
      this.tempVehicleList = this.vehicleList;
    }
  }

  onInputBlur(flag: string) {
    if (flag === 'filterValue1') {
      if (this.filterValue1) {
        this.filterValue1.nativeElement.value = '';
      }
    }
  }

  applyFilter(event: Event, flag: string) {
    if (flag === 'filterValue1') {
      const filterText = (this.filterValue1.nativeElement as HTMLInputElement).value;
      this.tempVehicleList = this.vehicleList.filter((x: any) => {
        const {
          yearOfManufacture,
          make,
          model,
          numberPlate,
          vehicleTypeMaster,
        } = x;
        const searchRegExp = new RegExp(filterText, 'i');
        return searchRegExp.test([yearOfManufacture, make, model, numberPlate, vehicleTypeMaster].join("-"))
      });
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

  // Select Vehicle
  selectVehicle(element: any) {
    this.selectedVehicle = element;
    this.selectedVehicleId = element.id;
    this.tempVehicleList = []; if (this.filterValue1) {
      this.filterValue1.nativeElement.value = '';
    }
    this.filterVehicle(this.selectedVehicleId);
  }

  // Deselect Vehicle
  deSelectVehicle(element: any) {
    this.selectedVehicle = undefined;
    this.selectedVehicleId = '';
    this.tempVehicleList = this.vehicleList;
    this.filterVehicle('');
  }

  async getAccessRoles() {
    try {
      console.log("this.authService.userSubject.getValue()?.uid", this.authService.userSubject.getValue()?.uid);

      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'master',
          'maintenanceSchedule',
        );
      this.getAccessRole = data[0];
      console.log("roleBasedAuthData", data);
    } catch (error) {
      console.log('error while fetching data');
    }
  }

}
