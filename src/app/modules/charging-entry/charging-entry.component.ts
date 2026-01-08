import { ScrollStrategy, ScrollStrategyOptions } from '@angular/cdk/overlay';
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
import { FuelEntryMaster } from 'src/app/shared/interfaces/fuel-entry';
import { ChargingEntryService } from './charging-entry.service';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { VehicleRegisterService } from '../vehicle-register/vehicle-register.service';
import { EmployeeMasterService } from '../employee-master/employee-master.service';
import { ChargingEntryFormComponent } from './charging-entry-form/charging-entry-form.component';
import { ChargingEntryMaster } from 'src/app/shared/interfaces/charging-entry';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { forkJoin, firstValueFrom } from 'rxjs';
import { BackendService } from 'src/app/shared/services/backend.service';

@Component({
  selector: 'app-charging-entry',
  templateUrl: './charging-entry.component.html',
  styleUrls: ['./charging-entry.component.scss'],
})
export class ChargingEntryComponent {
  displayedColumns: string[] = [];
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  scrollStrategy: ScrollStrategy;
  dataSource = new MatTableDataSource<FuelEntryMaster>();
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  getAccessRole: any;
  originalData: FuelEntryMaster[] = [];
  searchValue = '';
  // set table columns
  columnConfigs: ColumnConfig[] = [];
  vendorData: any[] = [];
  vehicleList: any[] = [];
  fuelStationList: any[] = [];
  driverList: any[] = [];
  petroCards: any[] = [];
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  constructor(
    public cdRef: ChangeDetectorRef,
    public dialog: MatDialog,
    private vendorMasterService: VendorMasterService,
    private vehicleRegisterService: VehicleRegisterService,
    private employeeMasterService: EmployeeMasterService,
    private petroCardService: PetroCardService,
    private fuelEntrySerive: ChargingEntryService,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    private backendService: BackendService,
    public rolesBasedAuthService: RolesBasedAuthService,
    public authService: AuthService,
    public createFormDialogRef: MatDialogRef<PetroCardFormComponent>
  ) {
    this.scrollStrategy = this.scrollStrategyOptions.noop();
    // this.getFuelStation();
    // this.getVehicleList();
    // this.getDriverList();
    // this.getPetroCards();
  }

  //set table default columns
  defaultColumns: string[] = [
    'referenceNumber',
    'chargingStartDate',
    // 'chargingEndDate',
    // 'vehicleValue',
    'vehicleNo',
    // 'chargingStation',
    'vendorName',
    'energyCost',
    'status',
    'action',
    // 'referenceNumber',
    // 'referenceDate',
    // 'odometerReading',
    // 'vehicleValue',
    // 'driverValue',
    // 'chargingStation',
    // 'chargingDuration',
    // 'energyCost',
    // 'action',
  ];

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngOnInit() {
    this.initializeData()
    this.getAccessRoles()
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
        header: 'Reference Number',
        cell: (element: ChargingEntryMaster) => `${element?.referenceNumber}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'vehicleNo',
        header: 'Vehicle',
        cell: (element: ChargingEntryMaster) => `${element?.vehicleNo}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'driverName',
        header: 'Driver Name',
        cell: (element: ChargingEntryMaster) => `${element?.driverName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'vendorName',
        header: 'Charging Station',
        cell: (element: ChargingEntryMaster) => `${element?.vendorName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },

      // {
      //   columnDef: 'chargingStation',
      //   header: 'Charging Station',
      //   cell: (element: ChargingEntryMaster) => {
      //     const matchingVehicle = this.vendorData.find(
      //       (x: any) => x.id === element?.chargingStation
      //     );
      //     return matchingVehicle ? matchingVehicle?.vendorName : '-';
      //   },
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      // {
      //   columnDef: 'vehicleValue',
      //   header: 'Vehicle Number',
      //   cell: (element: ChargingEntryMaster) => {
      //     const matchingVehicle = this.vehicleList.find(
      //       (x: any) => x.id === element?.vehicleValue
      //     );
      //     return matchingVehicle ? matchingVehicle?.numberPlate : '-';
      //   },
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      // {
      //   columnDef: 'driverValue',
      //   header: 'Driver Name',
      //   cell: (element: ChargingEntryMaster) => {
      //     const fuelVal = this.driverList.find(
      //       (x: any) => x.id === element?.driverValue
      //     );
      //     return fuelVal ? fuelVal?.name : '-';
      //   },
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'chargingStartDate',
        header: 'Charging Start Date and Time',
        cell: (element: ChargingEntryMaster) => {
          const date: any = element?.chargingStartDate;
          if (date && date instanceof Timestamp) {
            return `${this.formatDate(date.toDate())} ${element?.chargingStartTime
              }`;
          } else return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      // {
      //   columnDef: 'chargingStartTime',
      //   header: 'Charging Start Time',
      //   cell: (element: ChargingEntryMaster) => `${element.chargingStartTime}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      // {
      //   columnDef: 'chargingEndDate',
      //   header: 'Charging End Date',
      //   cell: (element: ChargingEntryMaster) => {
      //     const date: any = element.chargingEndDate;
      //     if (date && date instanceof Timestamp) {
      //       return `${this.formatDate(date.toDate())} ${
      //         element.chargingEndTime
      //       }`;
      //     } else return '-';
      //   },
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      // {
      //   columnDef: 'chargingEndTime',
      //   header: 'Charging End Time',
      //   cell: (element: ChargingEntryMaster) => `${element.chargingEndTime}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'chargingDuration',
        header: 'Charging Duration (mins)',
        cell: (element: ChargingEntryMaster) => {
          return `${element?.chargingDuration} mins` || '-';
        },
        sortable: true,
        filterable: true,
        width: '50px',
      },
      {
        columnDef: 'totalEnergy',
        header: 'Total Energy (kWh)',
        cell: (element: ChargingEntryMaster) => `${element?.totalEnergy}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'price',
        header: 'Price (/kWh)',
        cell: (element: ChargingEntryMaster) => `${element?.price}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'energyCost',
        header: 'Energy Cost',
        cell: (element: ChargingEntryMaster) =>
          element?.energyCost
            ? `${this.numberWithCommas(element?.energyCost)}`
            : '-',
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'referenceDate',
        header: 'Reference Date',
        cell: (element: ChargingEntryMaster) => {
          const date: any = element?.referenceDate;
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
        header: 'Odometer Reading',
        cell: (element: ChargingEntryMaster) => `${element?.odometerReading}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'paymentMode',
        header: 'Payment Mode',
        cell: (element: ChargingEntryMaster) =>
          this.getPaymentMode(element?.paymentMode),
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'receiptNumber',
        header: 'Receipt Number',
        cell: (element: ChargingEntryMaster) => `${element?.receiptNumber}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'status',
        header: 'Status',
        cell: (element: ChargingEntryMaster) => `${element?.status}`,
        sortable: true,
        filterable: true,
        width: '150px',
      },
      // {
      //   columnDef: 'remarks',
      //   header: 'Remarks',
      //   cell: (element: ChargingEntryMaster) => `${element.remarks}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
    ];
  }

  initializeData() {
    forkJoin({
      driverList: firstValueFrom(this.employeeMasterService.getAllEmployeeMaster(undefined, "driver")),
      vehicleList: firstValueFrom(this.backendService.getAllVehicleMasterOfLoggedInUser()),
      fuelStationList: this.vendorMasterService.getServiceCenterVendorMaster('fuel'),
      petroCards: firstValueFrom(this.petroCardService.getAllPetroCard()),
      // vehicleTypeMasterData: firstValueFrom(this.vtmService.getAllVehicleTypeMaster())
    }).subscribe((res) => {
      console.log("res123", res)

      this.driverList = res.driverList
      // this.allDrivers = res.driverList
      this.vehicleList = res.vehicleList
      this.fuelStationList = res.fuelStationList
      this.vendorData = res.fuelStationList
      // this.vendorData = res.fuelStationList
      this.petroCards = res.petroCards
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

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }
  getDataSource() {
    this.fuelEntrySerive.getAllChargingEntry("both").subscribe((data: any) => {
      // this.fuelEntrySerive.getAllChargingEntry().subscribe((data: any) => {

      const originalArray: any = data as ChargingEntryMaster[];
      const transformedArray = originalArray.flatMap((originalData: any) => {
        return originalData?.itemList?.map((item: any) => {

          const vehicle = this.vehicleList.find((x) => x.id === (originalData.formType === 'vehicle' ? originalData?.vehicleValue : item?.vehicleNo))
          const vendor = this.vendorData.find((x) => x.id === (originalData.formType === 'vehicle' ? item?.chargingStation : originalData?.chargingStationValue))
          // console.log("vendor", vendor);

          // const fuelTypeValue = this.fuelType.find((x: any) => x.id === originalData.fuelType)
          const driver = this.driverList.find((x: any) => x.id === (originalData.formType === 'vehicle' ? originalData?.driverValue : item?.driverName))



          return {
            ...item,
            referenceDate: originalData.referenceDate,
            referenceNumber: originalData.referenceNumber,
            isSample: originalData.isSample ?? null,
            vehicleValue:
              originalData.formType === 'vehicle'
                ? originalData.vehicleValue
                : item.vehicleNo,
            formType: originalData.formType,
            driverValue:
              originalData.formType === 'vehicle'
                ? originalData.driverValue
                : item.driverName,
            chargingStation:
              originalData.formType === 'vehicle'
                ? item.chargingStation
                : originalData.chargingStationValue,
            odometerReading: item.odometerReading,
            chargingStartDate: item.chargingStartDate,
            chargingStartTime: item.chargingStartTime,
            chargingEndDate: item.chargingEndDate,
            chargingEndTime: item.chargingEndTime,
            chargingDuration: item.chargingDuration,
            totalEnergy: item.totalEnergy,
            price: item.price,
            energyCost: item.energyCost,
            paymentMode: item.paymentMode,
            receiptNumber: item.receiptNumber,
            remarks: item.remarks,
            status: originalData.status,
            id: originalData.id,
            vehicleNo: vehicle?.numberPlate,
            driverName: driver?.name,
            vendorName: vendor?.vendorName

          };
        });
      });
      // this.originalData = transformedArray.sort((a: any, b: any) => b.chargingStartDate.seconds - a.chargingStartDate.seconds);
      // this.dataSource.data = transformedArray.sort((a: any, b: any) => b.chargingStartDate.seconds - a.chargingStartDate.seconds);
      //===
      this.originalData = transformedArray.sort(
        (a: any, b: any) =>
          new Date(
            `${this.formatDateForSort(b.chargingStartDate)} ${b.chargingStartTime || '00:00'}`
          ).getTime() -
          new Date(
            `${this.formatDateForSort(a.chargingStartDate)} ${a.chargingStartTime || '00:00'}`
          ).getTime()
      );

      this.dataSource.data = transformedArray.sort(
        (a: any, b: any) =>
          new Date(
            `${this.formatDateForSort(b.chargingStartDate)} ${b.chargingStartTime || '00:00'}`
          ).getTime() -
          new Date(
            `${this.formatDateForSort(a.chargingStartDate)} ${a.chargingStartTime || '00:00'}`
          ).getTime()
      );
      //=== 
      console.log(
        'this.dataSource.data',
        this.dataSource.data,
        transformedArray
      );

      this.applyFilters();
    });
  }

  //===
  formatDateForSort(ts: any): string {
    const d = ts instanceof Timestamp ? ts.toDate() : new Date(ts);
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }
  //===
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

  // getPetroCards() {
  //   this.petroCardService.getAllPetroCard().subscribe((data: any) => {
  //     this.petroCards = data;
  //   });
  // }

  // getVehicleList() {
  //   this.vehicleRegisterService.getAllVehicleMaster().subscribe((data: any) => {
  //     this.vehicleList = data;
  //   });
  // }

  // getFuelStation() {
  //   this.vendorMasterService
  //     .getServiceCenterVendorMaster('fuel')
  //     .then(async (data: any) => {
  //       this.fuelStationList = await data;
  //       this.vendorData = data;
  //       this.cdRef.detectChanges();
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
      canDelete: this.getAccessRole.canDelete
    };
    const dialogRef = this.dialog.open(
      ChargingEntryFormComponent,
      dialogConfig
    );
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
    const dialogRef = this.dialog.open(
      ChargingEntryFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`FuelEntryFormComponent Dialog result: ${result}`);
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
      title: 'entry',
      canDelete: this.getAccessRole.canDelete,
    };

    const dialogRef = this.dialog.open(
      ChargingEntryFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`ChargingEntryFormComponent Dialog result: ${result}`);
    });
  }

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
        message: `Do you want to delete this record?`,
        confirmButtonText: 'Yes',
        cancelButtonText: 'No',
      },
    });
    console.log('element', element);
    consfirmDialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.fuelEntrySerive
          .getChargingEntry(id)
          .then((success1: any) => {
            console.log('success1', success1);
            const filteredData = success1.itemList.filter(
              (item: any) => item.uuid !== element.uuid
            );
            success1.itemList = filteredData;
            this.fuelEntrySerive
              .updateChargingEntry(id, success1)
              .then((success2: any) => {
                console.log('success2', success2);
              })
              .catch(err => {
                console.log('error', err);
              });
          })
          .catch(err => {
            console.log('err', err);
          });
      }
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
        // message: `Do you want to delete all records associated with the reference number ${element?.referenceNumber} or only this selected record? Click Yes to delete all records or click No to delete only this selected record.`,
        // message: `This action will permanently delete all records associated with the reference number ${element?.referenceNumber}. Are you sure you want to proceed?`,
        confirmButtonText: 'Yes',
        cancelButtonText: 'No',
      },
    });
    consfirmDialogRef.afterClosed().subscribe(result => {
      console.log('result', result);
      if (result) {
        this.fuelEntrySerive.getChargingEntry(id).then(async (data) => {

          this.fuelEntrySerive.deleteChargingEntryWithFlag(id, data);
        }).catch((err) => {
          console.log("Error", err)
        })
        // this.fuelEntrySerive.deleteChargingEntry(id, element?.referenceNumber);
      }
      // else {
      //   this.fuelEntrySerive
      //     .getChargingEntry(id)
      //     .then((success1: any) => {
      //       console.log('success1', success1);
      //       const filteredData = success1.itemList.filter(
      //         (item: any) => item.uuid !== element.uuid
      //       );
      //       success1.itemList = filteredData;
      //       this.fuelEntrySerive
      //         .updateChargingEntry(id, success1)
      //         .then((success2: any) => {
      //           console.log('success2', success2);
      //         })
      //         .catch(err => {
      //           console.log('error', err);
      //         });
      //     })
      //     .catch(err => {
      //       console.log('err', err);
      //     });
      //   // this.deleteSingleRecord(id, element);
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
    XLSX.writeFile(wb, 'ChargingEntry.xlsx');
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
        { text: 'Charging Entry', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };
    pdfMake.createPdf(docDefinition).download('Charging Entry' + '.pdf');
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
}
