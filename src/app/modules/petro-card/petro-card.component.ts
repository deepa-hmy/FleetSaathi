import { Component, ElementRef, ViewChild } from '@angular/core';
import { PetroCardFormComponent } from './petro-card-form/petro-card-form.component';
import { ScrollStrategy, ScrollStrategyOptions } from '@angular/cdk/overlay';
import {
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { PetroCard } from 'src/app/shared/interfaces/petro-card';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { PetroCardService } from './petro-card.service';
import { VendorMasterService } from '../vendor-master/vendor-master.service';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as XLSX from 'xlsx';
import { Timestamp } from '@angular/fire/firestore';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';

@Component({
  selector: 'app-petro-card',
  templateUrl: './petro-card.component.html',
  styleUrls: ['./petro-card.component.scss'],
})
export class PetroCardComponent {
  displayedColumns: string[] = [];
  getAccessRole: any;
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  scrollStrategy: ScrollStrategy;
  dataSource = new MatTableDataSource<PetroCard>();
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  originalData: PetroCard[] = [];
  searchValue = '';
  // set table columns
  columnConfigs: ColumnConfig[] = [];
  vendorData: any[] = [];
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  constructor(
    public dialog: MatDialog,
    private vendorMasterService: VendorMasterService,
    private petroCardService: PetroCardService,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public rolesBasedAuthService: RolesBasedAuthService,
    public authService: AuthService,
    public createFormDialogRef: MatDialogRef<PetroCardFormComponent>
  ) {
    this.scrollStrategy = this.scrollStrategyOptions.noop();
  }

  //set table default columns
  defaultColumns: string[] = [
    'cardNumber',
    'cardName',
    'expiryDate',
    'issuingCompanyName',
    'openingBalance',
    'cardStatus',
    'status',
    'action',
  ];

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngOnInit() {
    this.getAccessRoles()
    this.initializeData();
    this.displayedColumns = this.defaultColumns.slice();
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;


    this.columnConfigs = [
      {
        columnDef: 'cardNumber',
        header: 'Card Number',
        cell: (element: PetroCard) => `${element.cardNumber}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'cardName',
        header: 'Card Name',
        cell: (element: PetroCard) => `${element.cardName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'expiryDate',
        header: 'Expiry Date',
        cell: (element: PetroCard) => {
          const date: any = element.expiryDate;
          if (date && date instanceof Timestamp) {
            return this.formatDate(date.toDate());
          } else return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      // {
      //   columnDef: 'issuingCompany',
      //   header: 'Issuing Company',
      //   cell: (element: PetroCard) => {
      //     const matchingVehicle = this.vendorData.find(
      //       (x: any) => x.id === element.issuingCompany
      //     );
      //     return matchingVehicle ? matchingVehicle.vendorName : '';
      //   },
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'issuingCompanyName',
        header: 'Issuing Company',
        // cell: (element: PetroCard) => {
        //   const matchingVehicle = this.vendorData.find(
        //     (x: any) => x.id === element.issuingCompany
        //   );
        //   return matchingVehicle ? matchingVehicle.vendorName : '';
        // },
        cell: (element: PetroCard) => `${element.issuingCompanyName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'openingBalance',
        header: 'Opening Balance',
        cell: (element: PetroCard) => `${element.openingBalance}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'closingBalance',
        header: 'Closing Balance',
        cell: (element: PetroCard) => `${element.closingBalance}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'totalRechargeAmount',
        header: 'Total Recharge Balance',
        cell: (element: PetroCard) => `${element.totalRechargeAmount}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'totalUsedAmount',
        header: 'Total Used Balance',
        cell: (element: PetroCard) => `${element.totalUsedAmount}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'cardStatus',
        header: 'Card Status',
        cell: (element: PetroCard) =>
          element.cardStatus === 'active'
            ? 'Active'
            : element.cardStatus === 'expired'
              ? 'Expired'
              : 'Lost / Stolen',
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'status',
        header: 'Status',
        cell: (element: PetroCard) => `${element.status}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
    ];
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

    this.vendorMasterService
      .getServiceCenterVendorMaster('fuel')
      .then((data: any) => {
        this.vendorData = data;

        this.getAllInspectionMaster()
      });

    // });
  }

  getAllInspectionMaster() {
    // this.itemMasterService.getAllItemMaster("both").subscribe((data) => {


    //   this.originalData = itemArray as InspectionItemMaster[]
    //   this.dataSource.data = itemArray as InspectionItemMaster[]

    //   this.applyFilters()
    // })

    this.petroCardService.getAllPetroCard("both").subscribe((data: any) => {
      let itemArray = data

      itemArray.forEach((item: any) => {
        // const vendor = this.vendorData.find((x: any) => x.vendorName === item.issuingCompany);
        // item['issuingCompanyName'] = vendor ? vendor.vendorName : null
        const vendor = this.vendorData.find((x: any) => x.id === item.issuingCompany);
        item['issuingCompanyName'] = vendor ? vendor.vendorName : '-';
      })

      this.originalData = itemArray as PetroCard[];
      this.dataSource.data = itemArray as PetroCard[];
      this.applyFilters();
    });
  }

  async getAccessRoles() {
    try {
      console.log("this.authService.userSubject.getValue()?.uid", this.authService.userSubject.getValue()?.uid);

      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'fuel',
          'petroCard',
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

  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '70vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      title: 'entry',
      canDelete: this.getAccessRole.canDelete
    };
    const dialogRef = this.dialog.open(PetroCardFormComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`PetroCardForm Dialog result: ${result}`);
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

  openViewFormDialog(docId: string): void {
    //if mobile then open router link instead of dialog
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '50vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = '250ms';
    dialogConfig.exitAnimationDuration = '250ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'view',
      id: docId,
    };
    const dialogRef = this.dialog.open(PetroCardFormComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`PetroCardFormComponent Dialog result: ${result}`);
    });
  }

  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '70vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      id: docId,
      title: 'entry',
      canDelete: this.getAccessRole.canDelete
    };

    const dialogRef = this.dialog.open(PetroCardFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`PetroCardFormComponent Dialog result: ${result}`);
    });
  }

  deleteRecord(id: string, name: string) {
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
        // this.petroCardService.deletePetroCard(id, name);
        this.petroCardService.deletePetroCardWithFlag(id, name);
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

  exportAsExcel() {
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    XLSX.writeFile(wb, 'PetroCard.xlsx');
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
        { text: 'Petro Card', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };
    pdfMake.createPdf(docDefinition).download('Petro Card' + '.pdf');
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
    if (cellValue === 'Expired' || cellValue === 'Delete') {
      return 'text-soft-danger';
    } else if (cellValue === 'Active') {
      return 'text-soft-success';
      // } else {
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
