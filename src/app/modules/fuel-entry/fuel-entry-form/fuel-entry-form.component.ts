import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  Inject,
  ViewChild,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { MY_FORMATS } from '../../employee-master/employee-master.component';
import {
  MomentDateAdapter,
  MAT_MOMENT_DATE_ADAPTER_OPTIONS,
} from '@angular/material-moment-adapter';
import {
  MAT_DATE_LOCALE,
  MAT_DATE_FORMATS,
  DateAdapter,
} from '@angular/material/core';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { VendorMasterService } from '../../vendor-master/vendor-master.service';
import * as moment from 'moment';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { MatInput } from '@angular/material/input';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import {
  FuelEntryMaster,
  FuelStationEntry,
  VehicleEntry,
} from 'src/app/shared/interfaces/fuel-entry';
import { Observable, firstValueFrom, forkJoin, map } from 'rxjs';
import { EmployeeMasterService } from '../../employee-master/employee-master.service';
import { FuelEntryService } from '../fuel-entry.service';
import { PetroCardService } from '../../petro-card/petro-card.service';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { NewFileManagerComponent } from 'src/app/shared/components/file-manager/file-manager.component';
import { AddEditEntryComponent } from '../add-edit-entry/add-edit-entry.component';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { BackendService } from 'src/app/shared/services/backend.service';

@Component({
  selector: 'app-fuel-entry-form',
  templateUrl: './fuel-entry-form.component.html',
  styleUrls: ['./fuel-entry-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class FuelEntryFormComponent {
  @ViewChild('fuelStation') fuelStation: any;
  @ViewChild('vehicleNo') vehicleNo: any;
  @ViewChild('driverName') driverName: any;
  @ViewChild('fuelType') fuelType: any;
  @ViewChild('fuelDate') fuelDate: ElementRef;
  @ViewChild('fuelTime') fuelTime: ElementRef;
  @ViewChild('odometerReading') odometerReading: ElementRef;
  @ViewChild('fuelQty') fuelQty: ElementRef;
  @ViewChild('fuelRate') fuelRate: ElementRef;
  @ViewChild('paymentMode') paymentMode: any;
  @ViewChild('remarks') remarks: ElementRef;
  @ViewChild('receiptNumber') receiptNumber: ElementRef;
  @ViewChild(MatInput, { static: false }) firstInput: MatInput;
  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('autoInput2') autoInput2: ElementRef;

  action = 'create';
  showLoader = false;
  fuelEntryForm: FormGroup;
  fuelItemList: any[] = [];
  vehicleItemList: any[] = [];
  petroCards: any[] = [];
  driverList: any[] = [];
  allDrivers: any[] = [];
  vendorData: any[] = [];
  vehicleList: any[] = [];
  vehicleTypeMasterData: any[] = [];
  tempVehicleList: any[] = [];
  fuelStationList: any[] = [];
  selectedVehicle: any;
  @ViewChild('filterValue1') filterValue1: any;
  columnConfigs: ColumnConfig[] = [];

  currentactivityObjData: any
  columnConfigs2: ColumnConfig[] = [];

  displayedColumns: string[] = [
    'vehicleNo',
    'driverName',
    'fuelType',
    'fuelDate',
    'fuelTime',
    'odometerReading',
    'fuelQty',
    'fuelRate',
    'fuelAmount',
    'paymentMode',
    'receiptNumber',
    'remarks',
    'actions',
  ];
  displayedColumns2: string[] = [
    'fuelStation',
    'fuelDate',
    'fuelTime',
    'odometerReading',
    'fuelQty',
    'fuelRate',
    'fuelAmount',
    'paymentMode',
    'receiptNumber',
    'remarks',
    'actions',
  ];
  fuelTypes$: Observable<any[]>;
  statusList: any[] = [
    { key: 'Cash', value: 'cash' },
    { key: 'Card', value: 'card' },
    { key: 'Credit', value: 'credit' },
    { key: 'UPI', value: 'upi' },
    { key: 'Net Banking', value: 'netBanking' },
  ];
  paymentModeList: any[];
  hasChange: boolean;
  entryType: string = 'fuelEntry';
  fuelEntryInfo: any;
  isTripLink: boolean = false;
  fuelData: DocumentData[];
  fuelList: [] = []
  constructor(
    public fuelEntryService: FuelEntryService,
    public toasterService: ToasterService,
    public petroCardService: PetroCardService,
    public dialogRef: MatDialogRef<FuelEntryFormComponent>,
    public vendorMasterService: VendorMasterService,
    public vtmService: VehicleTypeMasterService,
    public vehicleRegisterService: VehicleRegisterService,
    public employeeMasterService: EmployeeMasterService,
    public dialog: MatDialog,
    public cdRef: ChangeDetectorRef,
    private backendService: BackendService,
    private validationService: ValidationService,
    private fb: FormBuilder,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {

    console.log("this.data", this.data);

    // this.getDriverList();
    // this.getPetroCards();
    // this.getFuelStation();
    // this.getVehicles();

    this.fuelEntryForm = this.fb.group({
      referenceNumber: [null, Validators.compose([])],
      // referenceDate: [new Date(), Validators.compose([])],
      referenceDate: [new Date(), Validators.compose([Validators.required])],
      formType: ['fuelStation', Validators.compose([Validators.required])],
      fuelValue: [null, Validators.compose([])],
      vehicleValue: [null, Validators.compose([])],
      driverValue: [null, Validators.compose([])],
      fuelType: [null, Validators.compose([])],
      itemList: [[], Validators.compose([])],
      receipts: [[], Validators.compose([])],
      // fuelTypeValue: [[], Validators.compose([])],
      fuelTypeValue: [null, Validators.compose([])],
      vehicleNo: [null, Validators.compose([])],
      status: ['Active', Validators.compose([Validators.required])],
    });
    if (data.addType === 'tripSchedule') {
      this.fuelEntryInfo = data;
      // this.entryType = data.addType;
      this.entryType = data.entryType;
      this.selectedVehicle = this.fuelEntryInfo.vehicleInfo;
    }

    this.fuelEntryService.fuelEntry$.subscribe(data => {
      this.fuelData = data;
    })
  }

  ngOnInit() {
    this.initializeData()

    console.log("this.fuelEntryForm.value.formType", this.fuelEntryForm?.value?.formType);

    //  this.getVehicles();
    if (this.fuelEntryInfo != undefined) {
      this.selectedVehicle = this.fuelEntryInfo.vehicleInfo;
      this.fuelEntryForm.patchValue({
        driverValue: this.fuelEntryInfo.driverInfo != undefined ? this.fuelEntryInfo.driverInfo.name : null,
        vehicleValue: this.fuelEntryInfo.vehicleInfo != undefined ? this.fuelEntryInfo.vehicleInfo.id : null,
        formType: this.fuelEntryInfo.formType
      });

      this.selectVehicle(this.fuelEntryInfo.vehicleInfo);
    }
    this.fuelTypes$ = this.vtmService.fuelTypes$.pipe(
      map((fuelTypes: any) =>
        fuelTypes.filter((fuelType: any) => fuelType.value !== 'Electric')
      )
    );

    if (this.fuelEntryForm) {
      const issuingCompany = this.fuelEntryForm.get('fuelValue');
      const driverControl = this.fuelEntryForm.get('driverValue');
      if (issuingCompany) {
        issuingCompany.valueChanges.subscribe(issue => {
          this.vendorMasterService
            .getServiceCenterVendorMaster('fuel', 'Active')
            .then(data => {
              data = data.sort((a: any, b: any) => a.vendorName.localeCompare(b.vendorName))
              this.vendorData = this.filterOptions(data, issue, 'vendor');
            });
        });
      }

      if (driverControl) {
        driverControl.valueChanges.subscribe(x => {
          this.driverList = this.filterOptions(this.allDrivers, x, 'driver');
        });
      }
    }


    this.columnConfigs = [
      {
        columnDef: 'vehicleNo',
        header: 'Vehicle Number',
        cell: (element: FuelStationEntry) => {
          console.log('element.fuelDate', element);
          return `${element?.vehicleNo}`;
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'driverName',
        header: 'Driver Name',
        cell: (element: FuelStationEntry) => `${element?.driverName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'fuelType',
        header: 'Fuel Type',
        cell: (element: FuelStationEntry) => `${element?.fuelType}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'fuelDate',
        header: 'Fuel Date',
        cell: (element: FuelStationEntry) => {
          const date: any = element.fuelDate;
          if (date && date instanceof Timestamp) {
            return this.formatDate(date.toDate());
          } else return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'fuelTime',
        header: 'Fuel Time',
        cell: (element: FuelStationEntry) => `${element?.fuelTime}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'odometerReading',
        header: 'Odometer Reading (Kms)',
        cell: (element: FuelStationEntry) => `${element?.odometerReading}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'fuelQty',
        header: 'Fuel Quantity',
        cell: (element: FuelStationEntry) => `${element?.fuelQty}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'fuelRate',
        header: 'Fuel Rate',
        cell: (element: FuelStationEntry) => `${element?.fuelRate}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'fuelAmount',
        header: 'Fuel Amount',
        cell: (element: FuelStationEntry) => `${element?.fuelAmount}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'paymentMode',
        header: 'Payment Mode',
        cell: (element: FuelStationEntry) => `${element?.paymentMode}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'receiptNumber',
        header: 'Receipt Number',
        cell: (element: FuelStationEntry) => `${element?.receiptNumber}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'remarks',
        header: 'Remarks',
        cell: (element: FuelStationEntry) => `${element?.remarks}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
    ];

    this.columnConfigs2 = [
      {
        columnDef: 'fuelStation',
        header: 'Fuel Station',
        cell: (element: VehicleEntry) => {
          console.log('elementttttttt', element);
          return `${element?.fuelStation}`;
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'fuelDate',
        header: 'Fuel Date',
        cell: (element: any) => {
          const date: any = element.fuelDate;
          if (date && date instanceof Timestamp) {
            return this.formatDate(date.toDate());
          } else return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'fuelTime',
        header: 'Fuel Time',
        cell: (element: VehicleEntry) => `${element?.fuelTime}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'odometerReading',
        header: 'Odometer Reading (Kms)',
        cell: (element: VehicleEntry) => `${element?.odometerReading}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'fuelQty',
        header: 'Fuel Quantity',
        cell: (element: VehicleEntry) => `${element?.fuelQty}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'fuelRate',
        header: 'Fuel Rate',
        cell: (element: VehicleEntry) => `${element?.fuelRate}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'fuelAmount',
        header: 'Fuel Amount',
        cell: (element: VehicleEntry) => `${element?.fuelAmount}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'paymentMode',
        header: 'Payment Mode',
        cell: (element: VehicleEntry) => `${element?.paymentMode}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'receiptNumber',
        header: 'Recipet Number',
        cell: (element: VehicleEntry) => `${element?.receiptNumber}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'remarks',
        header: 'Remarks',
        cell: (element: VehicleEntry) => `${element?.remarks}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
    ];

    const vehicleControl = this.fuelEntryForm.get('vehicleNo');

    if (vehicleControl) {
      vehicleControl.valueChanges.subscribe(value => {

        // ignore empty or object values
        if (!value || typeof value !== 'string') return;

        // find full vehicle object from list
        const vehicle = this.vehicleList?.find(
          v => v.numberPlate === value
        );

        if (!vehicle) return;

        // trigger selection logic manually
        this.selectVehicle(vehicle);
      });
    }
  }

  initializeData() {
    forkJoin({
      driverList: firstValueFrom(this.employeeMasterService.getAllEmployeeMaster("Active", "driver")),
      vehicleList: firstValueFrom(this.backendService.getAllVehicleMasterOfLoggedInUser("Active")),
      fuelStationList: this.vendorMasterService.getServiceCenterVendorMaster('fuel', 'Active'),
      petroCards: firstValueFrom(this.petroCardService.getAllPetroCard("Active")),
      vehicleTypeMasterData: firstValueFrom(this.vtmService.getAllVehicleTypeMaster())
    }).subscribe((res) => {
      console.log("res123", res)

      this.driverList = res.driverList
      this.allDrivers = res.driverList
      this.fuelStationList = res.fuelStationList as any
      this.vendorData = res.fuelStationList as any
      this.petroCards = res.petroCards
      this.vehicleTypeMasterData = res.vehicleTypeMasterData

      this.vehicleList = res.vehicleList.filter((vehicle: any) => {
        let filterData = res.vehicleTypeMasterData.some((vtm: any) => {
          return (
            vtm.id === vehicle.vehicleTypeMaster &&
            this.getNameById(vtm.fuelTypeId) !== 'Electric'
          );
        })
        console.log("filterData", filterData)
        return filterData
      })
      // ✅ IMPORTANT: re-trigger vehicle selection AFTER master data is ready
      if (
        this.selectedVehicle &&
        this.fuelEntryForm.value.formType === 'vehicle'
      ) {
        this.selectVehicle(this.selectedVehicle);
      }

      if (this.data.action === 'edit') {
        setTimeout(() => {
          this.currentactivityObjData = this.fuelEntryForm.value
        }, 500);
        this.action = 'edit';
        console.log('vehicleList', this.vehicleList);
        this.fuelEntryService
          .getFuelEntry(this.data.id)
          .then(async (scm: DocumentData | null) => {
            await this.handleFuelEntry(scm);
            //===
            const formType = this.fuelEntryForm.get('formType')?.value;

            if (formType === 'fuelStation') {
              this.fuelEntryForm.get('fuelValue')?.disable({ emitEvent: false });
            }
            //===
            if (this.data?.selectedVehicle) {
              console.log("this.data?.selectedVehicle", this.data?.selectedVehicle)
              this.selectedVehicle = this.data?.selectedVehicle;
            }
          });
      } else if (this.data.action === 'view') {
        this.action = 'view';
        this.fuelEntryService
          .getFuelEntry(this.data.id)
          .then(async (scm: DocumentData | null) => {
            await this.handleFuelEntry(scm);
            this.fuelEntryForm.disable();
            if (this.data?.selectedVehicle) {
              console.log("this.data?.selectedVehicle", this.data?.selectedVehicle)
              this.selectedVehicle = this.data?.selectedVehicle;
            }
          });
      } else {
        this.action = 'create';
        this.hasChange = false;
      }
    })
  }
  //===
  hasAtLeastOneEntry(): boolean {
    const formType = this.fuelEntryForm?.get('formType')?.value;

    if (formType === 'fuelStation') {
      return Array.isArray(this.fuelItemList) && this.fuelItemList.length > 0;
    }

    if (formType === 'vehicle') {
      return Array.isArray(this.vehicleItemList) && this.vehicleItemList.length > 0;
    }

    return false;
  }

  //===

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    if (this.data.action === 'create') {
      setTimeout(() => {
        this.firstInput.focus({ preventScroll: true });
      }, 200);
    }
    this.fuelEntryForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
  }

  handleFuelEntry = async (scm: DocumentData | null) => {
    if (!scm) {
      this.toasterService.error('Fuel entry not found');
      return;
    }
    console.log("formdata123", scm)
    this.formatDates(scm);
    this.fuelEntryForm.patchValue(scm as any);
    console.log("form123", this.fuelEntryForm.value);



    const isVehicleForm = this.fuelEntryForm.value.formType === 'vehicle';
    await Promise.all(
      this.fuelEntryForm.value.itemList.map(async (e: any) => {
        await this.formatDates(e);
      })
    );

    if (isVehicleForm) {
      // if  fuel entry liked with tripSchedule then disabled the vehicle
      this.fuelEntryService.getFuelEntryLinkedTrip(this.data.id).then(res => {
        if (res) {
          this.isTripLink = true;
        }
        else {
          this.isTripLink = false;
        }
      })
      const fuelTypeInfo = this.data.fuelType.find((fuelData: any) => fuelData.id === scm['fuelType']);

      this.fuelEntryForm.patchValue({
        fuelTypeValue: fuelTypeInfo != undefined ? fuelTypeInfo?.value : null
      });


      this.vehicleItemList = this.fuelEntryForm.value.itemList;
      console.log("vehicleList852", this.vehicleList);

      this.backendService.getAllVehicleMasterOfLoggedInUser('Active')
        .subscribe((data2: any) => {
          this.selectedVehicle =
            data2.find(
              (x: any) => x.id === this.fuelEntryForm.value.vehicleValue
            ) || undefined;
          if (this.selectedVehicle) {
            this.fuelEntryForm.patchValue({
              vehicleNo: this.selectedVehicle.numberPlate
            });
          }

        });
      // });


      this.vehicleItemList.map((item: any) => {
        if (item.fuelStation != null) {
          const val = this.fuelStationList.find(
            (x: any) => x.id == item.fuelStation
          );
          item.fuelStation = val.vendorName ?? null;
        }
      });

      // await this.employeeMasterService.getAllEmployeeMaster().subscribe(data => {
      //   const driver = data.find(
      //     (element: any) =>
      //       element.status === 'Active' && element.type === 'driver' && element.id === this.fuelEntryForm.value.driverValue
      //   );

      //   this.fuelEntryForm.patchValue({ driverValue: driver?.['name'] ?? null });
      // })

      const driverVal = this.allDrivers.find(
        (x: any) => x.id === this.fuelEntryForm.value.driverValue
      );
      console.log("driverValue", driverVal, this.driverList, this.fuelEntryForm.value.driverValue)
      this.fuelEntryForm.patchValue({ driverValue: driverVal?.name ?? null });
      // const driverVal = this.driverList.find(
      //   (x: any) => x.id === this.fuelEntryForm.value.driverValue
      // );
      // console.log("driverVal", driverVal, this.driverList, this.fuelEntryForm.value.driverValue);


      const pCards = this.petroCards.filter((e: any) =>
        e.assignVehicle.some(
          (petroCardId: any) => petroCardId === this.selectedVehicle?.id
        )
      );

      if (pCards.length > 0) {
        const cardNames = [
          ...new Set(
            pCards.map(item => {
              return {
                value: item.id,
                key: `${item.cardName} - ${item.cardNumber}`,
              };
            })
          ),
        ];
        const cardName = pCards
          .filter(
            (item: any) =>
              !this.paymentModeList.some(
                (option: any) => option.value === item.id
              )
          )
          .map(item => ({
            value: item.id,
            key: `${item.cardName} - ${item.cardNumber}`,
          }));
        if (cardNames.length > 0) {
          this.paymentModeList = [...this.paymentModeList, ...cardName];
        }
      }
    } else {
      this.fuelItemList = this.fuelEntryForm.value.itemList;
      // this.fuelItemList.map((item: any) => {
      //   if (item.vehicleNo != null) {
      //     const val = this.vehicleList.find((x: any) => x.id == item.vehicleNo);
      //     item.vehicleNo = val.numberPlate ?? null;
      //   }
      //   if (item.driverName != null) {
      //     const val = this.driverList.find((x: any) => x.id == item.driverName);
      //     item.driverName = val.name ?? null;
      //   }
      // });
      const fuelVal = this.fuelStationList.find(
        (x: any) => x.id == this.fuelEntryForm.value.fuelValue
      );
      this.fuelEntryForm.patchValue({ fuelValue: fuelVal.vendorName ?? null });
      this.fuelList = this.data?.listingData?.filter((x: any) => x.vendorName === fuelVal?.vendorName)
      console.log("fuelList", this.fuelList, fuelVal?.vendorName);
    }
    this.hasChange = false;
  };

  formatDates(element: any) {
    console.log('element date hello', element);
    if (element!['referenceDate']) {
      element!['referenceDate'] = element!['referenceDate'].toDate();
    }
    if (element!['fuelDate']) {
      element!['fuelDate'] = element!['fuelDate'].toDate();
    }
  }

  // getPetroCards() {
  //   this.paymentModeList = this.statusList;
  //   this.petroCardService.getAllPetroCard().subscribe((data: any) => {
  //     this.petroCards = data;
  //   });
  // }

  // getDriverList() {
  //   this.employeeMasterService.getAllEmployeeMaster().subscribe(data => {
  //     this.driverList = data.filter(
  //       (element: any) =>
  //         element.status === 'Active' && element.type === 'driver'
  //     );

  //     this.allDrivers = this.driverList
  //     console.log('emp master active driver data', this.driverList);
  //   });
  // }
  // getFuelStation() {
  //   this.vendorMasterService
  //     .getServiceCenterVendorMaster('fuel', 'Active')
  //     .then((data: any) => {
  //       this.fuelStationList = data.sort((a: any, b: any) => a?.vendorName?.localeCompare(b?.vendorName));
  //       this.vendorData = data.sort((a: any, b: any) => a?.vendorName?.localeCompare(b?.vendorName));
  //     })
  //     .catch((error: any) => {
  //       console.log('error', error);
  //     });
  // }

  // getVehicles() {
  //   this.vtmService.getAllVehicleTypeMaster().subscribe((data1: any) => {
  //     console.log("data1 ", data1);
  //     this.backendService.getAllVehicleMasterOfLoggedInUser('Active')
  //       .subscribe((data2: any) => {
  //         console.log("data2 ", data2);
  //         this.vehicleTypeMasterData = data1;
  //         if (!data2) {
  //           this.vehicleList = [];
  //           this.tempVehicleList = [];
  //           return;
  //         }

  //         this.vehicleList = data2.filter((vehicle: any) => {
  //           return data1.some((vtm: any) => {
  //             return (
  //               // vtm.id === vehicle.vehicleTypeMaster &&
  //               // // vtm.fuelType !== 'Electric'
  //               // vtm.fuelTypeId !== this.getElectricId(this.data.fuelType)
  //               vtm.id === vehicle.vehicleTypeMaster &&
  //               this.getNameById(vtm.fuelTypeId) !== 'Electric'

  //             );
  //           });
  //         });
  //         console.log("this.vehicleList not electric", this.vehicleList);
  //         if (this.selectedVehicle && this.fuelEntryInfo) {
  //           this.selectVehicle(this.selectedVehicle);
  //         }
  //       });
  //   });
  // }

  getNameById(data: any) {
    let vehData = this?.data?.fuelType?.find((value: any) => value?.id === data)
    console.log("getNameById", data, vehData?.value)
    return vehData?.value;
  }

  getElectricId(data: any) {
    let electricId = data?.find((name: any) => name?.value === 'electric')
    // console.log("vehData",vehData?.value);
    console.log("electricId", electricId);
    return electricId?.id;
  }

  addNewEntry() {
    this.openAddEditDialog('200ms', '100ms');
    // if (this.fuelEntryForm.value.formType === 'vehicle') {
    //   const newEntry = {
    //     fuelStation: '',
    //     fuelDate: '',
    //     fuelTime: '',
    //     odometerReading: '',
    //     fuelQty: '',
    //     fuelRate: '',
    //     fuelAmount: '',
    //     paymentMode: '',
    //     remarks: '',
    //   };
    //   this.vehicleItemList = [...this.vehicleItemList, newEntry];
    // } else {
    //   const newEntry = {
    //     vehicleNo: '',
    //     driverName: '',
    //     fuelType: '',
    //     fuelDate: '',
    //     fuelTime: '',
    //     odometerReading: '',
    //     fuelQty: '',
    //     fuelRate: '',
    //     fuelAmount: '',
    //     paymentMode: '',
    //     remarks: '',
    //   };
    //   this.fuelItemList = [...this.fuelItemList, newEntry];
    // }
  }

  openAddEditDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '75vw';
    dialogConfig.maxWidth = '75vw';
    dialogConfig.maxHeight = '70vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      title: 'entry',
      value: this.fuelEntryForm.value.formType,
      form: this.fuelEntryForm.value,
      itemList: this.fuelItemList,
      fuelData: this.data?.fuelType,
      fuelList: this.fuelList,
      fuelTypeValue: this.fuelEntryForm.value.fuelTypeValue,
      driver: this.data?.driverInfo ?? null,
      vehicle: this.data?.vehicleInfo ?? null,
    };
    const dialogRef = this.dialog.open(AddEditEntryComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`AddEditEntryComponent Dialog result:`, result);
      if (!result) return;
      if (this.fuelEntryForm.value.formType === 'vehicle') {
        this.vehicleItemList = [...this.vehicleItemList, result];
        console.log("this.vehicleItemList", this.vehicleItemList)
      } else {
        this.fuelEntryForm.patchValue({ fuelType: result?.fuelTypeId });
        this.fuelItemList = [...this.fuelItemList, result];
        console.log("this.fuelItemList", this.fuelItemList)
      }
    });
  }

  editItem(item: any, i: any) {
    if (item.fuelDate) {
      // const fuelDate = moment(item.fuelDate, 'DD/MM/YYYY').format('YYYY-MM-DD');
      // item.fuelDate = fuelDate;
    }
    // item.isEdited = true;
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '40vw';
    dialogConfig.maxWidth = '50vw';
    dialogConfig.maxHeight = '80vh';
    dialogConfig.enterAnimationDuration = '200ms';
    dialogConfig.exitAnimationDuration = '100ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      title: 'entry',
      value: this.fuelEntryForm.value.formType,
      data: item,
      form: this.fuelEntryForm.value,
      fuelData: this.data?.fuelType
    };
    const dialogRef = this.dialog.open(AddEditEntryComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      if (!result) return;
      if (this.fuelEntryForm.value.formType === 'vehicle') {
        this.vehicleItemList = [
          ...this.vehicleItemList.slice(0, i),
          {
            ...this.vehicleItemList[i],
            ...result,
          },
          ...this.vehicleItemList.slice(i + 1),
        ];
      } else {
        this.fuelItemList = [
          ...this.fuelItemList.slice(0, i),
          {
            ...this.fuelItemList[i],
            ...result,
          },
          ...this.fuelItemList.slice(i + 1),
        ];
      }
    });
  }
  // editItem(item: any, i: any) {
  //   if (item.fuelDate) {
  //     // const fuelDate = moment(item.fuelDate, 'DD/MM/YYYY').format('YYYY-MM-DD');
  //     // item.fuelDate = fuelDate;
  //   }
  //   item.isEdited = true;
  // }

  formatDate(date: Date) {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();
    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;
    return [day, month, year].join('/');
  }

  deleteItem(item: any, i: any) {
    item.isEdited = false;
    if (this.fuelEntryForm.value.formType === 'vehicle') {
      this.vehicleItemList = [
        ...this.vehicleItemList.slice(0, i),
        ...this.vehicleItemList.slice(i + 1),
      ];
    } else {
      this.fuelItemList = [
        ...this.fuelItemList.slice(0, i),
        ...this.fuelItemList.slice(i + 1),
      ];
    }
  }

  saveItem(item: any, i: any) {
    item.isEdited = false;
    if (this.fuelEntryForm.value.formType === 'vehicle') {
      this.vehicleItemList = [
        ...this.vehicleItemList.slice(0, i),
        {
          ...this.vehicleItemList[i],
          fuelStation: this.fuelStation.value,
          fuelDate: moment(this.fuelDate.nativeElement.value, 'DD/MM/YYYY'),
          fuelTime: this.fuelTime.nativeElement.value,
          odometerReading: this.odometerReading.nativeElement.value,
          fuelQty: this.fuelQty.nativeElement.value,
          fuelRate: this.fuelRate.nativeElement.value,
          fuelAmount:
            this.fuelQty.nativeElement.value *
            this.fuelRate.nativeElement.value,
          paymentMode: this.paymentMode.value ?? null,
          receiptNumber: this.receiptNumber.nativeElement.value,
          remarks: this.remarks.nativeElement.value,
        },
        ...this.vehicleItemList.slice(i + 1),
      ];
    } else {
      this.fuelItemList = [
        ...this.fuelItemList.slice(0, i),
        {
          ...this.fuelItemList[i],
          vehicleNo: this.vehicleNo.value,
          driverName: this.driverName.value,
          fuelType: this.fuelType.value,
          fuelDate: moment(this.fuelDate.nativeElement.value, 'DD/MM/YYYY'),
          fuelTime: this.fuelTime.nativeElement.value,
          odometerReading: this.odometerReading.nativeElement.value,
          fuelQty: this.fuelQty.nativeElement.value,
          fuelRate: this.fuelRate.nativeElement.value,
          fuelAmount:
            this.fuelQty.nativeElement.value *
            this.fuelRate.nativeElement.value,
          paymentMode: this.paymentMode.value ?? null,
          receiptNumber: this.receiptNumber.nativeElement.value,
          remarks: this.remarks.nativeElement.value,
        },
        ...this.fuelItemList.slice(i + 1),
      ];
      this.paymentModeList = this.statusList;
    }
  }

  applyFilter(event: Event, flag: string) {
    if (flag === 'filterValue1') {
      const filterText = (
        this.filterValue1.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();
      this.tempVehicleList = this.vehicleList.filter((x: any) => {
        return (
          x?.numberPlate?.trim().toLowerCase().includes(filterText) ||
          x?.make?.trim().toLowerCase().includes(filterText) ||
          x?.model?.trim().toLowerCase().includes(filterText) ||
          x?.yearOfManufacture?.toString().toLowerCase().includes(filterText)
        );
      });
    }
  }

  async onInputFocus(flag: string) {
    if (flag === 'filterValue1') {
      this.tempVehicleList = this.vehicleList;
    }
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  onInputBlur(flag: string) {
    if (flag === 'filterValue1' && this?.filterValue1) {
      this.filterValue1.nativeElement.value = '';
    }
  }

  deSelectVehicle(element: any) {
    this.selectedVehicle = undefined;
    this.tempVehicleList = this.vehicleList;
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

  selectVehicle(vehicle: any) {
    console.log(
      'FuelTypeValue:',
      this.fuelEntryForm.get('fuelTypeValue')?.value
    );

    this.selectedVehicle = vehicle;
    this.paymentModeList = this.statusList;

    this.fuelEntryForm.patchValue(
      {
        vehicleValue: vehicle.id,
        referenceDate: new Date()
      },
      { emitEvent: true }
    );

    // 🚨 SAFE GUARD
    if (!this.vehicleTypeMasterData || this.vehicleTypeMasterData.length === 0) {
      return;
    }

    const vtm = this.vehicleTypeMasterData.find(
      v => v.id === vehicle.vehicleTypeMaster
    );

    if (!vtm) return;

    const fuelTypeInfo = this.data?.fuelType?.find(
      (f: any) => f.id === vtm.fuelTypeId
    );

    this.fuelEntryForm.patchValue(
      {
        fuelType: vtm.fuelTypeId,                  // ID
        fuelTypeValue: fuelTypeInfo?.value || ''   // LABEL
      },
      { emitEvent: true }
    );


    const pCards = this.petroCards.filter((e: any) =>
      e.assignVehicle.some(
        (petroCardId: any) => petroCardId === this.selectedVehicle.id
      )
    );

    if (pCards.length > 0) {
      const cardNames = [
        ...new Set(
          pCards.map(item => {
            return {
              value: item.id,
              key: `${item.cardName} - ${item.cardNumber}`,
            };
          })
        ),
      ];
      const cardName = pCards
        .filter(
          (item: any) =>
            !this.paymentModeList.some(
              (option: any) => option.value === item.id
            )
        )
        .map(item => ({
          value: item.id,
          key: `${item.cardName} - ${item.cardNumber}`,
        }));
      if (cardNames.length > 0) {
        this.paymentModeList = [...this.paymentModeList, ...cardName];
      }
    }
  }

  onFilterApplied(flag: string) {
    if (flag === 'filterValue1') {
      const filterText = (
        this.filterValue1.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();
      this.tempVehicleList = this.vehicleList.filter(
        (x: any) =>
          (x.yearOfManufacture &&
            x.yearOfManufacture
              .toString()
              .trim()
              .toLowerCase()
              .includes(filterText)) ||
          x.make.trim().toLowerCase().includes(filterText) ||
          x.model.trim().toLowerCase().includes(filterText) ||
          x.numberPlate.trim().toLowerCase().includes(filterText) ||
          x.vehicleTypeMaster.trim().toLowerCase().includes(filterText)
      );
    }
  }

  getVehicleName(value: any) {
    const matchingVehicle = this.vehicleList.find((x: any) => x.id === value);
    return matchingVehicle ? matchingVehicle.numberPlate : '-';
  }

  getDriverName(value: any) {
    const matchingVehicle = this.driverList.find((x: any) => x.id == value);
    return matchingVehicle ? matchingVehicle.name : '-';
  }

  getTotalValue(column: string): any {
    if (column === 'fuelQty') {
      if (this.fuelEntryForm.value.formType === 'vehicle') {
        return this.vehicleItemList.reduce(
          (acc: any, curr: any) => acc + Number(curr[column] ?? 0),
          0
        );
      } else {
        return this.fuelItemList.reduce(
          (acc: any, curr: any) => acc + Number(curr[column] ?? 0),
          0
        );
      }
    } else {
      let totalValue = 0;
      if (this.fuelEntryForm.value.formType === 'vehicle') {
        totalValue = this.vehicleItemList.reduce(
          (acc: any, curr: any) => acc + Number(curr[column] ?? 0),
          0
        );
      } else {
        totalValue = this.fuelItemList.reduce(
          (acc: any, curr: any) => acc + Number(curr[column] ?? 0),
          0
        );
      }
      const indianCurrencyFormatter = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      const formattedValue = indianCurrencyFormatter.format(totalValue);
      return formattedValue.replace('.00', '');
    }
  }

  getFuelTypeByVehicle(vehicle: any, i: any) {
    this.paymentModeList = this.statusList;
    const vtm = this.vehicleTypeMasterData.find(
      e => e.id === vehicle.vehicleTypeMaster
    );
    this.fuelType.value = vtm.fuelTypeId;
    this.fuelItemList[i].fuelType = vtm.fuelTypeId;
    const pCards = this.petroCards.filter((e: any) =>
      e.assignVehicle.some((petroCardId: any) => petroCardId === vehicle.id)
    );

    if (pCards.length > 0) {
      const cardNames = [
        ...new Set(
          pCards.map(item => {
            return {
              value: item.id,
              key: `${item.cardName} - ${item.cardNumber}`,
            };
          })
        ),
      ];
      const cardName = pCards
        .filter(
          (item: any) =>
            !this.paymentModeList.some(
              (option: any) => option.value === item.id
            )
        )
        .map(item => ({
          value: item.id,
          key: `${item.cardName} - ${item.cardNumber}`,
        }));
      if (cardNames.length > 0) {
        this.paymentModeList = [...this.paymentModeList, ...cardName];
      }
    }
  }

  filterOptions(options: any[], value: string, control: string): any[] {
    if (value === null) return options;
    const filterValue = value.toLowerCase();
    if (control === 'vendor') {
      return options.filter(option =>
        option['vendorName'].toLowerCase().includes(filterValue)
      );
    }
    else if (control === 'driver') {
      return options.filter(option =>
        option['name'].toLowerCase().includes(filterValue)
      );
    }

    return []
  }

  validateDate(inputValue: any): any {
    const DATE_FORMAT = 'DD/MM/YYYY';
    const isValid = moment(inputValue, DATE_FORMAT, true).isValid();
    return !isValid;
  }

  changeFormType(event: any) {
    setTimeout(() => {
      if (this?.firstInput)
        this?.firstInput?.focus({ preventScroll: true });
    }, 200);
    this.fuelEntryForm.patchValue({ formType: event.value });
    this.cdRef.detectChanges();
  }

  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
    if (control === 'autoInput2') this.autoInput2.nativeElement.select();
  }

  onOptionSelected(event: MatAutocompleteSelectedEvent): void {
    const tempValue = event.option.value;
    this.fuelEntryForm.patchValue({ fuelStation: tempValue });

    this.fuelList = this.data?.listingData?.filter((x: any) => x.vendorName === tempValue)
    console.log("e", this.fuelList);

  }

  convertMomentToDate(obj: any) {
    for (const prop in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, prop)) {
        if (moment.isMoment(obj[prop])) {
          obj[prop] = obj[prop].toDate();
        } else if (typeof obj[prop] === 'object') {
          this.convertMomentToDate(obj[prop]);
        }
      }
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

  triggerFileUpload() {
    this.openUploadFileDialog('200ms', '100ms');
  }

  openUploadFileDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '60dvw';
    dialogConfig.maxHeight = '90dvh';
    dialogConfig.minWidth = '60dvw';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      object: {
        receipts: this.fuelEntryForm.value.receipts ?? [],
      },
      data: {
        module: 'fuel',
        page: 'fuelEntry',
        documentId: this.data && this.data.id ? this.data.id : null,
        action: this.action,
      },
    };
    const dialogRef = this.dialog.open(NewFileManagerComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log('Result', result);
      this.fuelEntryForm.patchValue({
        receipts: result.receipts ? result.receipts : [],
      });
    });
  }

  submitForm() {
    //===
    if (!this.hasAtLeastOneEntry()) {
      this.toasterService.error('Please add at least one fuel entry');
      return;
    }
    //===
    let newactivityObjData = this.fuelEntryForm.value
    if (this.fuelEntryForm.value.formType === 'vehicle') {
      this.fuelEntryForm.removeControl('vehicleNo');
    }
    // this.fuelEntryForm.removeControl('fuelTypeValue');
    if (this.action === 'create') {
      this.create();
    } else if (this.action === 'edit') {
      this.update(newactivityObjData);
    }
  }

  update(newactivityObjData: any) {
    console.log('fuel entry form', this.fuelEntryForm.value);
    if (this.fuelEntryForm.valid) {
      if (this.fuelEntryForm.value.formType === 'vehicle')
        this.fuelEntryForm.value.itemList = [...this.vehicleItemList];
      else this.fuelEntryForm.value.itemList = [...this.fuelItemList];
      console.log('fuel entry form', this.fuelEntryForm.value);

      this.fuelEntryForm.value.itemList.map((item: any) => {
        for (const key in item) {
          if (item[key] === undefined) {
            item[key] = null;
          }
        }
        console.log('item', item);
        if (item && item.fuelDate && !(item.fuelDate instanceof Date)) {
          item.fuelDate = moment(item.fuelDate, 'DD/MM/YYYY').toDate();
          console.log('item date', item);
          this.convertMomentToDate(item);
        }
      });
      this.convertMomentToDate(this.fuelEntryForm.value);
      this.convertMomentToDate(newactivityObjData);
      console.log('this.fuelEntryForm.value', this.fuelEntryForm.value);

      if (this.fuelEntryForm.value.formType === 'vehicle') {
        this.fuelEntryForm.value.itemList.map((item: any) => {
          if (item.fuelStation != null) {
            const val = this.fuelStationList.find(
              (x: any) => x.vendorName == item.fuelStation
            );
            item.fuelStation = val?.id ?? null;
          }
        });
        const driverVal = this.driverList.find(
          (x: any) => x.name == this.fuelEntryForm.value.driverValue
        );
        this.fuelEntryForm.value.driverValue = driverVal.id ?? null;
      }
      if (this.fuelEntryForm.value.formType === 'fuelStation') {
        this.fuelEntryForm.value.itemList.map((item: any) => {
          // if (item.vehicleNo != null) {
          //   const val = this.vehicleList.find(
          //     (x: any) => x.numberPlate == item.vehicleNo
          //   );
          //   item.vehicleNo = val.id ?? null;
          // }
          // if (item.driverName != null) {
          //   const val = this.driverList.find(
          //     (x: any) => x.name == item.driverName
          //   );
          //   item.driverName = val.id ?? null;
          // }
        });
        const driverVal = this.fuelStationList.find(
          (x: any) => x.vendorName == this.fuelEntryForm.value.fuelValue
        );
        this.fuelEntryForm.value.fuelValue = driverVal?.id ?? null;
      }

      this.fuelEntryService
        .updateFuelEntry(
          this.data.id,
          <FuelEntryMaster>this.fuelEntryForm.value, newactivityObjData, this.currentactivityObjData
        )
        .then((result: any) => {
          this.showLoader = false;
          if (result) {
            this.dialogRef.close(result);
            this.toasterService.success('Fuel Entry Updated');
          }
        })
        .catch(() => {
          this.showLoader = false;
        });
    }
  }

  create() {
    console.log("fuelEntry form 1099", this.fuelEntryForm.value)
    if (this.fuelEntryForm.valid) {
      if (this.fuelEntryForm.value.formType === 'vehicle')
        this.fuelEntryForm.value.itemList = [...this.vehicleItemList];
      else this.fuelEntryForm.value.itemList = [...this.fuelItemList];
      console.log('fuel entry form', this.fuelEntryForm.value);

      if (this.fuelEntryForm.value.formType === 'vehicle') {
        this.fuelEntryForm.value.itemList.map((item: any) => {
          if (item.fuelStation != null) {
            const val = this.fuelStationList.find(
              (x: any) => x.vendorName == item.fuelStation
            );
            item.fuelStation = val.id ?? null;
          }
        });
        const driverVal = this.driverList.find(
          (x: any) => x.name == this.fuelEntryForm.value.driverValue
        );
        this.fuelEntryForm.value.driverValue = driverVal.id ?? null;
      }
      if (
        this.fuelEntryForm.value.referenceDate &&
        !(this.fuelEntryForm.value.referenceDate instanceof Date)
      )
        this.fuelEntryForm.value.referenceDate = Timestamp.fromDate(
          this.fuelEntryForm.value.referenceDate.toDate()
        );
      if (this.fuelEntryForm.value.formType === 'fuelStation') {
        this.fuelEntryForm.value.itemList.map((item: any) => {
          // if (item.vehicleNo != null) {
          //   const val = this.vehicleList.find(
          //     (x: any) => x.numberPlate == item.vehicleNo
          //   );
          //   item.vehicleNo = val.id ?? null;
          // }
          // if (item.driverName != null) {
          //   const val = this.driverList.find(
          //     (x: any) => x.name == item.driverName
          //   );
          //   item.driverName = val.id ?? null;
          // }
        });
        const driverVal = this.fuelStationList.find(
          (x: any) => x.vendorName == this.fuelEntryForm.value.fuelValue
        );
        this.fuelEntryForm.value.fuelValue = driverVal.id ?? null;
      }
      this.fuelEntryForm.value.itemList.map((item: any) => {
        if (item && item.fuelDate) {
          item.fuelDate = moment(item.fuelDate, 'DD/MM/YYYY').toDate();
          this.convertMomentToDate(item);
        }
        for (const key in item) {
          if (item[key] === undefined) {
            item[key] = null;
          }
        }
      });
      this.convertMomentToDate(this.fuelEntryForm.value);
      this.fuelEntryService
        .createfuelEntry(<FuelEntryMaster>this.fuelEntryForm.value)
        .then((result: any) => {
          this.showLoader = false;
          if (result) {
            this.dialogRef.close(result);
          }
        })
        .catch(() => {
          this.showLoader = false;
        });
    }
  }

  close(status?: string) {
    if (this.action != 'view' && this.hasChange === true) {
      //show confirmation dialog
      const enterAnimationDuration = '225ms';
      const exitAnimationDuration = '225ms';
      const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
        width: '350px',
        enterAnimationDuration,
        exitAnimationDuration,
        data: {
          title: 'Remove ',
          message: 'Are you sure?',
          confirmButtonText: 'Yes',
          cancelButtonText: 'No',
        },
      });
      consfirmDialogRef.afterClosed().subscribe((result: any) => {
        if (result) {
          this.dialogRef.close(status);
        }
      });
    } else {
      this.dialogRef.close(status);
    }
  }

  truncateTitle(title: string, maxLength: number = 19) {
    return title.length > maxLength ? title.substring(0, maxLength) + '...' : title;
    // return titleValue
  }
  checkInvalidDepartment(value: any, data: any) {
    // let value = this.employeeForm.controls['department'].value
    if (value) {
      const isInvalid = this.validationService.checkInvalidData(value, data);
      if (isInvalid) {
        return true;
      } else {
        return false;
      }
    } else {
      return false;
    }
  }

}

