import { ScrollStrategy, ScrollStrategyOptions } from '@angular/cdk/overlay';
import { Component, ElementRef, ViewChild } from '@angular/core';
import { MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { AuthService } from 'src/app/shared/services/auth.service';
import { RFIDFormComponent } from './rfid-form/rfid-form.component';
import { BackendService } from 'src/app/shared/services/backend.service';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as XLSX from 'xlsx';
import { RFIDService } from './rfid.service';
import { firstValueFrom, forkJoin } from 'rxjs';
import { TyreEntryService } from '../tyre-entry/tyre-entry.service';

@Component({
  selector: 'app-rfid',
  templateUrl: './rfid.component.html',
  styleUrls: ['./rfid.component.scss']
})
export class RFIDComponent {
  displayedColumns: string[] = [];
  getAccessRole: any;
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  scrollStrategy: ScrollStrategy; 
  dataSource = new MatTableDataSource<any>();
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  originalData: any = [];
  searchValue = '';  
  columnConfigs: ColumnConfig[] = [];
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  tyreData: any=[];
  tempTyreData: any=[];
  RFIDData: any=[];
  constructor(
    public dialog: MatDialog,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public rolesBasedAuthService: RolesBasedAuthService,
    public authService: AuthService,
    public createFormDialogRef: MatDialogRef<RFIDFormComponent>,
    private backendService: BackendService,
    private rfIdService:RFIDService,
    private tyreEntryService:TyreEntryService
  ) {   
    this.scrollStrategy = this.scrollStrategyOptions.noop();
  }

  //set table default columns
  defaultColumns: string[] = [
    'RFID',
    'Tyre Id',           
    'status',
    'action',
  ];

  async ngOnInit() {
    this.getAccessRoles()
    await this.initializeData();
    this.displayedColumns = this.defaultColumns.slice();
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;

    this.columnConfigs = [
      {
        columnDef: 'RFID',   
        header: 'RFID',
        cell: (element: any) => `${element.rfIdNo}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },                                      
      {
        columnDef: 'Tyre Id',
        header: 'Tyre Id',
        cell: (element: any) => `${
          this.tyreData.find((res:any)=>res.id===element.tyreId).tyreId??''}`,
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
  }

 
  async initializeData() {
   await forkJoin({
      tyreData: firstValueFrom(this.tyreEntryService.getAllTyreEntry()),
      RFIDData: firstValueFrom(this.rfIdService.getAllRFIDs()),
    }).subscribe({
      next: ({ tyreData, RFIDData }) => {
        this.tyreData = this.tempTyreData = tyreData;
        this.RFIDData = RFIDData??[];
        this.originalData=RFIDData??[];
        this.dataSource.data=this.RFIDData??[];

      },
      error: (err) => console.error("Error in forkJoin", err),
    });
  }

  async getAccessRoles() {
    try {
      console.log("this.authService.userSubject.getValue()?.uid", this.authService.userSubject.getValue()?.uid);

      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'tyre',
          'RFID Master',
        );
      this.getAccessRole = data[0];    
    } catch (error) {
      console.log('error while fetching data');
    }
  }

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  
  exportAsExcel() {
           
    const filteredData = this.dataSource.data.map(row => {
          const filteredRow: any = {};
          this.displayedColumns.forEach(col => {
              if(col!=='action'){
              filteredRow[col] = row[col];}
          });
          return filteredRow;
      });
 
          const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(
              filteredData
          ); //converts a DOM TABLE element to a worksheet
          const wb: XLSX.WorkBook = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
 
          /* save to file */
          XLSX.writeFile(wb, 'RFID Master.xlsx');
      }
    exportAsPDF() {
        const filteredData = this.dataSource.data.map(row => {
            const filteredRow: any = {};
            this.displayedColumns.forEach(col => {
                if (col !== 'action') {
                    filteredRow[col] = row[col];
                }
            });
            return filteredRow;
        });

        if (!filteredData.length) return;

        const columns = Object.keys(filteredData[0]);

        const docDefinition: any = {
           // pageOrientation: 'landscape',
            pageMargins: [30, 30, 30, 30],
            defaultStyle: {
                fontSize: 10, // Shrink font for many columns
                margin: [0, 0, 0, 0]
            },
            content: [
                {
                    text: 'RFID Master',
                    style: 'header',
                    margin: [0, 0, 0, 10]
                },
                this._table(filteredData, columns)
            ],
            styles: {
                header: {
                    fontSize: 14,
                    bold: true,
                    alignment: 'center'
                }
            }
        };

        pdfMake.createPdf(docDefinition).download('RFID Master.pdf');
    }
    _table(data: any[], cols: any[]) {
        // Define specific widths for selected columns
        const columnWidthMap: Record<string, string | number> = {
            'RFID':'auto',
            'Tyre ID': 'auto',
            'Status': 65,
           

        };

        // Dynamically assign width based on column name
        const colWidths = cols.map(col => {
            const key = col; // Normalize for case-insensitive match
            return columnWidthMap[key] ?? '*'; // Use mapped width or fallback to '*'
        });

        return {
            table: {
                headerRows: 1,
                widths: colWidths,
                body: this._buildTableBody(data, cols),
            },
            layout: {
                fillColor: (rowIndex: number) => (rowIndex === 0 ? '#CCCCCC' : null),
                paddingLeft: () => 2,
                paddingRight: () => 2,
                paddingTop: () => 2,
                paddingBottom: () => 2,
            }, width: '100%'
        };
    }

    _buildTableBody(data: any[], cols: any[]) {
        const body = [];

        // Define which columns should be right-aligned
        const rightAlignColumns = ['ID'];

        // Header row
        body.push(
            cols.map(col => ({ text: col, bold: true }))
        );

        // Data rows
        data.forEach(row => {
            const dataRow = cols.map(col => {
                const value = row[col];
                const formattedValue = value !== null && value !== undefined ? value.toString() : '';

                // Apply right alignment if the column is in the list
                if (rightAlignColumns.includes(col)) {
                    return {
                        text: formattedValue,
                        alignment: 'right'
                    };
                }

                return { text: formattedValue, alignment: 'left' };
            });

            body.push(dataRow);
        });

        return body;
    }

  openFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    action:string,
    id:any
  ): void {
    const title='entry'
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '70vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: action,
      title:title,
      canDelete: this.getAccessRole.canDelete,
      id:id
    };
    const dialogRef = this.dialog.open(RFIDFormComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`RFID Form Dialog result: ${result}`);
      this.ngOnInit();
    });
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  truncateTitle(title: string, maxLength: number = 19) {
    return title?.length > maxLength ? title?.substring(0, maxLength) + '...' : title;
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




  deleteRecord(id: string, element: any) {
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
        this.rfIdService.deleteRFIDMaster(id, element);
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

      const filteredAndSearchedData = filteredData.filter((data: any) =>
        Object.values(data).some((value: any) => {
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

 

  getBadgeColor(cellValue: string) {
    // Define different colors for each option
    if (cellValue === 'Active') {
      return 'text-soft-success';
    } else if (cellValue === 'Inactive') {
      return 'text-soft-dark';
    } else {
      return 'text-soft-warning';
    }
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
}

