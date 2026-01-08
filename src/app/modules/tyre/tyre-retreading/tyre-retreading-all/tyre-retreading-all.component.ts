import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { formatDate, DOCUMENT, DatePipe } from '@angular/common';
import { Component, ElementRef, Inject, ViewChild } from '@angular/core';
import { Timestamp } from '@angular/fire/firestore';
import { MatDialog, MatDialogRef, MatDialogConfig } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import * as pdfMake from 'pdfmake/build/pdfmake';
import { forkJoin, firstValueFrom, map, switchMap } from 'rxjs';
import { EmployeeMasterService } from 'src/app/modules/employee-master/employee-master.service';
import { VendorMasterService } from 'src/app/modules/vendor-master/vendor-master.service';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { RolesBasedAuthorization } from 'src/app/shared/interfaces/roles-based-auth';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';
import { TyreRetreading, TyreRetreadingIn, TyreRetreadingOut } from 'src/app/shared/interfaces/tyre/tyre-retreading';
import { AuthService } from 'src/app/shared/services/auth.service';
import * as XLSX from 'xlsx';
import { TyreRetreadingFormComponent } from '../tyre-retreading-form/tyre-retreading-form.component';
import { TyreRetreadingService } from '../tyre-retreading.service';

@Component({
  selector: 'app-tyre-retreading-all',
  templateUrl: './tyre-retreading-all.component.html',
  styleUrls: ['./tyre-retreading-all.component.scss']
})
export class TyreRetreadingAllComponent {

  searchValue = '';
  accessRoles: RolesBasedAuthorization;
  //set table columns
  displayedColumns: string[] = [];
  activeFilters: { column: string; values: string[] }[] = [];
  filters: { [key: string]: string[] } = {};
  dataSource = new MatTableDataSource<TyreRetreading>(ELEMENT_DATA);
  //list of all columns
  allColumns: string[] = [
    'refId',
    'tyre',
    'retreadingOutDate',
    'retreadingInDate',
    // 'tyreId',
    'treadDepth',
    'retreadCost',
    'vendorName',
    'employeeName',
    // 'lifeAfterRetread',
    // 'sentBy',
    // 'tyreId',
    // 'treadDepth',
    // 'sentBy',
    // 'lifeAfterRetread',
    // 'retreadCost',
    // 'notes',
  ];

  //set table columns
  defaultColumns: string[] = [
    'refId',
    'tyre',
    'retreadingOutDate',
    'retreadingInDate',
    'employeeName',
    'vendorName',
    'retreadCost',
    'treadDepth',
    // 'tyreId',
    // 'treadDepth',
    // 'lifeAfterRetread',
    // 'sentBy',
    // 'tyreId',
    // 'sentBy',
    // 'lifeAfterRetread',
    // 'retreadCost',
    // 'notes',
    'action',
  ];

  sampleColumnConfig: ColumnConfig = {
    columnDef: 'tyre',
    header: 'Tyre',
    cell: (element: any) => `${element.tyreId}`,
    sortable: true,
    filterable: true,
    width: '100px',
  };

  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'retreadingInDate',
      header: 'Retread In Date',
      // cell: (element: TyreRetreadingOut) => `${formatDate(element.retreadingInDate, 'dd/MM/yyyy', 'en-US')}`,
      cell: (element: TyreRetreading) =>
        element?.retreadingInDate
          ? formatDate(
            element.retreadingInDate instanceof Timestamp
              ? element.retreadingInDate.toDate()
              : element.retreadingInDate,
            'dd/MM/yyyy',
            'en-US'
          )
          : '-',
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'retreadingOutDate',
      header: 'Retread Out Date',
      // cell: (element: TyreRetreadingOut) => `${formatDate(element.retreadingOutDate, 'dd/MM/yyyy', 'en-US')}`,
      cell: (element: TyreRetreading) =>
        element?.retreadingOutDate
          ? formatDate(
            element.retreadingOutDate instanceof Timestamp
              ? element.retreadingOutDate.toDate()
              : element.retreadingOutDate,
            'dd/MM/yyyy',
            'en-US'
          )
          : '-',
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'tyre',
    //   header: 'Tyre',
    //   cell: (element: TyreRetreadingOut) => {
    //     const tyre: any = this.tyreEntry.find(
    //       (item: any) => item.id === element.tyre
    //     );
    //     return tyre ? tyre.tyreId : '';
    //   },
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'tyre',
      header: 'Tyre',
      // cell: (element: TyreRetreadingOut) => {
      //   const tyre: any = this.tyreEntry.find(
      //     (item: any) => item.id === element.tyre
      //   );
      //   return tyre ? tyre.tyreId : '';
      // },
      cell: (element: TyreRetreading) => `${element.tyre || '-'}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'treadDepth',
      // header: 'Retreaded Tread Depth(CMs)',
      header: 'Tread Depth (CMs)',
      cell: (element: TyreRetreading) => `${element.treadDepth || '-'}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'vendorName',
      header: 'Retread Vendor',
      cell: (element: TyreRetreading) => `${element.vendorName || '-'}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'refId',
      header: '#RefId',
      cell: (element: TyreRetreading) => `${element.refId || '-'}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'employeeName',
      header: 'Sent By',
      cell: (element: TyreRetreading) => `${element.employeeName || '-'}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'lifeAfterRetread',
      // header: 'Estimated life after retread(KMs)',
      header: 'Estimated life (KMs)',
      cell: (element: TyreRetreading) => `${element.lifeAfterRetread || '-'}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'retreadCost',
      // header: 'Retreading Cost(Rs)',
      header: 'Cost (Rs)',
      cell: (element: TyreRetreading) => `${element.retreadCost || '-'}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'notes',
      header: 'Notes',
      cell: (element: TyreRetreading) => `${element.notes || '-'}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

  columnFilteringEnabled = false;
  originalData: TyreRetreading[] = [];
  tyreEntry: TyreEntry[] = [];
  tyreRetreadOutData: TyreRetreadingOut[] = []

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  EmpData: EmployeeMaster[];
  vendors: any[];

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  constructor(
    public dialog: MatDialog,
    public createFormDialogRef: MatDialogRef<TyreRetreadingFormComponent>,
    @Inject(DOCUMENT) private document: Document,
    public tyreRetreadingService: TyreRetreadingService,
    private rolesBasedAuthService: RolesBasedAuthService,
    private datePipe: DatePipe,
    private employeeMasterService: EmployeeMasterService,
    private vendorMasterService: VendorMasterService,
    private authService: AuthService
  ) { }

  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();

    this.initializeData();
    this.getAccessRoles();
  }

  initializeData() {
    console.log('initialoizer called');
    forkJoin({
      // locationMaster: this.locationMasterService.getFilteredLocationMaster(),
      // tyreBrands: this.tyreEntryService.getTyreBrands(),
      // tyreModals: this.tyreEntryService.getModelsFromTyreEntry(),
      // vehicleMaster: this.backendService.getAllVehicleMasterOfLoggedInUser(),
      // tyreSizeData: this.tyreSizeService.getAllTyreSize("Active"),
      // tyreEntry: this.tyreRetreadingService.getFilteredTyres()
      tyreEntry: firstValueFrom(this.tyreRetreadingService.getFilteredTyres()),
      EmpData: firstValueFrom(this.employeeMasterService.getAllEmployeeMaster(undefined, 'employee')),
      // suppliers: firstValueFrom(this.vendorMasterService.getFilteredVendorMaster()),
      suppliers: this.vendorMasterService.getServiceCenterVendorMaster('tyres'),
      // tyreRetreadOut: firstValueFrom(this.tyreRetreadingService.getAllTyreRetreadingOut("unreturned")),
      // tyreRetreadIn: firstValueFrom(this.tyreRetreadingService.getAllTyreRetreadingIn())

    }).subscribe(
      async (results) => {
        console.log('res123', results);

        this.tyreEntry = results.tyreEntry as TyreEntry[];
        this.EmpData = results.EmpData as EmployeeMaster[];
        this.vendors = results.suppliers
        // this.tyreRetreadOutData = results.tyreRetreadOut as TyreRetreadingOut[]

        this.getDatasourceData()
      },
      (error) => {
        console.error('Error initializing data:', error);
      }
    );
  }


  async getAccessRoles() {
    try {
      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'tyre',
          'Tyre Retreading'
        );
      // const flattenedArray = data.reduce((acc: any, obj: any) => {
      //   const newObj: any = {};
      //   for (const key in obj) {
      //     newObj[key] = obj[key] === 'true';
      //   }
      //   return { ...acc, ...newObj };
      // }, {});
      this.accessRoles = data[0];
    } catch (error) {
      console.log('error while fetching data');
    }
  }

  // getTyreEntries() {
  //   this.tyreRetreadingService.getFilteredTyres().subscribe(data => {
  //     this.tyreEntry = data as TyreEntry[];

  //     this.getDatasourceData()
  //   });
  // }

  // getDatasourceData() {
  //   this.tyreRetreadingService.getAllTyreRetreadingIn().subscribe(data => {
  //     let itemArray = data

  //     itemArray.forEach((item: any) => {
  //       const tyre = this.tyreEntry?.find((x: any) => x.id === item.tyreId);
  //       item['tyre'] = tyre ? tyre?.tyreId : null

  //       const driver = this.EmpData?.find((x) => x.id === item.sentBy)
  //       item['employeeName'] = driver ? driver?.name : null

  //       const vendor = this.vendors?.find((x) => x.id === item.retreadvendorId)
  //       item['vendorName'] = vendor ? vendor?.vendorName : null
  //     })

  //     console.log("TyreRetreadingIn data", itemArray, data)

  //     this.originalData = itemArray as TyreRetreading[];
  //     this.dataSource.data = itemArray as TyreRetreading[];
  //     this.convertTimestamp(this.dataSource.data);
  //     this.applyFilters();
  //   });

  //   this.tyreRetreadingService.getAllTyreRetreadingOut("unreturned").subscribe(data => {
  //     let itemArray = data

  //     itemArray.forEach((item: any) => {
  //       const tyre = this.tyreEntry?.find((x: any) => x.id === item.tyreId);
  //       item['tyre'] = tyre ? tyre?.tyreId : null

  //       const driver = this.EmpData?.find((x) => x.id === item.sentBy)
  //       item['employeeName'] = driver ? driver?.name : null

  //       const vendor = this.vendors?.find((x) => x.id === item.retreadvendorId)
  //       item['vendorName'] = vendor ? vendor?.vendorName : null
  //     })

  //     console.log("TyreRetreadingOut data", itemArray, data)

  //     this.originalData = itemArray as TyreRetreading[];
  //     this.dataSource.data = itemArray as TyreRetreading[];
  //     this.convertTimestamp(this.dataSource.data);
  //     this.applyFilters();
  //   });
  // }

  // getDatasourceData() {
  //   let combinedData: TyreRetreading[] = [];

  //   this.tyreRetreadingService.getAllTyreRetreadingIn().subscribe(dataIn => {
  //     // let itemArrayIn = this.mapTyreRetreadingData(dataIn, 'out');

  //     // combinedData = [...combinedData, ...itemArrayIn];

  //     this.tyreRetreadingService.getAllTyreRetreadingOut("unreturned").subscribe(dataOut1 => {
  //       let itemArrayOut = this.mapTyreRetreadingData(dataOut1, 'out');

  //       this.tyreRetreadingService.getAllTyreRetreadingOut("both").subscribe(dataOut => {
  //         // let itemArrayOut = this.mapTyreRetreadingData(dataOut);

  //         let CombData = dataIn.map((item) => ({
  //           ...item,
  //           sentBy: dataOut.find((x) => x['id'] === item['retreadOutId'])?.['sentBy'],
  //           retreadvendorId: dataOut.find((x) => x['id'] === item['retreadOutId'])?.['retreadvendorId'],
  //           retreadingOutDate: dataOut.find((x) => x['id'] === item['retreadOutId'])?.['retreadingOutDate'],
  //         }))

  //         // combinedData = this.mapTyreRetreadingData(CombData);
  //         combinedData = this.mapTyreRetreadingData(CombData, 'in');

  //         combinedData = [...combinedData, ...itemArrayOut].sort((a, b) =>
  //           (a?.tyre?.toString() || "").localeCompare(b?.tyre?.toString() || "")
  //         );

  //         console.log("CombData", CombData)

  //         console.log("Combined TyreRetreading Data", combinedData);
  //         this.originalData = combinedData;
  //         this.dataSource.data = combinedData;
  //         this.convertTimestamp(this.dataSource.data);
  //         this.applyFilters();
  //       })
  //     });
  //   });
  // }

  // getDatasourceData() {
  //   let combinedData: TyreRetreading[] = [];

  //   forkJoin({
  //     dataIn: firstValueFrom(this.tyreRetreadingService.getAllTyreRetreadingIn()),
  //     dataOut1: firstValueFrom(this.tyreRetreadingService.getAllTyreRetreadingOut("unreturned")),
  //     dataOut: firstValueFrom(this.tyreRetreadingService.getAllTyreRetreadingOut("both"))
  //     // dataIn: firstValueFrom(this.tyreRetreadingService.getAllTyreRetreadingIn()),
  //     // dataOut1: firstValueFrom(this.tyreRetreadingService.getAllTyreRetreadingOut("unreturned")),
  //     // dataOut: firstValueFrom(this.tyreRetreadingService.getAllTyreRetreadingOut("both"))
  //   }).subscribe(
  //     ({ dataIn, dataOut1, dataOut }) => {
  //       console.log("res123", dataIn, dataOut1, dataOut);

  //       let itemArrayOut = this.mapTyreRetreadingData(dataOut1, 'out');

  //       let CombData = dataIn.map((item) => ({
  //         ...item,
  //         sentBy: dataOut.find((x) => x['id'] === item['retreadOutId'])?.['sentBy'],
  //         retreadvendorId: dataOut.find((x) => x['id'] === item['retreadOutId'])?.['retreadvendorId'],
  //         retreadingOutDate: dataOut.find((x) => x['id'] === item['retreadOutId'])?.['retreadingOutDate'],
  //       }));

  //       combinedData = this.mapTyreRetreadingData(CombData, 'in');
  //       combinedData = [...combinedData, ...itemArrayOut].sort((a, b) =>
  //         (a?.tyre?.toString() || "").localeCompare(b?.tyre?.toString() || "")
  //       );

  //       console.log("CombData", CombData);
  //       console.log("Combined TyreRetreading Data", combinedData);

  //       this.originalData = combinedData;
  //       this.dataSource.data = combinedData;
  //       this.convertTimestamp(this.dataSource.data);
  //       this.applyFilters();
  //     },
  //     (error) => {
  //       console.error("Error fetching tyre retreading data:", error);
  //     }
  //   );
  // }

  getDatasourceData() {
    let combinedData: TyreRetreading[] = [];

    this.tyreRetreadingService.getAllTyreRetreadingIn().pipe(
      switchMap(dataIn =>
        this.tyreRetreadingService.getAllTyreRetreadingOut("unreturned").pipe(
          switchMap(dataOut1 =>
            this.tyreRetreadingService.getAllTyreRetreadingOut("both").pipe(
              map(dataOut => ({ dataIn, dataOut1, dataOut }))
            )
          )
        )
      )
    ).subscribe(({ dataIn, dataOut1, dataOut }) => {
      let itemArrayOut = this.mapTyreRetreadingData(dataOut1, 'out');

      let CombData = dataIn.map((item) => ({
        ...item,
        sentBy: dataOut.find((x) => x['id'] === item['retreadOutId'])?.['sentBy'],
        // refId: dataOut.find((x) => x['id'] === item['retreadOutId'])?.['refId'],
        retreadvendorId: dataOut.find((x) => x['id'] === item['retreadOutId'])?.['retreadvendorId'],
        retreadingOutDate: dataOut.find((x) => x['id'] === item['retreadOutId'])?.['retreadingOutDate'],
      }));

      combinedData = this.mapTyreRetreadingData(CombData, 'in');
      combinedData = [...combinedData, ...itemArrayOut].sort((a, b) =>
        (a?.tyre?.toString() || "").localeCompare(b?.tyre?.toString() || "")
      );

      console.log("CombData", CombData);
      console.log("Combined TyreRetreading Data", combinedData);

      //===
      combinedData.sort((a, b) => {

        const dateA =
          a.retreadingInDate instanceof Timestamp
            ? a.retreadingInDate.toDate()
            : a.retreadingInDate
              ? new Date(a.retreadingInDate)
              : a.retreadingOutDate instanceof Timestamp
                ? a.retreadingOutDate.toDate()
                : a.retreadingOutDate
                  ? new Date(a.retreadingOutDate)
                  : new Date(0);

        const dateB =
          b.retreadingInDate instanceof Timestamp
            ? b.retreadingInDate.toDate()
            : b.retreadingInDate
              ? new Date(b.retreadingInDate)
              : b.retreadingOutDate instanceof Timestamp
                ? b.retreadingOutDate.toDate()
                : b.retreadingOutDate
                  ? new Date(b.retreadingOutDate)
                  : new Date(0);

        return dateB.getTime() - dateA.getTime(); // 🔥 DESC
      });
      //===
      this.originalData = combinedData;
      this.dataSource.data = combinedData;
      this.convertTimestamp(this.dataSource.data);
      this.applyFilters();
    });
  }



  // Helper function to map tyre, employee, and vendor details
  private mapTyreRetreadingData(data: any[], flag: string): TyreRetreading[] {
    return data.map(item => ({
      ...item,
      tyre: this.tyreEntry?.find((x: any) => x.id === item.tyreId)?.tyreId || null,
      employeeName: this.EmpData?.find((x) => x.id === item.sentBy)?.name || null,
      vendorName: this.vendors?.find((x) => x.id === item.retreadvendorId)?.vendorName || null,
      flag
    }));
  }



  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;

  }

  convertTimestamp(TyreRetreadingOut: any): any {
    TyreRetreadingOut?.forEach((element: any) => {
      if (element!['retreadingInDate']) {
        element!['retreadingInDate'] = element!['retreadingInDate']?.toDate();
        element!['retreadingInDate'] = this.datePipe.transform(
          element!['retreadingInDate'],
          'yyyy-MM-dd'
        );
      }
      if (element!['retreadingOutDate']) {
        element!['retreadingOutDate'] = element!['retreadingOutDate']?.toDate();
        element!['retreadingOutDate'] = this.datePipe.transform(
          element!['retreadingOutDate'],
          'yyyy-MM-dd'
        );
      }
    });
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

  toggleColumnFiltering() {
    this.resetFilters();
    this.columnFilteringEnabled = !this.columnFilteringEnabled;
  }

  restoreDefaultColumns() {
    this.displayedColumns = this.defaultColumns.slice();
  }

  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    //open vehicly type master form dialog
    //if mobile then open router link instead of dialog

    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.width = '75vw';
    dialogConfig.height = '90vh';
    dialogConfig.maxWidth = '75vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      gridData: this.originalData,
      tyreEntry: this.tyreEntry,
      canDelete: this?.accessRoles?.canDelete,
      selectedIndex: 0
    };

    // const dialogRef = this.dialog.open(TyreRetreadingFormComponent, dialogConfig);
    // const dialogRef = this.dialog.open(TyreRetreadingOutFormComponent, dialogConfig);
    const dialogRef = this.dialog.open(TyreRetreadingFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`TyreSizeForm Dialog result: ${result}`);
    });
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

    console.log('activeFilters', activeFilters);

    const searchValue = this.searchValue.trim().toLowerCase();

    if (!searchValue || searchValue === '') {
      this.applySearch();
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

  applyFilterOnEnter(event: KeyboardEvent, column: string) {
    if (event.key === 'Enter') {
      event.preventDefault();
      const value = (event.target as HTMLInputElement).value;
      console.log('value', value);
      // if (value) {
      //   this.filters[column] = value;
      // } else {
      //   delete this.filters[column];
      // }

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

  async deleteRecord(id: string, formData: any) {
    //show confirmation dialog

    const tyre = this.tyreEntry.find((x) => x.id === formData.tyreId)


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
    consfirmDialogRef.afterClosed().subscribe(async (result) => {
      console.log(`Dialog result: ${result}`);
      if (result) {
        await this.tyreRetreadingService.deleteTyreRetreadingIn(id, formData).then(async () => {
          //   console.log("formData", formData)
          //   // if (this.tyreRetreadingService.getTyreRetreadingOutByTyreId(formData?.tyreId)) {
          //   //   const tyreData: TyreRetreadingOut = firstValueFrom(this.tyreRetreadingService.getTyreRetreadingOutByTyreId(formData?.tyreId)!) as unknown as TyreRetreadingOut;
          //   //   console.log("tyreRetreadOut", tyreData);
          await this.tyreRetreadingService.changeIsRetreadStatusByTyreId(formData?.retreadOutId, false).then(() => {
            // console.log("tyreRetreadOut Updated")
            // })
          })
        });
        // this.tyreRetreadingService.deleteTyreRetreadingWithFlagOut(id, formData, tyre!.tyreId);

      }
    });
  }

  openViewFormDialog(docId: string, flag: string): void {
    console.log('ROW', docId);
    //open vehicly type master form dialog
    //if mobile then open router link instead of dialog

    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.width = '75vw';
    dialogConfig.height = '90vh';
    dialogConfig.maxWidth = '75vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = '250ms';
    dialogConfig.exitAnimationDuration = '250ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'view',
      id: docId,
      tyreEntry: this.tyreEntry,
      selectedIndex: flag === 'out' ? 1 : 0,
      page: 'all'
    };

    const dialogRef = this.dialog.open(TyreRetreadingFormComponent, dialogConfig);
    // const dialogRef = this.dialog.open(TyreRetreadingOutFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`TyreRetreadingForm Dialog result: ${result}`);
    });
  }

  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string,
    flag: string
  ): void {
    //open vehicly type master form dialog
    //if mobile then open router link instead of dialog

    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.width = '75vw';
    dialogConfig.height = '90vh';
    dialogConfig.maxWidth = '75vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      id: docId,
      gridData: this.originalData,
      tyreEntry: this.tyreEntry,
      canDelete: this?.accessRoles?.canDelete,
      // selectedIndex: flag === 'out' ? 0 : 1,
      selectedIndex: flag === 'out' ? 1 : 0,
      page: 'all'
    };

    const dialogRef = this.dialog.open(TyreRetreadingFormComponent, dialogConfig);
    // const dialogRef = this.dialog.open(TyreRetreadingOutFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`TyreSizeForm Dialog result: ${result}`);
      this.getDatasourceData()
    });
  }

  // exportAsExcel() {
  //   const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
  //     this.table.nativeElement
  //   ); //converts a DOM TABLE element to a worksheet
  //   const wb: XLSX.WorkBook = XLSX.utils.book_new();
  //   XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

  //   /* save to file */
  //   XLSX.writeFile(wb, 'All Retread Tyres.xlsx');
  // }
  //===
  exportAsExcel() {
    const originalPageSize = this.paginator.pageSize;
    const originalPageIndex = this.paginator.pageIndex;

    this.paginator.pageSize = this.dataSource.data.length;
    this.paginator.pageIndex = 0;
    this.dataSource._updateChangeSubscription();

    setTimeout(() => {
      const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
        this.table.nativeElement,
        { raw: true }
      );

      Object.keys(ws).forEach(key => {
        if (key.startsWith('E')) {
          if (ws[key]?.v) {
            ws[key].v = `${ws[key].v}`;
            ws[key].t = 's';
          }
        }
      });

      const wb: XLSX.WorkBook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

      XLSX.writeFile(wb, 'All Retread Tyres.xlsx');

      this.paginator.pageSize = originalPageSize;
      this.paginator.pageIndex = originalPageIndex;
      this.dataSource._updateChangeSubscription();
    });
  }

  exportAsPDF() {
    const oldPageSize = this.paginator.pageSize;
    this.paginator.pageSize = this.originalData.length;
    this.dataSource._updateChangeSubscription();

    setTimeout(() => {

      const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
        this.table.nativeElement
      );

      let json: any[] = XLSX.utils.sheet_to_json(ws, { defval: '' });
      if (!Array.isArray(json)) json = [];

      json.forEach(row => {

        // ===== Retread Out Date =====
        if (row['Retread Out Date']) {
          if (typeof row['Retread Out Date'] === 'number') {
            const d = XLSX.SSF.parse_date_code(row['Retread Out Date']);
            if (d) {
              row['Retread Out Date'] =
                String(d.d).padStart(2, '0') + '/' +
                String(d.m).padStart(2, '0') + '/' +
                d.y;
            }
          } else {
            row['Retread Out Date'] = String(row['Retread Out Date']);
          }
        }

        // ===== Retread In Date =====
        if (row['Retread In Date']) {
          if (typeof row['Retread In Date'] === 'number') {
            const d = XLSX.SSF.parse_date_code(row['Retread In Date']);
            if (d) {
              row['Retread In Date'] =
                String(d.d).padStart(2, '0') + '/' +
                String(d.m).padStart(2, '0') + '/' +
                d.y;
            }
          } else {
            row['Retread In Date'] = String(row['Retread In Date']);
          }
        }

      });

      const docDefinition: any = {
        pageSize: 'A4',
        pageOrientation: 'landscape',
        content: [
          { text: 'All Retread Tyres', style: 'header' },
          this._table(json, Object.getOwnPropertyNames(json[0] || {})),
        ],
      };

      pdfMake.createPdf(docDefinition)
        .download('All Retread Tyres.pdf');

      this.paginator.pageSize = oldPageSize;
      this.dataSource._updateChangeSubscription();

    }, 0);
  }

  //===


  // exportAsPDF() {
  //   const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
  //     this.table.nativeElement
  //   ); //converts a DOM TABLE element to a worksheet
  //   const wb: XLSX.WorkBook = XLSX.utils.book_new();
  //   XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

  //   /* save to file */
  //   const json = XLSX.utils.sheet_to_json(ws);
  //   // eslint-disable-next-line @typescript-eslint/no-explicit-any
  //   const docDefinition: any = {
  //     pageSize: 'A4',
  //     content: [
  //       { text: 'Tyre Size', style: 'header' },
  //       this._table(json, Object.getOwnPropertyNames(json[0])),
  //     ],
  //   };
  //   pdfMake.createPdf(docDefinition).download('All Retread Tyres' + '.pdf');
  // }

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

  truncateTitle(title: string, maxLength: number = 19) {
    // console.log("title", title);
    // let docMaster = this.documentMasterData.filter(data=>data['id'] == title)
    // console.log("docMaster",docMaster[0]?.['title']);
    // let titleValue = docMaster[0]?.['title']
    return title?.length > maxLength ? title?.substring(0, maxLength) + '...' : title;
    // return titleValue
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
}

const ELEMENT_DATA: TyreRetreading[] = [
  {
    id: 'ABC',
    retreadingInDate: new Date(),
    retreadingOutDate: new Date(),
    tyreId: '123',
    treadDepth: '21',
    vendorName: 'anyone',
    retreadvendorId: 'anyone',
    sentBy: 'anyone',
    lifeAfterRetread: '21',
    retreadCost: '1000',
    isRetreaded: false,
    refId: 12,
    notes: 'none'
  }
];
