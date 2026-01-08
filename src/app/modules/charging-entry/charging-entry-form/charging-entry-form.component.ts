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
import { EmployeeMasterService } from '../../employee-master/employee-master.service';
import { ChargingEntryService } from '../charging-entry.service';
import { PetroCardService } from '../../petro-card/petro-card.service';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { NewFileManagerComponent } from 'src/app/shared/components/file-manager/file-manager.component';
import { firstValueFrom, forkJoin, Subscription } from 'rxjs';
import {
  ChargingEntryMaster,
  VehicleEntry,
} from 'src/app/shared/interfaces/charging-entry';
import { ChargingStationEntry } from 'src/app/shared/interfaces/charging-entry';
import { AddEditEntryComponent } from '../add-edit-entry/add-edit-entry.component';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ValidationService } from 'src/app/shared/services/validation.service';

@Component({
  selector: 'app-charging-entry-form',
  templateUrl: './charging-entry-form.component.html',
  styleUrls: ['./charging-entry-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class ChargingEntryFormComponent {
  @ViewChild('chargingStation') chargingStation: any;
  @ViewChild(MatInput, { static: false }) firstInput: MatInput;
  @ViewChild('vehicleNo') vehicleNo: any;
  @ViewChild('driverName') driverName: any;
  @ViewChild('chargingStartDate') chargingStartDate: ElementRef;
  @ViewChild('chargingStartTime') chargingStartTime: ElementRef;
  @ViewChild('chargingEndDate') chargingEndDate: ElementRef;
  @ViewChild('chargingEndTime') chargingEndTime: ElementRef;
  @ViewChild('odometerReading') odometerReading: ElementRef;
  @ViewChild('totalEnergy') totalEnergy: ElementRef;
  @ViewChild('price') price: ElementRef;
  @ViewChild('paymentMode') paymentMode: any = null;
  @ViewChild('receiptNumber') receiptNumber: ElementRef;
  @ViewChild('remarks') remarks: ElementRef;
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
  fuelTypes: any[] = [];
  tempVehicleList: any[] = [];
  fuelStationList: any[] = [];

  currentactivityObjData: any
  selectedVehicle: any;
  @ViewChild('filterValue1') filterValue1: any;
  columnConfigs: ColumnConfig[] = [];
  columnConfigs2: ColumnConfig[] = [];

  displayedColumns: string[] = [
    'vehicleNo',
    'driverName',
    'odometerReading',
    'chargingStartDate',
    // 'chargingStartTime',
    'chargingEndDate',
    // 'chargingEndTime',
    'chargingDuration',
    'totalEnergy',
    'price',
    'energyCost',
    'paymentMode',
    'receiptNumber',
    'remarks',
    'actions',
  ];
  displayedColumns2: string[] = [
    'chargingStation',
    'odometerReading',
    'chargingStartDate',
    // 'chargingStartTime',
    'chargingEndDate',
    // 'chargingEndTime',
    'chargingDuration',
    'totalEnergy',
    'price',
    'energyCost',
    'paymentMode',
    'receiptNumber',
    'remarks',
    'actions',
  ];
  statusList: any[] = [
    { key: 'Cash', value: 'cash' },
    { key: 'Card', value: 'card' },
    { key: 'Credit', value: 'credit' },
    { key: 'UPI', value: 'upi' },
    { key: 'Net Banking', value: 'netBanking' },
  ];
  paymentModeList: any[];
  hasChange: boolean;
  minEndDate: Date | null = null;
  fuelType: any;
  constructor(
    public chargingEntryService: ChargingEntryService,
    public toasterService: ToasterService,
    public petroCardService: PetroCardService,
    public dialogRef: MatDialogRef<ChargingEntryFormComponent>,
    public vendorMasterService: VendorMasterService,
    public vtmService: VehicleTypeMasterService,
    public vehicleRegisterService: VehicleRegisterService,
    private validationService: ValidationService,
    private backendService: BackendService,
    public employeeMasterService: EmployeeMasterService,
    public dialog: MatDialog,
    public cdRef: ChangeDetectorRef,
    private fb: FormBuilder,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    // this.getDriverList();
    // this.getPetroCards();
    // this.getFuelStation();
    // this.getVehicles();
    this.fuelEntryForm = this.fb.group({
      referenceNumber: [null, Validators.compose([])],
      referenceDate: [new Date(), Validators.compose([Validators.required])],
      formType: ['chargingStation', Validators.compose([Validators.required])],
      chargingStationValue: [null, Validators.compose([])],
      vehicleValue: [null, Validators.compose([])],
      driverValue: [null, Validators.compose([])],
      // fuelType: [null, Validators.compose([])],
      itemList: [[], Validators.compose([])],
      receipts: [[], Validators.compose([])],
      status: ['Active', Validators.compose([Validators.required])],
    });

    this.vtmService.fuelTypes$.subscribe((data: any) => {
      this.fuelType = data;
      console.log("fuelType", this.fuelType);

    })
  }



  ngOnInit() {
    //===
    this.paymentModeList = [...this.statusList];
    //===
    this.initializeData()
    if (this.fuelEntryForm) {
      const issuingCompany = this.fuelEntryForm.get('chargingStationValue');
      const driverControl = this.fuelEntryForm.get('driverValue');
      if (issuingCompany) {
        issuingCompany.valueChanges.subscribe(issue => {
          this.vendorMasterService
          // .getServiceCenterVendorMaster('fuel', "Active")
          // .then(data => {
          this.vendorData = this.filterOptions(this.fuelStationList, issue, 'vendor');
        });
        // });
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
        cell: (element: ChargingStationEntry) => `${element?.vehicleNo}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'driverName',
        header: 'Driver Name',
        cell: (element: ChargingStationEntry) => `${element?.driverName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'odometerReading',
        header: 'Odometer Reading (Kms)',
        cell: (element: ChargingStationEntry) => `${element?.odometerReading}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'chargingStartDate',
        header: 'Charging Start Date and Time',
        cell: (element: ChargingStationEntry) => {
          const date: any = element.chargingStartDate;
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
      //   cell: (element: ChargingStationEntry) =>
      //     `${element?.chargingStartTime}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'chargingEndDate',
        header: 'Charging End Date and Time',
        cell: (element: ChargingStationEntry) => {
          const date: any = element.chargingEndDate;
          if (date && date instanceof Timestamp) {
            return `${this.formatDate(date.toDate())} ${element.chargingEndTime
              }`;
          } else return '-';
        },
        sortable: true,
        filterable: true,
        width: '200px',
      },
      // {
      //   columnDef: 'chargingEndTime',
      //   header: 'Charging End Time',
      //   cell: (element: ChargingStationEntry) => `${element?.chargingEndTime}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'chargingDuration',
        header: 'Charging Duration (mins)',
        cell: (element: ChargingStationEntry) => {
          return `${element?.chargingDuration} mins` || '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'totalEnergy',
        header: 'Total Energy (kWh)',
        cell: (element: ChargingStationEntry) => `${element?.totalEnergy}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'price',
        header: 'Price (/kWh)',
        cell: (element: ChargingStationEntry) => `${element?.price}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'energyCost',
        header: 'Energy Cost',
        cell: (element: ChargingStationEntry) => `${element?.energyCost}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'paymentMode',
        header: 'Payment Mode',
        cell: (element: ChargingStationEntry) => `${element?.paymentMode}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'receiptNumber',
        header: 'Receipt Number',
        cell: (element: ChargingStationEntry) => `${element?.receiptNumber}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'remarks',
        header: 'Remarks',
        cell: (element: ChargingStationEntry) => `${element?.remarks}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
    ];

    this.columnConfigs2 = [
      {
        columnDef: 'chargingStation',
        header: 'Charging Station',
        cell: (element: VehicleEntry) => {
          return `${element?.chargingStation}`;
        },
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
        columnDef: 'chargingStartDate',
        header: 'Charging  Date',
        cell: (element: any) => {
          const date: any = element.chargingStartDate;
          if (date && date instanceof Timestamp) {
            return this.formatDate(date.toDate());
          } else return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'chargingStartTime',
        header: 'Charging Start Time',
        cell: (element: VehicleEntry) => `${element?.chargingStartTime}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'chargingEndDate',
        header: 'Charging End Date',
        cell: (element: VehicleEntry) => {
          const date: any = element.chargingEndDate;
          if (date && date instanceof Timestamp) {
            return this.formatDate(date.toDate());
          } else return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'chargingEndTime',
        header: 'Charging End Time',
        cell: (element: VehicleEntry) => `${element?.chargingEndTime}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'chargingDuration',
        header: 'Charging Duration (mins)',
        cell: (element: VehicleEntry) => {
          return `${element?.chargingDuration} mins` || '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },

      {
        columnDef: 'totalEnergy',
        header: 'Total Energy (kWh)',
        cell: (element: VehicleEntry) => `${element?.totalEnergy}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'price',
        header: 'Price (/kWh)',
        cell: (element: VehicleEntry) => `${element?.price}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'energyCost',
        header: 'Energy Cost',
        cell: (element: VehicleEntry) => `${element?.energyCost}`,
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
        header: 'Receipt Number',
        cell: (element: ChargingStationEntry) => `${element?.receiptNumber}`,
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
  }

  getNameById(data: any) {
    let vehData = this.fuelTypes?.find((value: any) => value?.id === data)
    console.log("getNameById", data, vehData?.value)
    return vehData?.value;
  }


  initializeData() {
    forkJoin({
      driverList: firstValueFrom(this.employeeMasterService.getAllEmployeeMaster("Active", "driver")),
      vehicleList: firstValueFrom(this.backendService.getAllVehicleMasterOfLoggedInUser("Active")),
      fuelStationList: this.vendorMasterService.getServiceCenterVendorMaster('fuel', 'Active'),
      petroCards: firstValueFrom(this.petroCardService.getAllPetroCard("Active")),
      vehicleTypeMasterData: firstValueFrom(this.vtmService.getAllVehicleTypeMaster()),
      fuelTypes: firstValueFrom(this.vtmService.fuelTypes$)
    }).subscribe((res) => {
      console.log("res123", res)

      this.driverList = res.driverList
      this.allDrivers = res.driverList
      this.fuelStationList = res.fuelStationList
      this.vendorData = res.fuelStationList
      this.petroCards = res.petroCards
      this.vehicleTypeMasterData = res.vehicleTypeMasterData
      this.fuelTypes = res.fuelTypes

      this.vehicleList = res.vehicleList.filter((vehicle: any) => {
        let filterData = res.vehicleTypeMasterData.some((vtm: any) => {
          return (
            vtm.id === vehicle.vehicleTypeMaster &&
            // vtm.fuelType === 'Electric'
            // vtm.fuelTypeId === this.getElectricId(this.fuelType)
            this.getNameById(vtm.fuelTypeId) === 'Electric'
          );
        })
        console.log("filterData", filterData)
        return filterData
      })

      if (this.data.action === 'edit') {
        setTimeout(() => {
          this.currentactivityObjData = this.fuelEntryForm.value
        }, 500);
        this.action = 'edit';
        console.log('vehicleList', this.vehicleList);
        this.chargingEntryService
          .getChargingEntry(this.data.id)
          .then(async (scm: DocumentData | null) => {
            await this.handleFuelEntry(scm);
             //===
            const formType = this.fuelEntryForm.get('formType')?.value;

            if (formType === 'chargingStation') {
              this.fuelEntryForm.get('chargingStationValue')?.disable({ emitEvent: false });
            }
            if (formType === 'vehicle') {
              this.fuelEntryForm.get('vehicleValue')?.disable({ emitEvent: false });
            }
            
            //===
          });
      } else if (this.data.action === 'view') {
        this.action = 'view';
        this.chargingEntryService
          .getChargingEntry(this.data.id)
          .then(async (scm: DocumentData | null) => {
            await this.handleFuelEntry(scm);
            this.fuelEntryForm.disable();
          });
      } else {
        this.action = 'create';
      }
    })
  }
  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    if (this.data.action === 'create') {
      setTimeout(() => {
        this.firstInput.focus({ preventScroll: true });
      }, 200);
    }
  }

  handleFuelEntry = async (scm: DocumentData | null) => {
    if (!scm) {
      this.toasterService.error('Fuel entry not found');
      return;
    }
    this.formatDates(scm);
    this.fuelEntryForm.patchValue(scm as any);

    const isVehicleForm = this.fuelEntryForm.value.formType === 'vehicle';
    await Promise.all(
      this.fuelEntryForm.value.itemList.map(async (e: any) => {
        await this.formatDates(e);
      })
    );

    if (isVehicleForm) {
      this.vehicleItemList = this.fuelEntryForm.value.itemList;
      this.selectedVehicle =
        this.vehicleList.find(
          (x: any) => x.id === this.fuelEntryForm.value.vehicleValue
        ) || undefined;

      this.vehicleItemList.map((item: any) => {
        if (item.chargingStation != null) {
          const val = this.fuelStationList.find(
            (x: any) => x.id == item.chargingStation
          );
          item.chargingStation = val.vendorName ?? null;
        }
      });
      const driverVal = this.allDrivers.find(
        (x: any) => x.id === this.fuelEntryForm.value.driverValue
      );

      console.log("driverValue", driverVal, this.driverList, this.fuelEntryForm.value.driverValue)
      this.fuelEntryForm.patchValue({ driverValue: driverVal?.name ?? null });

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
      const fuelVal = this.fuelStationList.find(
        (x: any) => x?.id == this.fuelEntryForm.value.chargingStationValue
      );
      this.fuelEntryForm.patchValue({
        chargingStationValue: fuelVal?.vendorName ?? null,
      });
      this.fuelItemList.map((item: any) => {
        const pCards = this.petroCards.filter((e: any) =>
          e.assignVehicle.some(
            (petroCardId: any) => petroCardId === item?.vehicleNo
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
                // !this.paymentModeList.some(
                //   (option: any) => option.value === item.id
                // )
                //===
                !(this.paymentModeList ?? []).some(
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
        if (item.vehicleNo != null) {
          const val = this.vehicleList.find(
            (x: any) => x.id == item?.vehicleNo
          );
          item.vehicleNo = val?.numberPlate ?? null;
        }
        if (item.driverName != null) {
          const val = this.driverList.find(
            (x: any) => x.id == item?.driverName
          );
          item.driverName = val?.name ?? null;
        }
      });
    }
    this.hasChange = false;
  };

  formatDates(element: any) {
    console.log('element date hello', element);
    if (element!['referenceDate']) {
      element!['referenceDate'] = element!['referenceDate'].toDate();
    }
    if (element!['chargingStartDate']) {
      element!['chargingStartDate'] = element!['chargingStartDate'].toDate();
    }
    if (element!['chargingEndDate']) {
      element!['chargingEndDate'] = element!['chargingEndDate'].toDate();
    }
  }

  onStartDateChange(event: any): void {
    this.minEndDate = new Date(event.value);
  }

  getElectricId(data: any) {

    let electricId = data.find((name: any) => name?.value === 'Electric')
    // console.log("vehData",vehData?.value);
    console.log("electricId", electricId);
    return electricId?.id;
  }

  openAddEditDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '40vw';
    dialogConfig.maxWidth = '50vw';
    dialogConfig.maxHeight = '80vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      title: 'entry',
      value: this.fuelEntryForm.value.formType,
      fuelType: this.fuelType,
      form: this.fuelEntryForm.value
    };
    const dialogRef = this.dialog.open(AddEditEntryComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`AddEditEntryComponent Dialog result:`, result);
      if (!result) return;
      if (this.fuelEntryForm.value.formType === 'vehicle') {
        this.vehicleItemList = [...this.vehicleItemList, result];
      } else {
        this.fuelItemList = [...this.fuelItemList, result];
      }
    });
  }

  addNewEntry() {
    this.openAddEditDialog('200ms', '100ms');
    // if (this.fuelEntryForm.value.formType === 'vehicle') {
    //   const newEntry = {
    //     chargingStation: '',
    //     odometerReading: '',
    //     chargingStartDate: '',
    //     chargingStartTime: '',
    //     chargingEndDate: '',
    //     chargingEndTime: '',
    //     chargingDuration: '',
    //     totalEnergy: '',
    //     price: '',
    //     energyCost: '',
    //     paymentMode: '',
    //     remarks: '',
    //     // actions: '',
    //   };
    //   this.vehicleItemList = [...this.vehicleItemList, newEntry];
    // } else {
    //   const newEntry = {
    //     vehicleNo: '',
    //     driverName: '',
    //     odometerReading: '',
    //     chargingStartDate: '',
    //     chargingStartTime: '',
    //     chargingEndDate: '',
    //     chargingEndTime: '',
    //     chargingDuration: '',
    //     totalEnergy: '',
    //     price: '',
    //     energyCost: '',
    //     paymentMode: '',
    //     remarks: '',
    //     // actions: '',
    //   };
    //   this.fuelItemList = [...this.fuelItemList, newEntry];
    // }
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
      fuelType: this.fuelType,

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
    // this.fuelDate.nativeElement.value = moment(
    //   this.fuelDate.nativeElement.value,
    //   'DD/MM/YYYY',
    //   true
    // );
    item.isEdited = false;
    let duration = 0;
    if (
      this.chargingStartDate.nativeElement.value &&
      this.chargingStartTime.nativeElement.value
    ) {
      const startDate = moment(
        `${this.chargingStartDate.nativeElement.value} ${this.chargingStartTime.nativeElement.value}`,
        'DD/MM/YYYY hh:mm A'
      );
      const endDate = moment(
        `${this.chargingEndDate.nativeElement.value} ${this.chargingEndTime.nativeElement.value}`,
        'DD/MM/YYYY hh:mm A'
      );
      duration = moment.duration(endDate.diff(startDate)).asMinutes();
      console.log('duration', duration);
      if (duration < 0) {
        this.chargingEndDate.nativeElement.value = null;
        this.chargingEndTime.nativeElement.value = null;
        this.toasterService.error(
          'Charging end date/time should be greater than start date'
        );
        // return;
      }
    }
    // item.chargingDuration = duration;

    if (this.fuelEntryForm.value.formType === 'vehicle') {
      this.vehicleItemList = [
        ...this.vehicleItemList.slice(0, i),
        {
          ...this.vehicleItemList[i],

          chargingStation: this.chargingStation.value,
          odometerReading: this.odometerReading.nativeElement.value,
          chargingStartDate: this.chargingStartDate.nativeElement.value
            ? moment(this.chargingStartDate.nativeElement.value, 'DD/MM/YYYY')
            : null,
          chargingStartTime: this.chargingStartTime.nativeElement.value,
          chargingEndDate:
            duration < 0 && !Number.isNaN(duration)
              ? null
              : this.chargingEndDate.nativeElement.value
                ? moment(this.chargingEndDate.nativeElement.value, 'DD/MM/YYYY')
                : null,
          chargingEndTime:
            duration < 0 && !Number.isNaN(duration)
              ? null
              : this.chargingEndTime.nativeElement.value,
          chargingDuration:
            duration < 0 && !Number.isNaN(duration) ? 0 : duration,
          totalEnergy: this.totalEnergy.nativeElement.value,
          price: this.price.nativeElement.value,
          energyCost:
            this.totalEnergy.nativeElement.value *
            this.price.nativeElement.value,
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
          odometerReading: this.odometerReading.nativeElement.value,
          chargingStartDate: this.chargingStartDate.nativeElement.value
            ? moment(this.chargingStartDate.nativeElement.value, 'DD/MM/YYYY')
            : null,
          chargingStartTime: this.chargingStartTime.nativeElement.value,
          chargingEndDate:
            duration < 0 && !Number.isNaN(duration)
              ? null
              : this.chargingEndDate.nativeElement.value
                ? moment(this.chargingEndDate.nativeElement.value, 'DD/MM/YYYY')
                : null,
          chargingEndTime:
            duration < 0 && !Number.isNaN(duration)
              ? null
              : this.chargingEndTime.nativeElement.value,
          chargingDuration:
            duration < 0 && !Number.isNaN(duration) ? 0 : duration,
          totalEnergy: this.totalEnergy.nativeElement.value,
          price: this.price.nativeElement.value,
          energyCost:
            this.totalEnergy.nativeElement.value *
            this.price.nativeElement.value,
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
    if (this.filterValue1) {

      if (flag === 'filterValue1') {
        this.filterValue1.nativeElement.value = '';
      }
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

  selectVehicle(vehicle: any) {
    this.selectedVehicle = vehicle;
    this.paymentModeList = this.statusList;
    this.fuelEntryForm.patchValue({ vehicleValue: this.selectedVehicle.id });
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

  getTotalValue(column: string): any {
    if (column === 'totalEnergy') {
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

  // filterOptions(options: any[], value: string): any[] {
  //   if (value === null) return options;
  //   const filterValue = value.toLowerCase();
  //   return options.filter(option =>
  //     option['vendorName'].toLowerCase().includes(filterValue)
  //   );
  // }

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
      this.firstInput?.focus({ preventScroll: true });
    }, 200);

    if (event.value === 'vehicle') {
      this.fuelEntryForm.controls['chargingStationValue'].clearValidators();
      this.fuelEntryForm.controls[
        'chargingStationValue'
      ].updateValueAndValidity();
      this.fuelEntryForm.controls['vehicleValue'].setValidators([
        Validators.required,
      ]);
      this.fuelEntryForm.controls['vehicleValue'].updateValueAndValidity();
      this.fuelEntryForm.controls['driverValue'].setValidators([
        Validators.required,
      ]);
      this.fuelEntryForm.controls['driverValue'].updateValueAndValidity();
    } else {
      this.fuelEntryForm.controls['chargingStationValue'].setValidators([
        Validators.required,
      ]);
      this.fuelEntryForm.controls[
        'chargingStationValue'
      ].updateValueAndValidity();
      this.fuelEntryForm.controls['vehicleValue'].clearValidators();
      this.fuelEntryForm.controls['vehicleValue'].updateValueAndValidity();
      this.fuelEntryForm.controls['driverValue'].clearValidators();
      this.fuelEntryForm.controls['driverValue'].updateValueAndValidity();
    }
  }

  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
    if (control === 'autoInput2') this.autoInput2.nativeElement.select();
  }

  onOptionSelected(event: MatAutocompleteSelectedEvent): void {
    const tempValue = event.option.value;
    this.fuelEntryForm.patchValue({ chargingStationValue: tempValue });
  }

  convertMomentToDate(obj: any) {
    for (const prop in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, prop)) {
        if (obj[prop] instanceof moment) {
          obj[prop] = obj[prop].toDate();
        } else if (typeof obj[prop] === 'object') {
          this.convertMomentToDate(obj[prop]);
        }
      }
    }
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

  //===
  hasAtLeastOneEntry(): boolean {
    if (this.fuelEntryForm.get('formType')?.value === 'vehicle') {
      return this.vehicleItemList && this.vehicleItemList.length > 0;
    } else {
      return this.fuelItemList && this.fuelItemList.length > 0;
    }
  }
  //===

  submitForm() {
    //===
    if (!this.hasAtLeastOneEntry()) {
      this.toasterService.error('Please add at least one charging entry');
      return;
    }
    //===
    let newactivityObjData = this.fuelEntryForm.value
    console.log("formData", this.fuelEntryForm.value)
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
          if (item.chargingStation != null) {
            const val = this.fuelStationList.find(
              (x: any) => x.vendorName == item.chargingStation
            );
            item.chargingStation = val.id ?? null;
          }
        });
        const driverVal = this.driverList.find(
          (x: any) => x.name == this.fuelEntryForm.value.driverValue
        );
        this.fuelEntryForm.value.driverValue = driverVal.id ?? null;
      }
      if (this.fuelEntryForm.value.formType === 'chargingStation') {
        this.fuelEntryForm.value.itemList.map((item: any) => {
          if (item.vehicleNo != null) {
            const val = this.vehicleList.find(
              (x: any) => x.numberPlate == item.vehicleNo
            );
            item.vehicleNo = val.id ?? null;
          }
          if (item.driverName != null) {
            const val = this.driverList.find(
              (x: any) => x.name == item.driverName
            );
            item.driverName = val.id ?? null;
          }
        });
        const driverVal = this.fuelStationList.find(
          (x: any) =>
            x.vendorName == this.fuelEntryForm.value.chargingStationValue
        );
        this.fuelEntryForm.value.chargingStationValue = driverVal.id ?? null;
      }

      this.chargingEntryService
        .updateChargingEntry(
          this.data.id,
          <ChargingEntryMaster>this.fuelEntryForm.value, newactivityObjData, this.currentactivityObjData
        )
        .then((success: any) => {
          this.showLoader = false;
          if (success) {
            this.dialogRef.close();
          }
        })
        .catch(() => {
          this.showLoader = false;
        });
    }
  }

  create() {
    if (this.fuelEntryForm.valid) {
      if (this.fuelEntryForm.value.formType === 'vehicle')
        this.fuelEntryForm.value.itemList = [...this.vehicleItemList];
      else this.fuelEntryForm.value.itemList = [...this.fuelItemList];
      console.log('fuel entry form', this.fuelEntryForm.value);

      if (this.fuelEntryForm.value.formType === 'vehicle') {
        this.fuelEntryForm.value.itemList.map((item: any) => {
          if (item.chargingStation != null) {
            const val = this.fuelStationList.find(
              (x: any) => x.vendorName == item.chargingStation
            );
            item.chargingStation = val?.id ?? null;
          }
        });
        const driverVal = this.driverList.find(
          (x: any) => x.name == this.fuelEntryForm.value.driverValue
        );
        this.fuelEntryForm.value.driverValue = driverVal?.id ?? null;
      }
      if (this.fuelEntryForm.value.formType === 'chargingStation') {
        this.fuelEntryForm.value.itemList.map((item: any) => {
          if (item.vehicleNo != null) {
            const val = this.vehicleList.find(
              (x: any) => x.numberPlate == item.vehicleNo
            );
            item.vehicleNo = val?.id ?? null;
          }
          if (item.driverName != null) {
            const val = this.driverList.find(
              (x: any) => x.name == item.driverName
            );
            item.driverName = val?.id ?? null;
          }
        });
        const driverVal = this.fuelStationList.find(
          (x: any) =>
            x.vendorName == this.fuelEntryForm.value.chargingStationValue
        );
        this.fuelEntryForm.value.chargingStationValue = driverVal?.id ?? null;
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
      this.chargingEntryService
        .createChargingEntry(<ChargingEntryMaster>this.fuelEntryForm.value)
        .then((success: any) => {
          this.showLoader = false;
          if (success) {
            this.dialogRef.close();
          }
        })
        .catch(() => {
          this.showLoader = false;
        });
    }
  }

  close(status?: string) {
    if (this.action != 'view') {
      //show confirmation dialog
      const enterAnimationDuration = '225ms';
      const exitAnimationDuration = '225ms';
      const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
        width: '350px',
        enterAnimationDuration,
        exitAnimationDuration,
        data: {
          title: 'Are you sure?',
          message: 'Do you want to discard the changes?',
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


  truncateTitle(title: string, maxLength: number = 10) {
    return title.length > maxLength ? title.substring(0, maxLength) + '...' : title;
    // return titleValue
  }

}
