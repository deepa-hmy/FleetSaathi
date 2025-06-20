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
import { doc } from '@angular/fire/firestore';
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
import { DocumentMasterFormComponent } from './document-master-form/document-master-form.component';
import { DocumentMaster } from 'src/app/shared/interfaces/document-master';
import { DocumentMasterService } from './document-master.service';
// import { BackendService } from 'src/app/shared/services/backend.service';

import * as XLSX from 'xlsx';

import * as pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { BackendService } from 'src/app/shared/services/backend.service';
(pdfMake as any).vfs = pdfFonts.pdfMake.vfs;

@Component({
  selector: 'app-document-master',
  templateUrl: './document-master.component.html',
  styleUrls: ['./document-master.component.scss'],
})
export class DocumentMasterComponent {
  scrollStrategy: ScrollStrategy;
  getAccessRole: any;
  documentTypes: any[];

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
    dialogConfig.width = '90vw';
    dialogConfig.height = '85vh';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '85vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      canDelete: this.getAccessRole?.canDelete
    };

    const dialogRef = this.dialog.open(
      DocumentMasterFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`DocumentMasterForm Dialog result: ${result}`);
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
    dialogConfig.width = '90vw';
    dialogConfig.height = '85vh';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '85vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      id: docId,
      canDelete: this.getAccessRole?.canDelete
    };

    const dialogRef = this.dialog.open(
      DocumentMasterFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`DocumentMasterForm Dialog result: ${result}`);
    });
  }

  //list of all columns based on DocumentMaster interface
  allColumns: string[] = [
    'title',
    'typeValue',
    'description',
    'renewalFrequency',
    'renewalPeriod',
    'reminderFrequency',
    'reminderPeriod',
    'status',
    // 'docStatus',
    'action',
  ];

  //set table columns
  defaultColumns: string[] = ['title', 'typeValue', 'description', 'status',
    // 'docStatus',
    'action'];

  // set table columns
  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'title',
      header: 'Title',
      cell: (element: DocumentMaster) => `${(element.title)}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'status',
      header: 'Status',
      cell: (element: DocumentMaster) => `${(element.status)}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'docStatus',
    //   header: 'Document Status',
    //   cell: (element: DocumentMaster) => `${(element.docStatus)}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    // {
    //   columnDef: 'type',
    //   header: 'Type',
    //   cell: (element: DocumentMaster) => `${element.type}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    // {
    //   columnDef: 'type',
    //   header: 'Type',
    //   cell: (element: DocumentMaster) => {
    //     const type = this.documentTypes.find((x) => x.id === element.type)
    //     return type ? type.value : '-'
    //   },
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'typeValue',
      header: 'Type',
      cell: (element: DocumentMaster) => `${element.typeValue}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'description',
      header: 'Description',
      cell: (element: DocumentMaster) => `${element.description}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'renewalFrequency',
      header: 'Renewal Frequency',
      cell: (element: DocumentMaster) => `${element.renewalFrequency}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'renewalPeriod',
      header: 'Renewal Period',
      cell: (element: DocumentMaster) =>
        `${this.getPeriodDisplayValue(element.renewalPeriod)}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'reminderFrequency',
      header: 'Reminder Frequency',
      cell: (element: DocumentMaster) => `${element.reminderFrequency}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'reminderPeriod',
      header: 'Reminder Period',
      cell: (element: DocumentMaster) =>
        `${this.getPeriodDisplayValue(element.reminderPeriod)}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

  //set table columns
  displayedColumns: string[] = [];

  dataSource = new MatTableDataSource<DocumentMaster>(ELEMENT_DATA);

  // filters: { [column: string]: string } = {};
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  searchValue = '';

  originalData: DocumentMaster[] = [];

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;

  constructor(
    public dialog: MatDialog,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public createFormDialogRef: MatDialogRef<DocumentMasterFormComponent>,
    public documentService: DocumentMasterService,
    private rolesBasedAuthService: RolesBasedAuthService,
    private authService: AuthService,
    private backendService: BackendService,
    @Inject(DOCUMENT) private document: Document
  ) {
    this.scrollStrategy = this.scrollStrategyOptions.noop();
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

  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
    this.getAccessRoles()

    this.initializeData()




  }

  initializeData() {
    this.documentService.getAllDocumentTypes().subscribe((data) => {
      this.documentTypes = data
      console.log("documentTypes", data);


      this.documentService.getAllDocumentMaster("both").subscribe(async data => {
        let itemArray = await data;
        console.log("data", data);

        // this.storeValueToIdInDocument('type',this.documentTypes,data,'documentMaster')


        itemArray.forEach((item: any) => {
          const docType = this.documentTypes.find((type: any) => type.id === item.type);
          item['typeValue'] = docType ? docType.value : null;

        });

        this.originalData = data as DocumentMaster[];
        this.dataSource.data = data as DocumentMaster[];
        this.applyFilters();
      });
    })
  }

  // async storeValueToIdInDocument(key: string, matchList: any,originalData:any,collectionName:string) {
  //   if (!this.originalData || !matchList) return;

  //   console.log("this.originalData", originalData);

  //   originalData.forEach(async(item: any) => {
  //     console.log("item[key]",item[key])
  //     const matchedItem = matchList.find(async(match:any) => item[key] === match.value);
  //     let updateData = {[key] : matchedItem ? matchedItem?.id : null};
  //     console.log("updateData",updateData)
  //     if (matchedItem) {
  //       // await this.backendService.updateDocument(collectionName,item?.id,updateData); // Call async function to update document
  //     }
  //   })
  // }


  async storeValueToIdInDocument(key: string, matchList: any[], originalData: any[], collectionName: string) {
    if (!originalData || !matchList) return;

    console.log("originalData", originalData);

    for (const item of originalData) {
      console.log("item[key]", item[key]);

      // ✅ Use synchronous `find`
      const matchedItem = matchList.find((match: any) => item[key] === match.value);


      if (matchedItem) {
        let updateData = { [key]: matchedItem ? matchedItem.id : null };
        console.log("updateData", updateData);
        await this.backendService.updateSpecificKeyDocument(collectionName, item.id, updateData);
      }
    }
  }



  async getAccessRoles() {
    try {
      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'Master',
          'Document Master'
        );
      this.getAccessRole = data[0];
      console.log("roleBasedAuthData", data);
    } catch (error) {
      console.log('error while fetching data');
    }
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
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;

    console.log('datatable', this.table.nativeElement);
  }

  exportAsExcel() {
    console.log(this.table.nativeElement);
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    XLSX.writeFile(wb, 'DocumentMaster.xlsx');
  }


  truncateTitle(title: string, maxLength: number = 19) {
    return title.length > maxLength ? title.substring(0, maxLength) + '...' : title;
    // return titleValue
  }

  exportAsPDF() {
    console.log(this.table.nativeElement);
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    // XLSX.writeFile(wb, 'DocumentMaster.xlsx');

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
        { text: 'Document Master', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };

    pdfMake.createPdf(docDefinition).download('Document Master' + '.pdf');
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
      // this.dataSource.data = this.originalData;
      // return;

      const filteredData =
        this.columnFilteringEnabled && this.activeFilters.length > 0
          ? this.dataSource.filteredData
          : this.originalData;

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

  deleteRecord(id: string, data: any) {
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
        this.documentService.deleteDocumentMasterWithFlag(id, data);
      }
    });
  }

  getBgColor(cellValue: string): string {
    if (cellValue === 'Active') {
      return 'text-soft-success';
    } else if (cellValue === 'Inactive') {
      return 'text-soft-danger';
    } else {
      return 'text-soft-primary';
    }
  }

  openViewFormDialog(docId: string): void {
    console.log('ROW', docId);
    //open vehicly form dialog
    //if mobile then open router link instead of dialog

    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.width = '90vw';
    dialogConfig.height = '85vh';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '85vh';
    dialogConfig.enterAnimationDuration = '250ms';
    dialogConfig.exitAnimationDuration = '250ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'view',
      id: docId,
    };

    const dialogRef = this.dialog.open(
      DocumentMasterFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`DocumentMasterForm Dialog result: ${result}`);
    });
  }
}

// create dummy data accoding to DocumentMaster model
const ELEMENT_DATA: DocumentMaster[] = [
  {
    title: 'Document 1',
    type: 'Type 1',
    description: 'Description 1',
    renewalFrequency: 1,
    renewalPeriod: 'Period 1',
    reminderFrequency: 1,
    reminderPeriod: 'Period 1',
    createdAt: new Date(),
    updatedAt: new Date(),
    status: '',
    // docStatus: ''
  },
  {
    title: 'Document 2',
    type: 'Type 2',
    description: 'Description 2',
    renewalFrequency: 2,
    renewalPeriod: 'Period 2',
    reminderFrequency: 2,
    reminderPeriod: 'Period 2',
    createdAt: new Date(),
    updatedAt: new Date(),
    status: '',
    // docStatus: ''
  },
];
