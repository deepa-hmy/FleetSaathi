//Common Imports
import {
  AfterViewInit,
  Component,
  ElementRef,
  Inject,
  OnInit,
  ViewChild,
} from '@angular/core';
import { MatPaginator } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import {
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import {
  NoopScrollStrategy,
  ScrollStrategy,
  ScrollStrategyOptions,
} from '@angular/cdk/overlay';
import { V } from '@fullcalendar/core/internal-common';
import { Timestamp, doc } from '@angular/fire/firestore';
import { ConfirmationDialogComponent } from '../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { MatSort } from '@angular/material/sort';
import {
  CdkDragDrop,
  CdkDrag,
  CdkDropList,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { FormControl } from '@angular/forms';
import { DOCUMENT } from '@angular/common';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { Subscription } from 'rxjs';

import * as XLSX from 'xlsx';

import * as pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';

//Module Imports
import { DocumentEntryFormComponent } from './document-entry-form/document-entry-form.component';
import { DocumentRenewal } from 'src/app/shared/interfaces/document-renewal';
import { DocumentRenewalService } from './document-renewal.service';
import { VehicleRegisterService } from '../vehicle-register/vehicle-register.service';
(pdfMake as any).vfs = pdfFonts.pdfMake.vfs;

@Component({
  selector: 'app-document-renewal',
  templateUrl: './document-renewal.component.html',
  styleUrls: ['./document-renewal.component.scss'],
})
export class DocumentRenewalComponent {
  scrollStrategy: ScrollStrategy;

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    //open vehicly type master form dialog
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
      action: 'create',
    };

    const dialogRef = this.dialog.open(
      DocumentEntryFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`DocumentEntryFormComponent Dialog result: ${result}`);
    });
  }

  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string
  ): void {
    //open vehicly type master form dialog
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
      action: 'edit',
      id: docId,
    };

    const dialogRef = this.dialog.open(
      DocumentEntryFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`DocumentEntryFormComponent Dialog result: ${result}`);
    });
  }

  //list of all columns based on DocumentRenewal interface
  allColumns: string[] = [
    'vehicleNo',
    'title',
    'type',
    'status',
    'renewalFrequency',
    'renewalPeriod',
    'lastRenewal',
    'nextRenewal',
    'action',
  ];

  //set table columns
  defaultColumns: string[] = [
    'title',
    'type',
    'status',
    'renewalFrequency',
    'renewalPeriod',
    'lastRenewal',
    'nextRenewal',
    'action',
  ];

  // set table columns
  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'vehicleNo',
      header: 'Vehicle No',
      cell: (element: DocumentRenewal) => `${element.vehicleNo}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'title',
      header: 'Title',
      cell: (element: DocumentRenewal) => `${element.title}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'status',
      header: 'Status',
      cell: (element: DocumentRenewal) => `${element.status}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'type',
      header: 'Type',
      cell: (element: DocumentRenewal) => `${element.type}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'renewalFrequency',
      header: 'Renewal Frequency',
      cell: (element: DocumentRenewal) => `${element.renewalFrequency}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'renewalPeriod',
      header: 'Renewal Period',
      cell: (element: DocumentRenewal) =>
        `${this.getPeriodDisplayValue(element.renewalPeriod)}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'reminderFrequency',
      header: 'Reminder Frequency',
      cell: (element: DocumentRenewal) => `${element.reminderFrequency}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'reminderPeriod',
      header: 'Reminder Period',
      cell: (element: DocumentRenewal) =>
        `${this.getPeriodDisplayValue(element.reminderPeriod)}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'lastRenewal',
      header: 'Last Performed',
      cell: (element: DocumentRenewal) =>
        `${this.formatDate((element.lastRenewal as Timestamp).toDate())}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'nextRenewal',
      header: 'Next Due Date',
      cell: (element: DocumentRenewal) =>
        `${this.formatDate((element.nextRenewal as Timestamp).toDate())}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

  //set table columns
  displayedColumns: string[] = [];

  dataSource = new MatTableDataSource<DocumentRenewal>([]);

  // filters: { [column: string]: string } = {};
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  searchValue = '';
  selectedVehicle = null;
  dataSub: Subscription;

  originalData: DocumentRenewal[] = [];

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;

  constructor(
    public dialog: MatDialog,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public createFormDialogRef: MatDialogRef<DocumentEntryFormComponent>,
    public documentService: DocumentRenewalService,
    public vehicleService: VehicleRegisterService,
    @Inject(DOCUMENT) private document: Document
  ) {
    this.scrollStrategy = this.scrollStrategyOptions.noop();
  }

  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
  }
  getPeriodDisplayValue(period: string): string {
    const p = parseInt(period);
    if (p == 1) {
      return 'Day(s)';
    } else if (p == 30) {
      return 'Month(s)';
    } else if (p == 365) {
      return 'Year(s)';
    } else {
      return 'Day(s)';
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

  ngAfterViewInit() {
    // this.originalData = ELEMENT_DATA;
    // this.dataSource.paginator = this.paginator;
    // this.dataSource.sort = this.sort;
    // this.documentService.getAllDocuments().subscribe(data => {
    //   this.originalData = data as DocumentRenewal[];
    //   this.dataSource.data = data as DocumentRenewal[];
    //   this.applyFilters();
    // });
    this.filterVehicle(null);
    console.log('datatable', this.table.nativeElement);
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

  exportAsExcel() {
    console.log(this.table.nativeElement);
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    XLSX.writeFile(wb, 'DocumentRenewal.xlsx');
  }

  exportAsPDF() {
    console.log(this.table.nativeElement);
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    // XLSX.writeFile(wb, 'DocumentRenewal.xlsx');

    const json = XLSX.utils.sheet_to_json(ws);
    console.log('json', json);
    // const docDefinition = { content: html };

    // const docDefinition = {
    //   content: [
    //     { text: 'Tables', style: 'header' },
    //     'Official documentation is in progress, this document is just a glimpse of what is possible with pdfmake and its layout engine.',
    //     {
    //       text: 'A simple table (no headers, no width specified, no spans, no styling)',
    //       style: 'subheader',
    //     },
    //     'The following table has nothing more than a body array',
    //     {
    //       style: 'tableExample',
    //       table: {
    //         body: [
    //           ['Column 1', 'Column 2', 'Column 3'],
    //           ['One value goes here', 'Another one here', 'OK?'],
    //         ],
    //       },
    //     },
    //   ],

    //   styles: {
    //     header: {
    //       fontSize: 18,
    //       bold: true,
    //       margin: [0, 0, 0, 10],
    //     },
    //     subheader: {
    //       fontSize: 16,
    //       bold: true,
    //       margin: [0, 10, 0, 5],
    //     },
    //     tableExample: {
    //       margin: [0, 5, 0, 15],
    //     },
    //   },
    // };

    // pdfMake.createPdf(docDefinition).download('test.pdf');

    const docDefinition = {
      content: [
        { text: 'Document Renewal', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };

    pdfMake.createPdf(docDefinition).download('Document Renewal' + '.pdf');
  }

  _buildTableBody(data: any[], cols: any[]) {
    const body = [];
    body.push(cols);

    data.forEach(function (row: { [x: string]: { toString: () => any } }) {
      // reg obj doesn't have forEach
      const dataRow: any[] = [];

      cols.forEach(function (column: string | number) {
        if (row[column] !== undefined && row[column] !== null) {
          dataRow.push(row[column].toString());
        } else {
          // If cell value is undefined or null, push an empty string
          dataRow.push('');
        }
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

  filterVehicle(value: any) {
    console.log('filterVehicle', value);
    this.selectedVehicle = value;
    if (this.dataSub) this.dataSub.unsubscribe();
    if (!this.selectedVehicle || this.selectedVehicle === 'All') {
      // this.originalData = ELEMENT_DATA;
      // this.dataSource.data = ELEMENT_DATA;
      this.dataSource.paginator = this.paginator;
      this.dataSource.sort = this.sort;
      this.dataSub = this.documentService.getAllDocuments().subscribe(data => {
        this.originalData = data as DocumentRenewal[];
        this.dataSource.data = data as DocumentRenewal[];
        this.applyFilters();
      });
    } else {
      // this.originalData = ELEMENT_DATA.filter(data => data.vehicleId === value);
      // this.dataSource.data = ELEMENT_DATA.filter(
      //   data => data.vehicleId === value
      // );
      this.dataSource.paginator = this.paginator;
      this.dataSource.sort = this.sort;
      this.dataSub = this.documentService.getAllDocuments().subscribe(data => {
        this.originalData = data.filter(
          d => d['vehicleId'] === value
        ) as DocumentRenewal[];
        this.dataSource.data = data.filter(
          d => d['vehicleId'] === value
        ) as DocumentRenewal[];
        this.applyFilters();
      });
    }
  }

  applySearch() {
    const searchValue = this.searchValue.trim().toLowerCase();

    if (searchValue !== '') {
      // this.dataSource.data = this.originalData;
      // return;

      const filteredData =
        this.columnFilteringEnabled && this.activeFilters.length > 0
          ? this.dataSource.filteredData
          : this.originalData;

      const filteredAndSearchedData = filteredData.filter(data =>
        Object.values(data).some(value =>
          value.toString().toLowerCase().includes(searchValue)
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
      console.log('value', value);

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
    // this.vtmService.testQuery();
    // this.vtmService.createFilterQuery(this.filters);

    console.log('activeFilters', activeFilters);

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
      // this.displayedColumns.push(col);
    }
  }

  deleteRecord(id: string) {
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
      console.log(`Dialog result: ${result}`);
      if (result) {
        // this.documentService.deleteDocumentMaster(id);
      }
    });
  }

  openViewFormDialog(docId: string): void {
    console.log('ROW', docId);
    //open vehicly form dialog
    //if mobile then open router link instead of dialog

    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.width = '90vw';
    dialogConfig.height = '100vh';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '100vh';
    dialogConfig.enterAnimationDuration = '250ms';
    dialogConfig.exitAnimationDuration = '250ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'view',
      id: docId,
    };

    const dialogRef = this.dialog.open(
      DocumentEntryFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`DocumentMasterForm Dialog result: ${result}`);
    });
  }
}

// create dummy data accoding to DocumentMaster model
const ELEMENT_DATA: DocumentRenewal[] = [
  {
    vehicleId: '0MlGYhY5EFTw6g5rqMbp',
    vehicleNo: 'MH12AB1234',
    title: 'Insurance',
    type: 'Insurance',
    status: 'Pending',
    renewalFrequency: 1,
    renewalPeriod: 'Year',
    lastRenewal: new Date(),
    nextRenewal: new Date(),
    reminderFrequency: 1,
    reminderPeriod: 'Year',
    docUrl: 'https://www.google.com',
  },
  {
    vehicleId: '0MlGYhY5EFTw6g5rqMbp',
    vehicleNo: 'MH12AB1234',
    title: 'Insurance',
    type: 'Insurance',
    status: 'Pending',
    renewalFrequency: 1,
    renewalPeriod: 'Year',
    lastRenewal: new Date(),
    nextRenewal: new Date(),
    reminderFrequency: 1,
    reminderPeriod: 'Year',
    docUrl: 'https://www.google.com',
  },
  {
    vehicleId: '0MlGYhY5EFTw6g5rqMbp',
    vehicleNo: 'MH12AB1234',
    title: 'Insurance',
    type: 'Insurance',
    status: 'Completed',
    renewalFrequency: 1,
    renewalPeriod: 'Year',
    lastRenewal: new Date(),
    nextRenewal: new Date(),
    reminderFrequency: 1,
    reminderPeriod: 'Year',
    docUrl: 'https://www.google.com',
  },
  {
    vehicleId: 'NnPl0YXytWP2oDfJ3xo6',
    vehicleNo: 'MH12AB1234',
    title: 'Insurance',
    type: 'Insurance',
    status: 'Expired',
    renewalFrequency: 1,
    renewalPeriod: 'Year',
    lastRenewal: new Date(),
    nextRenewal: new Date(),
    reminderFrequency: 1,
    reminderPeriod: 'Year',
    docUrl: 'https://www.google.com',
  },
  {
    vehicleId: 'NnPl0YXytWP2oDfJ3xo6',
    vehicleNo: 'MH12AB1234',
    title: 'RTO Doc',
    type: 'RTO',
    status: 'Pending',
    renewalFrequency: 1,
    renewalPeriod: 'Year',
    lastRenewal: new Date(),
    nextRenewal: new Date(),
    reminderFrequency: 1,
    reminderPeriod: 'Year',
    docUrl: 'https://www.google.com',
  },
];
