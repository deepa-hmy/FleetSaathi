import { ScrollStrategy, ScrollStrategyOptions } from '@angular/cdk/overlay';
import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import {
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as XLSX from 'xlsx';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { Timestamp } from '@angular/fire/firestore';
import { StockInwardEntryService } from '../../inventory.service';
import { LocationMasterService  } from 'src/app/modules/location-master/location-master.service';
import { VendorMasterService } from 'src/app/modules/vendor-master/vendor-master.service';
import { EmployeeMasterService } from 'src/app/modules/employee-master/employee-master.service';
import { PoEntryComponent } from '../po-entry.component';
import { POService } from 'src/app/shared/services/po.service';



@Component({
  selector: 'app-po-list',
  templateUrl: './po-list.component.html',
  styleUrls: ['./po-list.component.scss']
})
export class PoListComponent implements OnInit {
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  scrollStrategy: ScrollStrategy;
  dataSource = new MatTableDataSource<any>();
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  originalData: any[] = [];
  searchValue = '';
  columnConfigs: ColumnConfig[] = [];
  displayedColumns: string[] = [];
  //set table default columns
  defaultColumns: string[] = [
    'Ref No',
    'Ref Date',
    'Supplier Name',
    'Party Ref No',
    'Party Ref Date',
    'Expected Delivery Date',
    'action',
  ];
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  empList: any = [];
  supplierList: any = [];
  constructor(
    public dialog: MatDialog,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public createFormDialogRef: MatDialogRef<PoEntryComponent>,  
    public locationMasterService: LocationMasterService,
    public employeeMasterService: EmployeeMasterService,
    public vendorMasterService: VendorMasterService,
    private poService:POService
  ) {
    this.scrollStrategy = this.scrollStrategyOptions.noop();
  }

  async ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.poService.getAllPOEntryData().subscribe((data: any) => {
      this.originalData = data as any[];
      this.dataSource.data = data as any[];
      console.log('data', data);
      this.applyFilters();
    });
    this.columnConfigs = [
      {
        columnDef: 'Ref No',
        header: 'Ref No',
        cell: (element: any) => `${element.refNo}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'Ref Date',
        header: 'Ref Date',
        cell: (element: any) => {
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
        columnDef: 'Supplier Name',
        header: 'Supplier Name',
        cell: (element: any) => `${this.getSupplierName(element.supplierId)}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
                
      {
        columnDef: 'Party Ref No',
        header:  'Party Ref No',
        cell: (element: any) => `${element.partyRefNumber}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
                
      {
        columnDef: 'Party Ref Date',
        header: 'Party Ref Date',      
        cell: (element: any) => {
          const date: any = element.partyRefDate;
          if (date && date instanceof Timestamp) {
            return this.formatDate(date.toDate());
          } else return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'Expected Delivery Date',
        header: 'Expected Delivery Date',  cell: (element: any) => {
          const date: any = element.expectedDeliveryDate;
          if (date && date instanceof Timestamp) {
            return this.formatDate(date.toDate());
          } else return '-';
        },     
        sortable: true,
        filterable: true,
        width: '100px',
      }
    ];
    await Promise.all([    
      this.getEmployees(),
      this.getVendorData(),
    ]);
  }
 
  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }


  getEmployees() {
    this.employeeMasterService.getAllEmployeeMaster().subscribe(async data => {
      this.empList = await data.filter(x => x['type'] === 'employee');
    });
  }

  getSupplierName(item: string) {
    return this.supplierList.find((x: any) => x.id === item)?.vendorName;
  }

  async getVendorData() {
    this.supplierList =
      await this.vendorMasterService.getServiceCenterVendorMaster('parts');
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
    };
    const dialogRef = this.dialog.open(PoEntryComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`POEntry  Dialog result: ${result}`);
    });
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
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

  toggleColumnFiltering() {
    this.resetFilters();
    this.columnFilteringEnabled = !this.columnFilteringEnabled;
  }
  applySearch() {
    const searchValue = this.searchValue.trim().toLowerCase();
    if (searchValue !== '') {
      const filteredData =
        this.columnFilteringEnabled && this.activeFilters.length > 0
          ? this.dataSource.filteredData
          : this.originalData;

      const filteredAndSearchedData = filteredData.filter(data =>
        Object.values(data).some((value:any) => {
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

  restoreDefaultColumns() {
    this.displayedColumns = this.defaultColumns.slice();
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
          XLSX.writeFile(wb, 'PO Entry Report.xlsx');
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
                    text: 'PO Entry Report',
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

        pdfMake.createPdf(docDefinition).download('PO Entry Report.pdf');
    }
    _table(data: any[], cols: any[]) {
        // Define specific widths for selected columns
        const columnWidthMap: Record<string, string | number> = {           
            'Ref No':'auto',
            'Ref Date':60,
            'Supplier Name':'*',
            'Party Ref No':60,
            'Party Ref Date':60,
            'Expected Delivery Date':60,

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
        const rightAlignColumns = ['Ref No'];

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

  openViewFormDialog(docId: string): void {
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
    console.log('data in model', dialogConfig.data);
    const dialogRef = this.dialog.open(PoEntryComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`POEntry Dialog result: ${result}`);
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
    };
    const dialogRef = this.dialog.open(PoEntryComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`PoEntry Dialog result: ${result}`);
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
        this.poService.deletePOEntry(id, element);
      }
    });
  }

//check isstockInEntryDone  
  getDeleteFlag(element: any) {
    return element?.parts?.some((res: any) => res.isStockInEntryDone === true);
  }
}

