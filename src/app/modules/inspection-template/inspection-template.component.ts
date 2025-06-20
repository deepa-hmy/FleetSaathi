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
import * as pdfMake from 'pdfmake/build/pdfmake';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import * as XLSX from 'xlsx';
import { InspectionFormComponent } from './inspection-template/inspection-form.component';
import { InspectionTemplateService } from './inspection-template.service';
import { InspectionTemplate } from 'src/app/shared/interfaces/inspection-template';
import { InspectionItemMasterService } from '../inspection-item-master/inspection-item-master.service';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
@Component({
  selector: 'app-inspection-template',
  templateUrl: './inspection-template.component.html',
  styleUrls: ['./inspection-template.component.scss'],
})
export class InspectionTemplateComponent {
  itemListData: any = [];
  getAccessRole: any;
  constructor(
    public dialog: MatDialog,
    public cdRef: ChangeDetectorRef,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    private itemMasterService: InspectionItemMasterService,
    public createFormDialogRef: MatDialogRef<InspectionTemplateComponent>,
    public inspectionTemplateService: InspectionTemplateService,
    public rolesBasedAuthService: RolesBasedAuthService,
    public authService: AuthService,
  ) {
    this.scrollStrategy = this.scrollStrategyOptions.noop();
    this.itemMasterService.getAllItemMaster().subscribe(data => {
      this.itemListData = data;
    });
  }
  scrollStrategy: ScrollStrategy;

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
      canDelete: this.getAccessRole.canDelete
    };
    const dialogRef = this.dialog.open(InspectionFormComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`InspectionFormComponent Dialog result: ${result}`);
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
    dialogConfig.width = '70vw';
    dialogConfig.maxWidth = '70vw';
    dialogConfig.maxHeight = '70vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      id: docId,
      canDelete: this.getAccessRole.canDelete
    };

    const dialogRef = this.dialog.open(InspectionFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`Maintenance Template Form Dialog result: ${result}`);
    });
  }

  //set table default columns
  defaultColumns: string[] = ['templateName', 'templateItemList', 'action'];

  // set table columns
  columnConfigs: ColumnConfig[] = [];

  //set table columns
  displayedColumns: string[] = [];
  dataSource = new MatTableDataSource<InspectionTemplate>(ELEMENT_DATA);
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  searchValue = '';
  originalData: InspectionTemplate[] = [];
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngOnInit() {
    this.getAccessRoles()
    this.displayedColumns = this.defaultColumns.slice();
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.inspectionTemplateService
      .getAllInspectionTemplate("both")
      .subscribe(data => {
        console.log('data of table', data);
        this.originalData = data as InspectionTemplate[];
        this.dataSource.data = data as InspectionTemplate[];
        this.applyFilters();
      });
    this.columnConfigs = [
      {
        columnDef: 'templateName',
        header: 'Template Name',
        cell: (element: InspectionTemplate) => `${element.templateName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'status',
        header: 'Status',
        cell: (element: InspectionTemplate) => `${element.status}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'templateItemList',
        header: 'Inspection Items',
        cell: (element: InspectionTemplate) => element.templateItemList ?
          `${element.templateItemList.map(item => {
            return this.getItemName(item.item);
          })}` : '',
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'frequencyInTime',
        header: 'Inspection Frequency in Time',
        cell: (element: InspectionTemplate) =>
          `${element.frequencyInTime} ${element.frequencyInTimeType}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'frequencyInKm',
        header: 'Inspection Frequency in Km',
        cell: (element: InspectionTemplate) => `${element.frequencyInKm} Km`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
    ];
    this.cdRef.detectChanges();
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

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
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

  getItemName(item: any) {
    const foundElement =
      this.itemListData &&
      this.itemListData.find((x: any) => {
        return x.id === item;
      });
    if (foundElement) {
      return foundElement.itemName;
    } else {
      return '-';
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
    XLSX.writeFile(wb, 'MaintenanceTemplate.xlsx');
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
        { text: 'Maintenance Template Master', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };
    pdfMake
      .createPdf(docDefinition)
      .download('Maintenance Template Master' + '.pdf');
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

  async applySearch() {
    const searchValue = this.searchValue.trim().toLowerCase();
    if (searchValue !== '') {
      const filteredData =
        this.columnFilteringEnabled && this.activeFilters.length > 0
          ? this.dataSource.filteredData
          : this.originalData;
      const filteredDataWithId = await Promise.all(
        filteredData.map(async (entry: any, index: number) => {
          const newData = { ...entry };
          const updatedTemplateItemList = await Promise.all(
            entry.templateItemList.map(async (item: any) => {
              const itemName = await this.getItemName(item.item);
              return { ...item, itemName };
            })
          );
          newData.templateItemList = updatedTemplateItemList;
          return newData;
        })
      );
      const lowerSearchValue = searchValue.toLowerCase();
      const finalFilteredData = filteredDataWithId.filter((entry: any) => {
        const itemNameMatches = entry.templateItemList.some((item: any) => {
          const match = item.itemName.toLowerCase().includes(lowerSearchValue);
          if (match) {
            console.log(`Matched Item Name: ${item.itemName}`);
          }
          return match;
        });

        const templateNameMatches = entry.templateName
          .toLowerCase()
          .includes(lowerSearchValue);
        if (templateNameMatches) {
          console.log(`Matched Template Name: ${entry.templateName}`);
        }
        return itemNameMatches || templateNameMatches;
      });
      if (finalFilteredData.length === 0) {
        console.log('No matches found.');
      }
      this.dataSource.data = finalFilteredData;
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
        // this.inspectionTemplateService.deleteInspectionTemplate(id, name);
        this.inspectionTemplateService.deleteInspectionTemplateWithFlag(id, formData);
      }
    });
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
    const dialogRef = this.dialog.open(InspectionFormComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`InspectionTemplateForm Dialog result: ${result}`);
    });
  }
}

// create dummy data accoding to serviceCategoryMaster model
const ELEMENT_DATA: InspectionTemplate[] = [
  {
    templateName: 'string',
    templateItemList: ['test'],
    status: ''
  },
];
