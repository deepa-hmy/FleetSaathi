import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { LocationMasterFormComponent } from './location-master-form/location-master-form.component';
import { LocationMaster } from 'src/app/shared/interfaces/location-master';
import { LocationMasterService } from './location-master.service';
import * as XLSX from 'xlsx';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';
import { Component, ElementRef, ViewChild } from '@angular/core';
import { ScrollStrategyOptions, ScrollStrategy } from '@angular/cdk/overlay';
import {
  MatDialog,
  MatDialogRef,
  MatDialogConfig,
} from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { Timestamp } from '@angular/fire/firestore';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { ReportService } from 'src/app/shared/services/report.service';
(pdfMake as any).vfs = pdfFonts.pdfMake.vfs;

@Component({
  selector: 'app-location-master',
  templateUrl: './location-master.component.html',
  styleUrls: ['./location-master.component.scss'],
})
export class LocationMasterComponent {
  getAccessRole: any;
  constructor(
    public dialog: MatDialog,
    public reportService: ReportService,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public createFormDialogRef: MatDialogRef<LocationMasterComponent>,
    public locationMasterService: LocationMasterService,
    public rolesBasedAuthService: RolesBasedAuthService,
    public authService: AuthService,
  ) {
    this.scrollStrategy = this.scrollStrategyOptions.noop();
  }
  scrollStrategy: ScrollStrategy;

  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    //open location master form dialog
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '80vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      canDelete: this.getAccessRole?.canDelete
    };
    const dialogRef = this.dialog.open(
      LocationMasterFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`LocationMasterForm Dialog result: ${result}`);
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
    exitAnimationDuration: string,
    docId: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '80vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      id: docId,
      canDelete: this.getAccessRole?.canDelete
    };

    const dialogRef = this.dialog.open(
      LocationMasterFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`LocationMasterForm Dialog result: ${result}`);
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

  //set table columns
  defaultColumns: string[] = [
    'locationName',
    'locationType',
    'primaryContactNumber',
    'primaryEmailId',
    'status',
    'action',
  ];

  // set table columns
  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'locationName',
      header: 'Location Name',
      cell: (element: LocationMaster) => `${element.locationName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'locationType',
      header: 'Location Type',
      cell: (element: LocationMaster) => `${element.locationType}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'status',
      header: 'Status',
      cell: (element: LocationMaster) => `${element.status}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'address',
      header: 'Address',
      cell: (element: LocationMaster) => `${element.address}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'city',
      header: 'City',
      cell: (element: LocationMaster) => `${element.city}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'state',
      header: 'State',
      cell: (element: LocationMaster) => `${element.state}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'pincode',
      header: 'Pincode',
      cell: (element: LocationMaster) => `${element.pincode}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'primaryContactNumber',
      header: 'Primary Contact Number',
      cell: (element: LocationMaster) => `${element.primaryContactNumber}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'alternateContactNumber',
      header: 'Alternate Contact Number',
      cell: (element: LocationMaster) => `${element.alternateContactNumber}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'primaryEmailId',
      header: 'Primary Email Id',
      cell: (element: LocationMaster) => `${element.primaryEmailId}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'alternateEmailId',
      header: 'Alternate Email Id 2',
      cell: (element: LocationMaster) => `${element.alternateEmailId}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'gstNumber',
      header: 'GST Number',
      cell: (element: LocationMaster) => `${element.gstNumber}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'gstWEF',
      header: 'GST WEF',
      cell: (element: LocationMaster) => {
        const gstWEF: any = element.gstWEF;
        if (gstWEF && gstWEF instanceof Timestamp) {
          return this.formatDate(gstWEF.toDate());
        } else return '-';
      },
      // `${this.formatDate((element.gstWEF as a as Timestamp).toDate())}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

  //set table columns
  displayedColumns: string[] = [];
  dataSource = new MatTableDataSource<LocationMaster>();
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  searchValue = '';
  originalData: LocationMaster[] = [];
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;

  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
    this.getAccessRoles()
  }

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.locationMasterService.getAllLocationMaster("both").subscribe(data => {
      // const sortedData = data.sort((a, b) => {
      //   if (a['locationName'] < b['locationName']) return -1;  // Ascending order
      //   if (a['locationName'] > b['locationName']) return 1;
      //   return 0;  // If equal
      // });
      console.log("location sortedData", data);

      this.originalData = data as LocationMaster[];
      this.dataSource.data = data as LocationMaster[];
      this.applyFilters();
    });
  }

  async getAccessRoles() {
    try {
      console.log("this.authService.userSubject.getValue()?.uid", this.authService.userSubject.getValue()?.uid);

      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'Masters',
          'Location Master',
        );
      this.getAccessRole = data[0];
      console.log("roleBasedAuthData", data);
    } catch (error) {
      console.log('error while fetching data');
    }
  }

  exportAsExcel() {
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    /* save to file */
    XLSX.writeFile(wb, 'LocationMaster.xlsx');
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
  }

  exportAsPDF() {
    const filteredData = this.dataSource.data.map((obj: any) => {
      const newObj: any = {};
      this.displayedColumns.forEach(column => {
        if (
          Object.prototype.hasOwnProperty.call(obj, column) &&
          column !== 'action'
        ) {
          newObj[column] = obj[column];
        }
      });
      return newObj;
    });
    this.reportService
      .exportAsPDF({
        data: filteredData,
        columns: this.columnConfigs,
        header: 'Document Expiry Tracker',
        template: 'common-format',
        layout: 'portrait',
      })
      .subscribe({
        next: data => {
          console.log('data----->', data);
          const dataArray: any = Object.values(data.data);
          try {
            const uint8Array = new Uint8Array(dataArray);
            const blob = new Blob([uint8Array], {
              type: 'application/pdf',
            });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'Document Expiry Tracker.pdf';
            a.style.display = 'none';
            document.body.appendChild(a);
            a.click();
            setTimeout(() => {
              document.body.removeChild(a);
              window.URL.revokeObjectURL(url);
            }, 0);
          } catch (error) {
            console.error('Error generating PDF:', error);
          }
        },
        error: error => {
          console.log('this error form server message', error);
        },
      });
    // const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
    //   this.table.nativeElement
    // ); //converts a DOM TABLE element to a worksheet
    // const wb: XLSX.WorkBook = XLSX.utils.book_new();
    // XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    // /* save to file */
    // const json = XLSX.utils.sheet_to_json(ws);
    // // eslint-disable-next-line @typescript-eslint/no-explicit-any
    // const docDefinition: any = {
    //   pageSize: 'A4',
    //   content: [
    //     { text: 'Location Master', style: 'header' },
    //     this._table(json, Object.getOwnPropertyNames(json[0])),
    //   ],
    // };
    // pdfMake.createPdf(docDefinition).download('Location Master' + '.pdf');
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

  shortenParagraph(paragraph: string, wordLimit: number) {
    console.log('long para', paragraph);

    const words = paragraph.split(" ");

    // If the number of words is less than or equal to the limit, return the full paragraph
    if (words.length <= wordLimit) {
      return paragraph;
    }

    // Take only the specified number of words and join them with spaces
    const shortened = words.slice(0, wordLimit).join(" ");
    console.log('short para', shortened)
    // Append ellipsis to indicate truncation
    return `${shortened}...`;
  }

  truncateTitle(title: string, maxLength: number = 19) {
    // console.log("title",title);
    // let docMaster = this.documentMasterData.filter(data=>data['id'] == title)
    // console.log("docMaster",docMaster[0]?.['title']);
    // let titleValue = docMaster[0]?.['title']
    return title?.length > maxLength ? title?.substring(0, maxLength) + '...' : title;
    // return titleValue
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
      if (result) {
        // this.locationMasterService.deleteLocationMaster(id, name);
        this.locationMasterService.deleteLocationMasterrWithStatusFlag(id, data);

      }
    });
  }

  openViewFormDialog(docId: string): void {
    //open vehicly form dialog
    //if mobile then open router link instead of dialog
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '80vw';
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
      LocationMasterFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`LocationMasterForm Dialog result: ${result}`);
    });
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

  getBadgeColors(value: string): string[] {
    const parts = value.split(',');
    return parts.map(part => part.trim());
  }
}
