import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ScrollStrategyOptions, ScrollStrategy } from '@angular/cdk/overlay';
import { Component, ElementRef, ViewChild } from '@angular/core';
import {
  MatDialog,
  MatDialogRef,
  MatDialogConfig,
} from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import * as pdfMake from 'pdfmake/build/pdfmake';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import * as XLSX from 'xlsx';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';
import { PartMasterFormComponent } from './part-master-form/part-master-form.component';
import { PartMasterService } from './part-master.service';
import { PartMaterialMaster } from 'src/app/shared/interfaces/part-master';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
(pdfMake as any).vfs = pdfFonts.pdfMake.vfs;
import { BulkImportComponent } from 'src/app/shared/components/bulk-import/bulk-import.component';
import { take } from 'rxjs/operators';

@Component({
  selector: 'app-part-master',
  templateUrl: './part-master.component.html',
  styleUrls: ['./part-master.component.scss'],
})
export class PartMasterComponent {
  getAccessRole: any;
  unitsOfMeasurement: import("@angular/fire/firestore").DocumentData[];
  constructor(
    public dialog: MatDialog,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public createFormDialogRef: MatDialogRef<PartMasterComponent>,
    public partMasterService: PartMasterService,
    private rolesBasedAuthService: RolesBasedAuthService,
    private authService: AuthService,
  ) {
    this.scrollStrategy = this.scrollStrategyOptions.noop();

  }
  scrollStrategy: ScrollStrategy;

  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    //open Part/Material Master form dialog
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '80vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      canDelete: this.getAccessRole.canDelete
    };
    const dialogRef = this.dialog.open(PartMasterFormComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`PartMaterialMasterForm Dialog result: ${result}`);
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
      canDelete: this.getAccessRole.canDelete
    };

    const dialogRef = this.dialog.open(PartMasterFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`PartMaterialMasterForm Dialog result: ${result}`);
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
    // 'partImg',
    'partName',
    'partNo',
    'manufacturerName',
    'modelNo',
    'status',
    'action',
  ];

  // set table columns
  columnConfigs: ColumnConfig[] = [
    // {
    //   columnDef: 'partImg',
    //   header: 'Part/Material Image',
    //   cell: (element: PartMaterialMaster) => `${element.partImg}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'partName',
      header: 'Part/Material Name',
      cell: (element: PartMaterialMaster) => `${element.partName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'partNo',
      header: 'Part/Material Number',
      cell: (element: PartMaterialMaster) => `${element.partNo}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'manufacturerName',
      header: 'Manufacturer Name',
      cell: (element: PartMaterialMaster) => `${element.manufacturerName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'modelNo',
      header: 'Model Number',
      cell: (element: PartMaterialMaster) => `${element.modelNo}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'description',
      header: 'Part/Material Description',
      cell: (element: PartMaterialMaster) => `${element.description}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'uomId',
    //   header: 'Units of Measurement',
    //   cell: (element: PartMaterialMaster) => `${element.uomId}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'uom',
      header: 'Units of Measurement',
      cell: (element: PartMaterialMaster) => `${element.uom}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'upc',
      header: 'Universal Product Code',
      cell: (element: PartMaterialMaster) => `${element.upc}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'gstPercentage',
      header: 'GST Percentage',
      cell: (element: PartMaterialMaster) => `${element.gstPercentage}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'hsnCode',
      header: 'HSN Code',
      cell: (element: PartMaterialMaster) => `${element.hsnCode}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'stockMaintain',
      header: 'Stock Maintain?',
      cell: (element: PartMaterialMaster) => `${element.stockMaintain}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'minStock',
      header: 'Mininum Stock Level',
      cell: (element: PartMaterialMaster) => `${element.minStock}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'warranty',
      header: 'Allow Warranty?',
      cell: (element: PartMaterialMaster) => `${element.warranty}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'warrantyType',
      header: 'Warranty Type',
      cell: (element: PartMaterialMaster) => `${element.warrantyType}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'warrantyPeriod',
      header: 'Warranty Period',
      cell: (element: PartMaterialMaster) => `${element.warrantyPeriod}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'warrantyPeriodType',
      header: 'Warranty Period Type',
      cell: (element: PartMaterialMaster) => `${element.warrantyPeriodType}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'warrantyKms',
    //   header: 'Warranty Kms',
    //   cell: (element: PartMaterialMaster) => `${element.warrantyKms}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'status',
      header: 'Status',
      cell: (element: PartMaterialMaster) => `${element.status}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

  //set table columns
  displayedColumns: string[] = [];
  dataSource = new MatTableDataSource<PartMaterialMaster>();
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  searchValue = '';
  originalData: PartMaterialMaster[] = [];
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;

  openImportModel(
    pageName: string,
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {

    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.height = '95vh';
    dialogConfig.maxHeight = '100vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;

    dialogConfig.data = {
      pageName,
      template: "PartMaterial"
    };
    const dialogRef = this.dialog.open(BulkImportComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log('Bulk import closed', result);

      // ✅ RELOAD PART MATERIAL LIST
      this.initializeData();
    });
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
    this.getAccessRoles()
    this.initializeData()
  }

 initializeData() {

  this.partMasterService.unitsOfMeasurement$
    .pipe(take(1)) // ✅ avoid multiple subscriptions
    .subscribe(uoms => {

      this.unitsOfMeasurement = uoms;

      this.partMasterService
        .getAllPartMaterialMaster("both")
        .subscribe(data => {

          console.log("data", data);

          data.forEach((item: any) => {
            const uom = this.unitsOfMeasurement.find(
              (type: any) => type.id === item.uomId
            );
            item['uom'] = uom ? uom['value'] : null;
          });

          this.originalData = data as PartMaterialMaster[];
          this.dataSource.data = data as PartMaterialMaster[];
          this.applyFilters();
        });

    });
}





  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;

    // this.originalData = data as PartMaterialMaster[];
    // this.dataSource.data = data as PartMaterialMaster[];
    // this.applyFilters();
    // });
  }

  async getAccessRoles() {
    try {
      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'Master',
          'Part/Material Master'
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
    XLSX.writeFile(wb, 'PartMaterialMaster.xlsx');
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
        { text: 'PartMaterialMaster', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };
    pdfMake.createPdf(docDefinition).download('Part Material Master' + '.pdf');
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
    // const dialogRef = this.dialog.open(
    //   ActivityLogDetailComponent,
    //   dialogConfig
    // );
    // dialogRef.afterClosed().subscribe(result => {
    //   console.log(`ActivitylogDetail Dialog result: ${result}`);
    // });
  }

  restoreDefaultColumns() {
    this.displayedColumns = this.defaultColumns?.slice();
  }

  applySearch() {
    const searchValue = this.searchValue.trim()?.toLowerCase();
    if (searchValue !== '') {
      const filteredData =
        this.columnFilteringEnabled && this.activeFilters.length > 0
          ? this.dataSource.filteredData
          : this.originalData;

      const filteredAndSearchedData = filteredData.filter(data =>
        Object.values(data).some(value => {
          if (value) {
            return value.toString()?.toLowerCase().includes(searchValue);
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
          if (data[column]?.toLowerCase()?.includes(value?.toLowerCase())) {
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
    const searchValue = this.searchValue.trim()?.toLowerCase();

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
        // this.partMasterService.deletePartMaterialMaster(id, data);
        this.partMasterService.deletePartMaterialMasterWithFlag(id, data);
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
    const dialogRef = this.dialog.open(PartMasterFormComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`PartMaterialMasterForm Dialog result: ${result}`);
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

  getNameByIdImg(data: any) {
    // console.log("data", data);
    return data.partImg
  }


  getNameById(data: any, def: any) {

    if (def == 'uomId') {
      let vehData = this.unitsOfMeasurement.find((value: any) => value?.id === data)
      // console.log("vehData",vehData.value);
      return vehData?.['value'];
    }
    else {
      return null;
    }
  }

}

// create dummy data accoding to PartMaterialMaster model
// const ELEMENT_DATA: PartMaterialMaster[] = [
//   {
//     partName: 'string',
//     partNo: 'string',
//     manufacturerName: 'string',
//     modelNo: 'string',
//     description: 'string',
//     uom: 'string',
//     upc: 'string',
//     hsnCode: 'string',
//     gstPercentage: 80.2,
//     stockMaintain: false,
//     minStock: 5,
//     warranty: false,
//     warrantyType: 'test',
//     warrantyPeriod: 20,
//     warrantyPeriodType: 'test',
//     warrantyKms: 5,
//     partImg: 'string',
//   },
// ];
