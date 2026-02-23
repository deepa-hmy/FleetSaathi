import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  ViewChild,
} from '@angular/core';
import { IssueTrackerFormComponent } from './issue-tracker-form/issue-tracker-form.component';
import {
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { ScrollStrategy, ScrollStrategyOptions } from '@angular/cdk/overlay';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { ReportIssueEntry } from 'src/app/shared/interfaces/reoprt-issue-entry';
import { EmployeeMasterService } from '../employee-master/employee-master.service';
import { ReportIssueEntryFormComponent } from '../report-issue-entry/report-issue-entry-form/report-issue-entry-form.component';
import { ReportIssueEntryComponent } from '../report-issue-entry/report-issue-entry.component';
import { ReportIssueEntryService } from '../report-issue-entry/report-issue-entry.service';
import { ServiceCategoryMasterService } from '../service-category-master/service-category-master.service';
import { VehicleRegisterService } from '../vehicle-register/vehicle-register.service';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as XLSX from 'xlsx';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { IssueTrackerService } from './issue-tracker.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { firstValueFrom } from 'rxjs';
import { ValidationService } from 'src/app/shared/services/validation.service';
// import * as _ from 'lodash';
@Component({
  selector: 'app-issue-tracker',
  templateUrl: './issue-tracker.component.html',
  styleUrls: ['./issue-tracker.component.scss'],
})
export class IssueTrackerComponent {
  // userVehicles: DocumentData[];
  constructor(
    public dialog: MatDialog,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public createFormDialogRef: MatDialogRef<ReportIssueEntryComponent>,
    public categoryMasterService: ServiceCategoryMasterService,
    public vehicleMasterService: VehicleRegisterService,
    public empMasterService: EmployeeMasterService,
    public reportIssueEntryService: ReportIssueEntryService,
    public cdRef: ChangeDetectorRef,
    public issueTrackerService: IssueTrackerService,
    public toasterService: ToasterService,
    private backendService: BackendService,
    private validationService: ValidationService
  ) {
    this.scrollStrategy = this.scrollStrategyOptions.noop();
  }
  displayedColumns: string[] = [];
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  scrollStrategy: ScrollStrategy;
  dataSource = new MatTableDataSource<ReportIssueEntry>();
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  vehicleList: any = [];
  faultData: any = [];
  empList: any[] = [];
  originalData: ReportIssueEntry[] = [];
  searchValue = '';
  // progressList: any = []
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;

  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      title: 'tracker',
    };
    const dialogRef = this.dialog.open(
      ReportIssueEntryFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.getTableData();   // 🔥 ADD THIS
      }
    });
  }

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
    data: any,
    docId: string,
    refId: string
  ): void {
    console.log("data", data);
    console.log("docId", docId);
    console.log("refId", refId);

    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      title: 'tracker',
      id: docId,
      refId: refId,
      selectedVehicle: data.selectedVehicle,
    };

    const dialogRef = this.dialog.open(
      ReportIssueEntryFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.getTableData();   // 🔥 ADD THIS
      }
    });
  }

  //set table default columns
  defaultColumns: string[] = [
    'issueReference',
    'selectedVehicle',
    'issueType',
    'faultType',
    'issueDescription',
    'priorityLevel',
    'faultStatus',
    'dateReported',
    'reportedBy',
    // 'status',
    // 'assignedTo',
    'action',
  ];

  // set table columns
  columnConfigs: ColumnConfig[] = [];
  categoryData: any[] = [];

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  async ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.columnConfigs = [
      {
        columnDef: 'issueReference',
        header: 'Fault Ref#',
        cell: (element: ReportIssueEntry) => `${element.refId}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'refDate',
        header: 'Reference Date',
        cell: (element: ReportIssueEntry) => {
          const date: any = element.refDate;
          if (date && date instanceof Timestamp) {
            return this.formatDate(date.toDate());
          } else return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'selectedVehicle',
        header: 'Vehicle',
        cell: (element: ReportIssueEntry) => {
          const matchingVehicle = this.vehicleList.find(
            (x: any) => x.id === element.selectedVehicle
          );
          return matchingVehicle ? matchingVehicle.numberPlate : '';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'dateReported',
        header: 'Date Reported',
        cell: (element: ReportIssueEntry) => {
          const gstWEF: any = element.dateReported;
          if (gstWEF && gstWEF instanceof Timestamp) {
            return this.formatDate(gstWEF.toDate());
          } else return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'issueType',
        header: 'Category',
        cell: (element: ReportIssueEntry) => {
          const matchingType = this.categoryData.find(
            (x: any) => x.id === element.issueType
          );
          return matchingType ? matchingType.categoryName : '';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'faultType',
        header: 'Fault Type',
        cell: (element: any) => {
          // return `element`;
          const matchingType = this.faultData.find(
            (x: any) => x.id === element.faultType
          );
          return matchingType ? matchingType.faultType : '';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'issueDescription',
        header: 'Description',
        cell: (element: ReportIssueEntry) => `${element.issueDescription ?? '-'}`,
        // cell: (element: ReportIssueEntry) => this.shortenParagraph(element,),
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'priorityLevel',
        header: 'Priority Level',
        cell: (element: ReportIssueEntry) => `${element.priorityLevel}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'faultStatus',
        header: 'Status',
        cell: (element: ReportIssueEntry) => `${element.faultStatus}`,
        // cell: (element: ReportIssueEntry) => `${element.status}`,
        // cell: (element: ReportIssueEntry) => `${this.fetchIssueStatus(element.id)}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      // {
      //   columnDef: 'assignedTo',
      //   header: 'Assiged To',
      //   cell: (element: ReportIssueEntry) => '-',
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'reportedBy',
        header: 'Reported By',
        cell: (element: ReportIssueEntry | any) => {
          const matchingEmp = this.empList.find(
            (x: any) => x.id === element.reportedBy
          );
          return matchingEmp ? matchingEmp?.name : '';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
    ];
    // this.reportIssueEntryService.getAllReportIssueEntry().subscribe(data => {
    //   console.log("data reports",data);
    //   this.originalData = data as ReportIssueEntry[];
    //   this.dataSource.data = data as ReportIssueEntry[];
    //   this.applyFilters();
    // });
    this.empList = await firstValueFrom(this.empMasterService.getAllEmployeeMaster())
    this.vehicleList = await firstValueFrom(this.vehicleMasterService.getAllVehicleMaster())
    this.categoryData = await firstValueFrom(this.categoryMasterService.getAllCategoryMaster())
    this.faultData = await firstValueFrom(this.issueTrackerService.getAllfaultMaster())
    console.log("faultData", this.faultData);
    // Now call getTableData
    this.getTableData();
    // this.issueTrackerService.getAllIssueProgressUpdates().subscribe(async (data: any) => {
    //   this.progressList = data
    //   console.log("progressList", this.progressList);
    // })


  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  async ngAfterViewInit() {
    // this.backendService.getAllVehicleMasterOfLoggedInUser().subscribe((data) => {
    //   console.log("this.userVehicles", data);
    //   this.userVehicles = data
    // })
  }

  getTableData() {
    console.log(" getTableData CALLED (LIVE MODE)");
    this.issueTrackerService.getAllfaultMaster().subscribe(faults => {
      this.faultData = faults;
      this.reportIssueEntryService
        .getAllReportIssueEntry()
        .subscribe(data => {

          console.log("LIVE data received:", data.length);

          const typedData = data as ReportIssueEntry[];

          typedData.forEach((item: any) => {

            const category = this.categoryData.find(
              (c: any) => c.id === item.issueType
            );
            item['categoryName'] = category ? category.categoryName : null;

            const fault = this.faultData.find(
              (f: any) => f.id === item.faultType
            );
            item['faultName'] = fault ? fault.faultType : null;

            const employee = this.empList.find(
              (e: any) => e.id === item.reportedBy
            );
            item['employeName'] = employee ? employee.name : null;

            const vehicle = this.vehicleList.find(
              (v: any) => v.id === item.selectedVehicle
            );
            item['numberPlate'] = vehicle ? vehicle.numberPlate : null;
          });

          this.originalData = typedData;

          this.dataSource = new MatTableDataSource<ReportIssueEntry>([
            ...typedData
          ]);

          setTimeout(() => {
            this.dataSource.paginator = this.paginator;
            this.dataSource.sort = this.sort;
          });

          this.applyFilters();
          this.cdRef.detectChanges();
          console.log("UI UPDATED WITHOUT REFRESH");
        });
    });
  }


  shortenParagraph(paragraph: string, wordLimit: number) {
    const words = paragraph.split(" ");

    // If the number of words is less than or equal to the limit, return the full paragraph
    if (words.length <= wordLimit) {
      return paragraph;
    }

    // Take only the specified number of words and join them with spaces
    const shortened = words.slice(0, wordLimit).join(" ");

    // Append ellipsis to indicate truncation
    return `${shortened}...`;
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

  getBadgeColor(cellValue: string) {
    // Define different colors for each option
    if (cellValue === 'Open' || cellValue === 'High') {
      return 'text-soft-danger';
    } else if (cellValue === 'Medium' || cellValue === 'Inprogress') {
      return 'text-soft-warning';
    } else if (cellValue === 'Low' || cellValue === 'Resolved') {
      return 'text-soft-success';
    } else {
      return 'text-soft-dark';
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

      // const filteredDataWithId = filteredData.map(data => {
      //   const newData = { ...data };
      //   newData.issueType = this.categoryData.find(
      //     (x: any) => x.id === data.issueType
      //   )?.categoryName;
      //   newData.reportedBy = this.empList.find(
      //     (x: any) => x.id === data.reportedBy
      //   )?.name;
      //   newData.selectedVehicle = this.vehicleList.find(
      //     (x: any) => x.id === data.selectedVehicle
      //   )?.numberPlate;
      //   return newData;
      // });

      console.log('filteredData', filteredData);

      // const matchedIndices = filteredData.reduce(
      //   (indices, data, index) => {
      //     const matchesSearch = Object.values(data).some((value: any) => {
      //       if (value) {
      //         return value.toString().toLowerCase().includes(searchValue);
      //       }
      //       return false;
      //     });

      //     if (matchesSearch) {
      //       indices.push(index);
      //     }
      //     return indices;
      //   },
      //   [] as number[]
      // );

      // const filteredDataResults = filteredData.filter((_, index) =>
      //   matchedIndices.includes(index)
      // );
      // this.dataSource.data = filteredDataResults;

      const filteredAndSearchedData = filteredData.filter(data =>
        Object.values(data).some(value =>
          value?.toString().toLowerCase().includes(searchValue)
        )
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

  deleteRecord(id: string, data: any) {
    //show confirmation dialog
    const matchingVehicle = this.vehicleList.find(
      (x: any) => x.id === data.selectedVehicle
    );
    let name = matchingVehicle ? matchingVehicle.numberPlate : ''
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
        this.reportIssueEntryService.deleteReportIssueEntry(id, name);
      }
    });
  }

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  openManageFormDialog(docId: string) {
    //if mobile then open router link instead of dialog
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '80vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = '250ms';
    dialogConfig.exitAnimationDuration = '250ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'manage',
      id: docId,
    };
    const dialogRef = this.dialog.open(IssueTrackerFormComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`ReportIssueEntryForm Dialog result: ${result}`);
    });
  }

  // async fetchIssueStatus(itemId: string) {
  //   const data = await this.progressList.filter((item: any) => item.issueId === itemId)
  //   console.log(data);

  //   // return data[0]
  // }

  openViewFormDialog(docId: string, refId: string): void {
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
      refId: refId,
      selectedVehicle: this.dataSource.data.find(
        (x: any) => x.id === docId
      )?.selectedVehicle,
    };
    console.log('data in model', dialogConfig.data);
    const dialogRef = this.dialog.open(
      ReportIssueEntryFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`ReportIssueEntryForm Dialog result: ${result}`);
    });
  }
}
