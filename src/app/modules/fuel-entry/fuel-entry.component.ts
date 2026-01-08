import { ScrollStrategy, ScrollStrategyOptions } from '@angular/cdk/overlay';
import { Component, ElementRef, ViewChild } from '@angular/core';
import {
  MatDialog,
  MatDialogRef,
  MatDialogConfig,
} from '@angular/material/dialog';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as XLSX from 'xlsx';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { PetroCardFormComponent } from '../petro-card/petro-card-form/petro-card-form.component';
import { PetroCardService } from '../petro-card/petro-card.service';
import { VendorMasterService } from '../vendor-master/vendor-master.service';
import { FuelEntryFormComponent } from './fuel-entry-form/fuel-entry-form.component';
import { FuelEntryMaster } from 'src/app/shared/interfaces/fuel-entry';
import { FuelEntryService } from './fuel-entry.service';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { VehicleRegisterService } from '../vehicle-register/vehicle-register.service';
import { EmployeeMasterService } from '../employee-master/employee-master.service';
import { VehicleTypeMasterService } from '../vehicle-type-master/vehicle-type-master.service';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { BackendService } from 'src/app/shared/services/backend.service';
import { firstValueFrom, forkJoin } from 'rxjs';
@Component({
  selector: 'app-fuel-entry',
  templateUrl: './fuel-entry.component.html',
  styleUrls: ['./fuel-entry.component.scss'],
})
export class FuelEntryComponent {
  displayedColumns: string[] = [];
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  scrollStrategy: ScrollStrategy;
  dataSource = new MatTableDataSource<FuelEntryMaster>();
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  originalData: FuelEntryMaster[] = [];
  searchValue = '';
  getAccessRole: any;
  // set table columns
  columnConfigs: ColumnConfig[] = [];
  vendorData: any[] = [];
  vehicleList: any[] = [];
  fuelStationList: any[] = [];
  driverList: any[] = [];
  allDrivers: any[] = [];
  petroCards: any[] = [];
  fuelType: any;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  constructor(
    public dialog: MatDialog,
    private vendorMasterService: VendorMasterService,
    private vehicleRegisterService: VehicleRegisterService,
    private employeeMasterService: EmployeeMasterService,
    //  public fuelEntryService: FuelEntryService,
    private petroCardService: PetroCardService,
    private fuelEntrySerive: FuelEntryService,
    private vtmService: VehicleTypeMasterService,
    public rolesBasedAuthService: RolesBasedAuthService,
    private backendService: BackendService,
    public authService: AuthService,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public createFormDialogRef: MatDialogRef<PetroCardFormComponent>
  ) {
    this.scrollStrategy = this.scrollStrategyOptions.noop();
    // this.getFuelStation();
    // this.getVehicleList();
    // this.getDriverList();
    // this.getPetroCards();
    // this.vtmService.fuelTypes$.subscribe((data: any) => {
    //   this.fuelType = data;
    //   console.log("fuelType", this.fuelType);

    // })
  }

  //set table default columns
  defaultColumns: string[] = [
    'referenceNumber',
    'fuelDate',
    // 'fuelTime',
    // 'vehicleValue',
    'vehicleNum',
    'vendorName',
    // 'fuelValue',
    'fuelTypeValue',
    // 'fuelType',
    'fuelAmount',
    'status',
    'action',
    // 'referenceNumber',
    // 'referenceDate',
    // 'odometerReading',
    // 'fuelDate',
    // 'fuelTime',
    // 'vehicleValue',
    // 'driverValue',
    // 'fuelValue',
    // 'fuelType',
    // 'fuelAmount',
    // 'action',
  ];

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngOnInit() {
    this.getAccessRoles()
    this.initializeData()
    // this.getFuelStation();
    // this.getVehicleList();
    // this.getDriverList();
    // this.getPetroCards();
    // this.vtmService.fuelTypes$.subscribe((data: any) => {
    //   this.fuelType = data;
    //   console.log("fuelType", this.fuelType);

    // })

    this.displayedColumns = this.defaultColumns.slice();
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;

    // this.vendorMasterService
    //   .getServiceCenterVendorMaster('fuel')
    //   .then((data: any) => {
    //     this.vendorData = data;
    //   });
    this.columnConfigs = [
      {
        columnDef: 'referenceNumber',
        header: 'Ref Number',
        cell: (element: FuelEntryMaster) => `${element.referenceNumber}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'fuelDate',
        header: 'Fuel Date & Time',
        cell: (element: FuelEntryMaster) => {
          const date: any = element.fuelDate;
          if (date && date instanceof Timestamp) {
            return `${this.formatDate(date.toDate())} ${element.fuelTime}`;
          } else return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      // {
      //   columnDef: 'fuelTime',
      //   header: 'Fuel Time',
      //   cell: (element: FuelEntryMaster) => `${element.fuelTime}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      // {
      //   columnDef: 'vehicleValue',
      //   header: 'Vehicle Number',
      //   cell: (element: FuelEntryMaster) => {
      //     const matchingVehicle = this.vehicleList.find(
      //       (x: any) => x.id === element.vehicleValue
      //     );
      //     return matchingVehicle ? matchingVehicle.numberPlate : '-';
      //   },
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      // {
      //   columnDef: 'fuelValue',
      //   header: 'Fuel Station',
      //   cell: (element: FuelEntryMaster) => {
      //     const fuelVal = this.fuelStationList.find(
      //       (x: any) => x.id === element.fuelValue
      //     );
      //     return fuelVal ? fuelVal.vendorName : '-';
      //   },
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'vendorName',
        header: 'Fuel Station',
        // cell: (element: FuelEntryMaster) => `${element.vendorName}`,
        cell: (element: FuelEntryMaster) => {
          return element.vendorName || this.fuelStationList.find(
            (x: any) => x.id === element.fuelValue
          )?.vendorName || '-';
          // fuelVal.vendorName
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'fuelTypeValue',
        header: 'Fuel Type',
        cell: (element: FuelEntryMaster) => `${element.fuelTypeValue}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      // {
      //   columnDef: 'fuelType',
      //   header: 'Fuel Type',
      //   cell: (element: FuelEntryMaster) => `${element.fuelType}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'vehicleNum',
        header: 'Vehicle',
        cell: (element: FuelEntryMaster) => `${element.vehicleNum}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'fuelAmount',
        header: 'Fuel Amount',
        cell: (element: any) =>
          element.fuelAmount
            ? `${this.numberWithCommas(element.fuelAmount)}`
            : '-',
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'referenceDate',
        header: 'Reference Date',
        cell: (element: FuelEntryMaster) => {
          const date: any = element.referenceDate;
          if (date && date instanceof Timestamp) {
            return this.formatDate(date.toDate());
          } else return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'odometerReading',
        header: 'Odometer Reading (km)',
        cell: (element: FuelEntryMaster) => `${element.odometerReading}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'fuelQty',
        header: 'Fuel Quantity',
        cell: (element: any) => `${element.fuelQty}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'fuelRate',
        header: 'Fuel Rate',
        cell: (element: any) => `${element.fuelRate}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'driverName',
        header: 'Driver Name',
        cell: (element: any) => `${element.driverName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      // {
      //   columnDef: 'driverValue',
      //   header: 'Driver Name',
      //   cell: (element: FuelEntryMaster) => {
      //     const fuelVal = this.driverList.find(
      //       (x: any) => x.id === element.driverValue
      //     );
      //     return fuelVal ? fuelVal.name : '-';
      //   },
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'paymentMode',
        header: 'Payment Mode',
        cell: (element: any) =>
          element?.paymentMode
            ? this.getPaymentMode(element?.paymentMode)
            : '-',
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'status',
        header: 'Status',
        cell: (element: FuelEntryMaster) => `${element.status}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'formType',
        header: 'Entry Type',
        cell: (element: any) =>
          element?.formType === 'vehicle' ? 'By Vehicle' : 'By Fuel Station',
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'receiptNumber',
        header: 'Receipt Number',
        cell: (element: FuelEntryMaster) => `${element.receiptNumber}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'remarks',
        header: 'Remarks',
        cell: (element: FuelEntryMaster) => `${element.remarks}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
    ];
  }


  initializeData() {
    forkJoin({
      driverList: firstValueFrom(this.employeeMasterService.getAllEmployeeMaster(undefined, "driver")),
      vehicleList: firstValueFrom(this.backendService.getAllVehicleMasterOfLoggedInUser()),
      fuelStationList: this.vendorMasterService.getServiceCenterVendorMaster('fuel'),
      petroCards: firstValueFrom(this.petroCardService.getAllPetroCard()),
      fuelTypes: firstValueFrom(this.vtmService.fuelTypes$)
      // vehicleTypeMasterData: firstValueFrom(this.vtmService.getAllVehicleTypeMaster())
    }).subscribe((res) => {
      console.log("res123", res)

      this.driverList = res.driverList
      this.allDrivers = res.driverList
      this.vehicleList = res.vehicleList
      this.fuelStationList = res.fuelStationList
      this.vendorData = res.fuelStationList
      // this.vendorData = res.fuelStationList
      this.petroCards = res.petroCards
      this.fuelType = res.fuelTypes
      // this.vehicleTypeMasterData = res.vehicleTypeMasterData

      // this.vehicleList = res.vehicleList.filter((vehicle: any) => {
      //   let filterData = res.vehicleTypeMasterData.some((vtm: any) => {
      //     return (
      //       vtm.id === vehicle.vehicleTypeMaster &&
      //       // vtm.fuelType === 'Electric'
      //       vtm.fuelTypeId === this.getElectricId(this.fuelType)
      //     );
      //   })
      //   console.log("filterData", filterData)
      //   return filterData
      // })

      this.getDataSource()

    })
  }

  getDataSource() {
    this.fuelEntrySerive.getAllFuelEntry("both").subscribe((data: any) => {
      console.log('data', data);
      const originalArray: any = data as FuelEntryMaster[];
      const transformedArray = originalArray.flatMap((originalData: any) => {
        console.log('originalData', originalData);
        // return originalData?.itemList?.map((item: any) => {
        //   console.log('item', item);

        //   const vehicle = this.vehicleList.find((x) => x.id === (originalData.formType === 'vehicle' ? originalData.vehicleValue : item.vehicleNo))
        //   const vendor = this.vendorData.find((x) => x.id === (originalData.formType === 'vehicle' ? item.fuelStation : originalData.fuelValue))
        //   console.log("vendor", vendor);

        //   const fuelTypeValue = this.fuelType.find((x: any) => x.id === originalData.fuelType)
        //   const driverName = this.driverList.find((x: any) => x.id === (originalData.formType === 'vehicle' ? originalData.driverValue : item.driverName))
        //   return {
        //     ...item,
        //     fuelType:
        //       originalData.formType === 'vehicle'
        //         ? originalData?.fuelType
        //         : originalData?.fuelType,
        //     referenceDate: originalData?.referenceDate ?? null,
        //     referenceNumber: originalData?.referenceNumber ?? null,
        //     isSample: originalData?.isSample || null,
        //     vehicleValue:
        //       originalData.formType === 'vehicle'
        //         ? originalData.vehicleValue
        //         : item.vehicleNo,
        //     fuelDate: item.fuelDate ?? null,
        //     fuelTime: item.fuelTime ?? null,
        //     formType: originalData.formType ?? null,
        //     driverValue:
        //       originalData.formType === 'vehicle'
        //         ? originalData?.driverValue
        //         : item?.driverName,
        //     fuelValue:
        //       originalData.formType === 'vehicle'
        //         ? item.fuelStation
        //         : originalData.fuelValue,
        //     id: originalData.id,
        //     status: originalData.status ?? null,
        //     vehicleNum: vehicle?.numberPlate ?? null,
        //     vendorName: vendor?.vendorName ?? null,
        //     fuelTypeValue: fuelTypeValue?.value ?? null,
        //     driverName: driverName?.name ?? null
        //   };
        // });

        // If itemList has data, map it
        if (originalData?.itemList?.length > 0) {
          return originalData.itemList.map((item: any) => {
            const vehicle = this.vehicleList.find((x) => x.id === (originalData.formType === 'vehicle' ? originalData.vehicleValue : item.vehicleNo));
            const vendor = this.vendorData.find((x) => x.id === (originalData.formType === 'vehicle' ? item.fuelStation : originalData.fuelValue));
            const fuelTypeValue = this.fuelType.find((x: any) => x.id === originalData.fuelType);
            const driverName = this.driverList.find((x: any) => x.id === (originalData.formType === 'vehicle' ? originalData.driverValue : item.driverName));

            return {
              ...item,
              fuelType: originalData.fuelType,
              referenceDate: originalData.referenceDate ?? null,
              referenceNumber: originalData.referenceNumber ?? null,
              isSample: originalData.isSample || null,
              vehicleValue: originalData.formType === 'vehicle' ? originalData.vehicleValue : item.vehicleNo,
              fuelDate: item.fuelDate ?? null,
              fuelTime: item.fuelTime ?? null,
              formType: originalData.formType ?? null,
              driverValue: originalData.formType === 'vehicle' ? originalData.driverValue : item?.driverName,
              fuelValue: originalData.formType === 'vehicle' ? item.fuelStation : originalData.fuelValue,
              id: originalData.id,
              status: originalData.status ?? null,
              vehicleNum: vehicle?.numberPlate ?? null,
              vendorName: vendor?.vendorName ?? null,
              fuelTypeValue: fuelTypeValue?.value ?? null,
              driverName: driverName?.name ?? null,
            };
          });
        } else {
          // If itemList is empty, still return a single object for this entry
          const vehicle = this.vehicleList.find((x) => x.id === originalData.vehicleValue);
          const vendor = this.vendorData.find((x) => x.id === originalData.fuelValue);
          const fuelTypeValue = this.fuelType.find((x: any) => x.id === originalData.fuelType);
          const driverName = this.driverList.find((x: any) => x.id === originalData.driverValue);

          return [{
            fuelType: originalData.fuelType,
            referenceDate: originalData.referenceDate ?? null,
            referenceNumber: originalData.referenceNumber ?? null,
            isSample: originalData.isSample || null,
            vehicleValue: originalData.vehicleValue,
            fuelDate: null,
            fuelTime: null,
            formType: originalData.formType ?? null,
            driverValue: originalData.driverValue,
            fuelValue: originalData.fuelValue,
            id: originalData.id,
            status: originalData.status ?? null,
            vehicleNum: vehicle?.numberPlate ?? null,
            vendorName: vendor?.vendorName ?? null,
            fuelTypeValue: fuelTypeValue?.value ?? null,
            driverName: driverName?.name ?? null,
          }];
        }
      });
      console.log("transformedArray", transformedArray);
      //this.originalData = transformedArray.sort((a: any, b: any) => b?.fuelDate - a?.fuelDate);
      //this.dataSource.data = transformedArray.sort((a: any, b: any) => b?.fuelDate - a?.fuelDate);
      //===
      this.originalData = transformedArray.sort(
        (a: any, b: any) =>
          new Date(
            `${this.formatDateForSort(b.fuelDate)} ${b.fuelTime || '00:00'}`
          ).getTime() -
          new Date(
            `${this.formatDateForSort(a.fuelDate)} ${a.fuelTime || '00:00'}`
          ).getTime()
      );

      this.dataSource.data = transformedArray.sort(
        (a: any, b: any) =>
          new Date(
            `${this.formatDateForSort(b.fuelDate)} ${b.fuelTime || '00:00'}`
          ).getTime() -
          new Date(
            `${this.formatDateForSort(a.fuelDate)} ${a.fuelTime || '00:00'}`
          ).getTime()
      );
      //===
      this.applyFilters();
    });
  }

  //===
  formatDateForSort(ts: any): string {
    const d = ts instanceof Timestamp ? ts.toDate() : new Date(ts);
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }
  //===
  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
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

  getPaymentMode(data: any) {
    switch (data) {
      case 'cash':
        return 'Cash';
      case 'card':
        return 'Card';
      case 'credit':
        return 'Credit';
      case 'upi':
        return 'UPI';
      case 'netBanking':
        return 'Net Banking';
      default:
        return this.petroCards.find((e: any) => e.id === data)?.cardName;
    }
  }

  // getPetroCards() {
  //   this.petroCardService.getAllPetroCard().subscribe((data: any) => {
  //     this.petroCards = data;
  //   });
  // }

  numberWithCommas(x: any) {
    const indianCurrencyFormatter = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const formattedValue = indianCurrencyFormatter.format(x);
    return formattedValue.replace('.00', '');
  }

  // getVehicleList() {
  //   this.vehicleRegisterService.getAllVehicleMaster().subscribe((data: any) => {
  //     this.vehicleList = data;
  //   });
  // }

  deleteSingleRecord(id: string, element: any) {
    //show confirmation dialog
    const enterAnimationDuration = '225ms';
    const exitAnimationDuration = '225ms';
    const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '350px',
      enterAnimationDuration,
      exitAnimationDuration,
      data: {
        title: 'Are you sure?',
        message: `Do you want to delete this record?123`,
        confirmButtonText: 'Yes',
        cancelButtonText: 'No',
      },
    });
    console.log('element', element);
    consfirmDialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.fuelEntrySerive
          .getFuelEntry(id)
          .then((success1: any) => {
            console.log('success1', success1);
            const filteredData = success1.itemList.filter(
              (item: any) => item.uuid !== element.uuid
            );
            success1.itemList = filteredData;
            this.fuelEntrySerive
              .updateFuelEntry(id, success1)
              .then((success2: any) => {
                console.log('success2', success2);
              })
              .catch((err: any) => {
                console.log('error', err);
              });
          })
          .catch((err: any) => {
            console.log('err', err);
          });
      }
    });
  }

  // getFuelStation() {
  //   this.vendorMasterService
  //     .getServiceCenterVendorMaster('fuel')
  //     .then((data: any) => {
  //       this.fuelStationList = data;
  //       this.vendorData = data;
  //     })
  //     .catch((error: any) => {
  //       console.log('error', error);
  //     });
  // }

  // getDriverList() {
  //   this.employeeMasterService.getAllEmployeeMaster().subscribe(data => {
  //     this.driverList = data.filter(
  //       (element: any) =>
  //         element.status === 'Active' && element.type === 'driver'
  //     );
  //   });
  // }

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
      fuelType: this.fuelType,
      canDelete: this.getAccessRole.canDelete,
      listingData: this.dataSource.data
    };
    const dialogRef = this.dialog.open(FuelEntryFormComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      // this.vtmService.fuelTypesSubject.next([]);
      // this.vtmService.getFuelTypes()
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

  openViewFormDialog(data: any): void {
    //if mobile then open router link instead of dialog
    let selectedVehicle = this.vehicleList.find(item => item.id == data.vehicleNo)
    console.log("selectedVehicle", selectedVehicle)
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = '250ms';
    dialogConfig.exitAnimationDuration = '250ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'view',
      // id: data?.docId,
      id: data?.id,
      fuelType: this.fuelType
    };
    const dialogRef = this.dialog.open(FuelEntryFormComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`FuelEntryFormComponent Dialog result: ${result}`);
    });
  }

  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    data: any
  ): void {
    console.log("data", data);
    let selectedVehicle = this.vehicleList.find(item => item.id == data.vehicleNo)
    console.log("selectedVehicle", selectedVehicle)
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      id: data?.id ? data?.id : null,
      title: 'entry',
      fuelType: this.fuelType,
      canDelete: this.getAccessRole.canDelete,
      selectedVehicle: selectedVehicle ? selectedVehicle : null,
      listingData: this.dataSource.data
    };

    const dialogRef = this.dialog.open(FuelEntryFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`FuelEntryFormComponent Dialog result: ${result}`);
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
        message: ` Do want to delete all records for reference number ${element?.referenceNumber} or just this one? Yes for all, No for just this one.`,
        // message: `This action will permanently delete all records associated with the reference number ${referenceNumber}. Are you sure you want to proceed?`,
        confirmButtonText: 'Yes',
        cancelButtonText: 'No',
      },
    });
    consfirmDialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.fuelEntrySerive
          .getFuelEntry(element.id)
          .then(async (scm: DocumentData | null) => {
            // await this.handleFuelEntry(scm);
            // if (this.data?.selectedVehicle) {
            //   console.log("this.data?.selectedVehicle", this.data?.selectedVehicle)
            //   this.selectedVehicle = this.data?.selectedVehicle;
            // }
            this.fuelEntrySerive.deleteFuelEntryWithFlag(id, scm);
          });
        // this.fuelEntrySerive.deleteFuelEntry(id, element?.referenceNumber);
      }
      // else {
      //   this.fuelEntrySerive
      //     .getFuelEntry(id)
      //     .then((success1: any) => {
      //       console.log('success1', success1);
      //       const filteredData = success1.itemList.filter(
      //         (item: any) => item.uuid !== element.uuid
      //       );
      //       success1.itemList = filteredData;
      //       this.fuelEntrySerive
      //         .updateFuelEntry(id, success1)
      //         .then((success2: any) => {
      //           console.log('success2', success2);
      //         })
      //         .catch((err: any) => {
      //           console.log('error', err);
      //         });
      //     })
      //     .catch((err: any) => {
      //       console.log('err', err);
      //     });
      // }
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
    XLSX.writeFile(wb, 'FuelEntry.xlsx');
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
        { text: 'Fuel Entry', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };
    pdfMake.createPdf(docDefinition).download('Fuel Entry' + '.pdf');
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
    if (cellValue === 'Expired' || cellValue === 'Inactive') {
      return 'text-soft-danger';
    } else if (cellValue === 'Active') {
      return 'text-soft-success';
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

  getNameById(data: any, def: any) {

    if (def == 'fuelType') {
      let vehData = this.fuelType.find((value: any) => value?.id === data)
      return vehData?.value;
    }
    else {
      return data;
    }
  }
}
