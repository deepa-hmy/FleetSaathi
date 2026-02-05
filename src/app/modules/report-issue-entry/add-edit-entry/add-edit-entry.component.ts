import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  Inject,
  ViewChild,
} from '@angular/core';
import {
  MatDialogRef,
  MatDialog,
  MAT_DIALOG_DATA,
  MatDialogConfig,
} from '@angular/material/dialog';
import * as moment from 'moment';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { EmployeeMasterService } from '../../employee-master/employee-master.service';
import { PetroCardService } from '../../petro-card/petro-card.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { VendorMasterService } from '../../vendor-master/vendor-master.service';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { ServiceCategoryMasterService } from '../../service-category-master/service-category-master.service';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  Validators,
} from '@angular/forms';
import { ReportIssueEntryService } from '../report-issue-entry.service';
import { DocumentData } from '@angular/fire/firestore';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { NewFileManagerComponent } from 'src/app/shared/components/file-manager/file-manager.component';

@Component({
  selector: 'app-add-edit-entry',
  templateUrl: './add-edit-entry.component.html',
  styleUrls: ['./add-edit-entry.component.scss'],
})
export class AddEditEntryComponent {
  @ViewChild('firstInput') firstInput: ElementRef;
  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('autoInput2') autoInput2: ElementRef;
  @ViewChild('autoInput3') autoInput3: ElementRef;

  @ViewChild('fuelStation') fuelStation: any;
  @ViewChild('vehicleNo') vehicleNo: any;
  @ViewChild('driverName') driverName: any;
  @ViewChild('fuelDate') fuelDate: ElementRef;
  @ViewChild('fuelTime') fuelTime: ElementRef;
  @ViewChild('fuelType') fuelType: ElementRef;
  @ViewChild('odometerReading') odometerReading: ElementRef;
  @ViewChild('fuelQty') fuelQty: ElementRef;
  @ViewChild('fuelRate') fuelRate: ElementRef;
  @ViewChild('fuelAmount') fuelAmount: ElementRef;
  @ViewChild('paymentMode') paymentMode: any;
  @ViewChild('remarks') remarks: ElementRef;
  @ViewChild('receiptNumber') receiptNumber: ElementRef;
  action = 'create';
  itemMasterForm: FormGroup;
  minEndDate: Date | null = null;
  driverList: any[] = [];
  petroCards: any[] = [];
  vehicleList: any[] = [];
  vehicleTypeMasterData: any[] = [];
  tempVehicleList: any[] = [];
  fuelStationList: any[] = [];
  vendorData: any[] = [];
  statusList: any[] = [
    { key: 'Cash', value: 'cash' },
    { key: 'Card', value: 'card' },
    { key: 'UPI', value: 'upi' },
    { key: 'Net Banking', value: 'netBanking' },
  ];
  faultData: any = [];
  type = 'fuelStation';
  paymentModeList: any[];
  categoryData: any = [];
  faultType: any;
  faultTypeControl: FormControl;
  faultCategoryId: string = '';
  loggedInUserId: string | undefined = '';
  entryListData: any;
  beforeFix: any;
  afterFix: any;
  copyfaultData: any = [];

  constructor(
    public dialogRef: MatDialogRef<AddEditEntryComponent>,
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialog: MatDialog,
    public cdRef: ChangeDetectorRef,
    public vtmService: VehicleTypeMasterService,
    public petroCardService: PetroCardService,
    public vehicleRegisterService: VehicleRegisterService,
    public vendorMasterService: VendorMasterService,
    public employeeMasterService: EmployeeMasterService,
    public categoryMasterService: ServiceCategoryMasterService,
    public reportIssueEntryService: ReportIssueEntryService,
    private validationService: ValidationService,
    private authService: AuthService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.entryListData = this.data?.data;
    console.log("report data", this.data);

    // this.categoryMasterService.getAllCategoryMaster('faults').subscribe(data => {
    //   console.log("allFaults",data);      
    //   this.categoryData = data;
    // });
    this.categoryMasterService.serviceCategoryMaster$.subscribe(data => {
      this.categoryData = data.filter(item => item['faults'] == true);
      console.log("this.categoryData", this.categoryData);
    });
    // this.reportIssueEntryService.getFaultTypes().subscribe((data: any) => {
    //   this.faultData = data;
    // });
    //Create form based on service item interface
    this.itemMasterForm = this.fb.group({
      issueType: [
        null,
        Validators.compose([
          Validators.required,
          // this.validateIssueType.bind(this),
        ]),
      ],
      issueDescription: [null, Validators.compose([])],
      priorityLevel: [
        'Low',
        Validators.compose([
          Validators.required,
          // this.validatePriorityIssue.bind(this),
        ]),
      ],
      faultType: [null, Validators.compose([])],
    });
    this.faultTypeControl = this.itemMasterForm.get('faultType') as FormControl;
    this.loggedInUserId = this.authService.userSubject.getValue()?.uid;
  }

  async ngOnInit(): Promise<void> {

    if (this.itemMasterForm) {
      const issueTypeControl = this.itemMasterForm.get('issueType');
      const faultTypeControl = this.itemMasterForm.get('faultType');
      if (issueTypeControl) {
        issueTypeControl.valueChanges.subscribe(dept => {
          this.categoryMasterService.serviceCategoryMaster$.subscribe(data => {
            this.categoryData = this.filterOptions(data, dept, 'issueType');
            console.log("this.desiOptions", this.categoryData)
          });
        });
      }
      if (faultTypeControl) {
        faultTypeControl.valueChanges.subscribe(dept => {
          this.reportIssueEntryService.faultTypes$.subscribe(data => {
            this.faultData = this.filterOptions(data, dept, 'faultType');
            console.log("this.desiOptions", this.faultData)
          });
        });
      }
    }

    if (this.data.action === 'edit') {
      this.action = 'edit';
      if (this.data?.id) {
        this.reportIssueEntryService
          .getReportIssueEntry(this.data.id)
          .then((scm: DocumentData | any) => {
            if (!scm) {
              this.toasterService.error('Location not found');
              return;
            }
            console.log('scm', scm);
            this.itemMasterForm.patchValue(scm as any);

            this.categoryMasterService.serviceCategoryMaster$
              .subscribe(async data => {
                console.log("getAllCategoryMaster", data);

                if (data) {
                  const list = (await data) as any[];
                  const issueTypeValue = this.itemMasterForm.value?.issueType;

                  const selectedCategory = list.find(x =>
                    issueTypeValue?.includes?.(x.id)
                  );

                  this.itemMasterForm.patchValue({
                    issueType: selectedCategory.categoryName,
                  });
                  this.autoInput1.nativeElement.value =
                    selectedCategory.categoryName;
                  this.itemMasterForm.updateValueAndValidity();
                }
              });

            this.reportIssueEntryService.faultTypes$
              .subscribe((data: any) => {
                this.faultData = data.filter((x: { id: any; }) =>
                  this.itemMasterForm.value.faultType.includes(x.id)
                );
                console.log("this.faultData", this.faultData);

                this.itemMasterForm.patchValue({
                  faultType: this.faultData[0]?.faultType,
                });

                // this.faultData = data;
                // this.itemMasterForm.patchValue({
                //   faultType: data[0].value,
                // });
                // const selectedFault = data.find((x: any) =>
                //   this.itemMasterForm.value.faultType.includes(x.id)
                // );
                // this.itemMasterForm.value.faultType = selectedFault.value;
                // this.itemMasterForm.updateValueAndValidity();
              });
          });
      }
      else {
        console.log("this.data", this.data?.data);
        this.itemMasterForm.patchValue(this.data?.data as any);

        this.categoryMasterService.serviceCategoryMaster$
          .subscribe(async data => {
            console.log("getAllCategoryMaster", data);

            if (data) {
              const list = (await data) as any[];
              const selectedCategory = list.find(x =>
                this.itemMasterForm.value.issueType.includes(x.id)
              );
              this.itemMasterForm.patchValue({
                issueType: selectedCategory.categoryName,
              });
              this.autoInput1.nativeElement.value =
                selectedCategory.categoryName;
              this.itemMasterForm.updateValueAndValidity();
            }
          });

        this.reportIssueEntryService.faultTypes$
          .subscribe((data: any) => {
            this.faultData = data.filter((x: { id: any; }) =>
              this.itemMasterForm.value.faultType.includes(x.id)
            );
            console.log("this.faultData", this.faultData);

            this.itemMasterForm.patchValue({
              faultType: this.faultData[0].faultType,
            });
          });
      }
    } else {
      (await this.reportIssueEntryService.getFaultTypes()).subscribe((data: any) => {
        console.log("fault DATa", data);
        this.faultData = data;
      });
    }
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    //  if (this.action === 'edit') this.patchValues(this.data.data);
    setTimeout(() => {
      this.firstInput?.nativeElement.focus({ preventScroll: true });
    }, 200);
  }

  filterOptions(options: any[], value: string | null, control: string): any[] {
    if (!value) {
      return control === 'faultType' ? this.copyfaultData : options;
    }

    const filterValue = value.toLowerCase();

    if (control === 'issueType') {
      return options.filter(option =>
        option?.categoryName?.toLowerCase()?.includes(filterValue)
      );
    }

    if (control === 'faultType') {
      return options.filter(option =>
        option?.faultType?.toLowerCase()?.includes(filterValue)
      );
    }

    return [];
  }

  patchValues(val: any) {
    console.log('val', val, this.action, this.type);
    if (this.type === 'fuelStation') {
      if (val?.vehicleNo) {
        this.vehicleNo.value = val?.vehicleNo;
      }
      if (val?.driverName) {
        this.driverName.value = val?.driverName;
      }
    } else {
      if (val?.fuelStation) {
        this.fuelStation.value = val?.fuelStation;
      }
    }
    this.fuelDate.nativeElement.value = val?.fuelDate
      ? moment(val?.fuelDate).format('DD/MM/YYYY')
      : null;
    this.fuelTime.nativeElement.value = val?.fuelTime;
    // this.fuelType.nativeElement.value = val?.fuelType;
    this.odometerReading.nativeElement.value = val?.odometerReading;
    this.fuelQty.nativeElement.value = val?.fuelQty;
    this.fuelRate.nativeElement.value = val?.fuelRate;
    this.fuelAmount.nativeElement.value = val?.fuelAmount
      ? this.numberWithCommas(val?.fuelAmount)
      : '';
    this.paymentMode.value = val?.paymentMode;
    this.remarks.nativeElement.value = val?.remarks;
    this.receiptNumber.nativeElement.value = val?.receiptNumber;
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

  onStartDateChange(event: any): void {
    this.minEndDate = new Date(event.value);
  }

  getDriverList() {
    this.employeeMasterService.getAllEmployeeMaster().subscribe(data => {
      this.driverList = data.filter(
        (element: any) =>
          element.status === 'Active' && element.type === 'driver'
      );
      console.log('emp master active driver data', this.driverList);
    });
  }

  getPetroCards() {
    this.paymentModeList = this.statusList;
    this.petroCardService.getAllPetroCard().subscribe((data: any) => {
      this.petroCards = data;
    });
  }

  getFuelStation() {
    this.vendorMasterService
      .getServiceCenterVendorMaster('fuel')
      .then((data: any) => {
        this.fuelStationList = data;
        this.vendorData = data;
      })
      .catch((error: any) => {
        console.log('error', error);
      });
  }

  getVehicles() {
    this.vtmService.getAllVehicleTypeMaster().subscribe((data1: any) => {
      this.vehicleRegisterService
        .getAllVehicleMaster()
        .subscribe(async (data2: any) => {
          this.vehicleTypeMasterData = data1;
          if (!data2) {
            this.vehicleList = [];
            this.tempVehicleList = [];
            return;
          }
          this.vehicleList = await data2.filter((vehicle: any) => {
            return data1.some((vtm: any) => {
              return (
                vtm.id === vehicle.vehicleTypeMaster &&
                vtm.fuelType !== 'Electric'
              );
            });
          });
        });
    });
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

  getFuelTypeByVehicle(vehicle: any) {
    this.paymentModeList = this.statusList;
    const vtm = this.vehicleTypeMasterData.find(
      e => e.id === vehicle.vehicleTypeMaster
    );
    console.log('vtm', vtm);
    this.fuelType.nativeElement.value = vtm.fuelType;
    // this.fuelItemList[i].fuelType = vtm.fuelType;
    const pCards = this.petroCards.filter((e: any) =>
      e.assignVehicle.some((petroCardId: any) => petroCardId === vehicle.id)
    );

    if (pCards.length > 0) {
      const cardNames = [
        ...new Set(
          pCards.map(item => {
            return { value: item.id, key: item.cardName };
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
          key: item.cardName,
        }));
      if (cardNames.length > 0) {
        this.paymentModeList = [...this.paymentModeList, ...cardName];
      }
    }
  }

  onInputQty(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const value = inputElement.value;
    const regExp = /^\d*(\.\d{0,3})?$/;
    if (!regExp.test(value)) {
      inputElement.value = value.slice(0, -1);
    }
    if (this.fuelRate.nativeElement.value) {
      const value =
        this.fuelRate.nativeElement.value * this.fuelQty.nativeElement.value;

      const indianCurrencyFormatter = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      const formattedValue = indianCurrencyFormatter.format(value);
      this.fuelAmount.nativeElement.value = formattedValue.replace('.00', '');
    }
  }

  onFaultSelected(event: any) {
    this.faultType = event;
    console.log("faultType", event);
    this.reportIssueEntryService.getFaultTypesById(this.faultType).subscribe((data: any) => {
      console.log("data", data);
      this.itemMasterForm.get('faultType')?.setValue(data[0]?.faultType);
      // let filterFaultId = data[0].optionFaultId
      // console.log("filterFaultId", filterFaultId);
      // const selectedItem = this.categoryData.find((item: { [x: string]: any; }) => item['id'] === filterFaultId);

      // console.log("selectedItem", selectedItem);
      // if (selectedItem) {
      //   this.itemMasterForm.get('issueType')?.setValue(selectedItem['categoryName']);
      // }
    });
    // this.itemMasterForm.controls['issueType'].value == null
    // if(this.faultCategoryId == null)
    // {

    // }

    // this.itemMasterForm.patchValue({ faultType: event });
  }

  onInputRate(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const value = inputElement.value;
    const regExp = /^\d*(\.\d{0,2})?$/;
    if (!regExp.test(value)) {
      inputElement.value = value.slice(0, -1);
    }

    if (this.fuelQty.nativeElement.value) {
      const value =
        this.fuelRate.nativeElement.value * this.fuelQty.nativeElement.value;

      const indianCurrencyFormatter = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      const formattedValue = indianCurrencyFormatter.format(value);
      this.fuelAmount.nativeElement.value = formattedValue.replace('.00', '');
    }
  }

  saveItem() {
    console.log("this.itemMasterForm.value", this.itemMasterForm.value);
    const faultValue = this.itemMasterForm.value?.faultType ?? '';
    this.faultData = this.faultData.filter((x: any) =>
      faultValue.includes(x.faultType)
    );

    console.log("this.faultData", this.faultData);
    this.itemMasterForm.patchValue({
      faultType: this.faultData[0]?.id,
    });
    this.itemMasterForm.controls['faultType'].setValue(this.faultData[0]?.id);
    this.faultType = this.itemMasterForm.controls['faultType'].value;
    console.log('form value', this.itemMasterForm.value);
    console.log('this.faultType', this.faultType);
    console.log('this.itemMasterForm.value.issueType', this.itemMasterForm.value.issueType);
    this.categoryMasterService.getAllCategoryMaster().subscribe(async data => {
      console.log("data", data);
      const selectedCategory: any = data.find((x: any) =>
        this.itemMasterForm.value.issueType.includes(x.categoryName)
      );
      console.log('selectedCategory', selectedCategory);
      this.itemMasterForm.value.issueType = await selectedCategory.id;
      this.itemMasterForm.value.faultType = this.faultType;
      this.itemMasterForm.value.afterFix = this.afterFix;
      this.itemMasterForm.value.beforeFix = this.beforeFix;
      const obj = this.itemMasterForm.value;
      console.log("itemMasterForm.value obj", obj);

      this.dialogRef.close(obj);
    });
  }

  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
    else if (control === 'autoInput2') this.autoInput2.nativeElement.select();
    else if (control === 'autoInput3') this.autoInput3.nativeElement.select();
  }

  onOptionSelectedpriority(event: any, controlName: string): void {
    const tempValue = event.target.value;
    console.log('tempvalue ', tempValue);
    // if (controlName === 'priorityLevel') {
    //   this.itemMasterForm.patchValue({ priorityLevel: tempValue });
    // } else {
    //   this.itemMasterForm.patchValue({ locationType: tempValue });
    // }
  }

  checkInvalidCategory(value: any, data: any) {
    // let value = this.vtmForm.controls['category'].value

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

  async onOptionSelected(
    event: MatAutocompleteSelectedEvent,
    controlName: string
  ): Promise<void> {
    const tempValue = event.option.value;
    this.faultCategoryId = tempValue;
    console.log("faultCategoryId", this.faultCategoryId);
    const selectedItem = this.categoryData.find((item: { [x: string]: any; }) => item['id'] === this.faultCategoryId);
    console.log("selectedItem", selectedItem);

    if (selectedItem) {
      // this.itemMasterForm.get(controlName)?.setValue(selectedItem['categoryName']);
      this.itemMasterForm.controls[controlName].setValue((selectedItem.categoryName))
    }

    (await this.reportIssueEntryService.getFaultTypes(this.faultCategoryId)).subscribe((data: any) => {
      console.log("fault DATa", data);
      this.faultData = data;
      this.copyfaultData = data;
    });
    // if (controlName === 'issueType') {
    //   this.itemMasterForm.patchValue({ issueType: tempValue });
    //   //   // const obj: any = this.categoryData.find(
    //   //   //   (x: any) => tempValue.toLowerCase() === x.categoryName.toLowerCase()
    //   //   // );
    //   //   // this.itemMasterForm.patchValue({ state: obj.state });
    //   //   // } else if (controlName === 'status') {
    //   //   //   this.itemMasterForm.patchValue({ status: tempValue });
    //   // } else if (controlName === 'priorityLevel') {
    //   //   this.itemMasterForm.patchValue({ priorityLevel: tempValue });
    //   // } else {
    //   //   this.itemMasterForm.patchValue({ locationType: tempValue });
    // }
  }
  onOptionSelectedFaults(
    event: MatAutocompleteSelectedEvent,
    controlName: string
  ): void {
    const tempValue = event.option.value;

    const filterData = this.faultData.find(
      (item: any) => item.id === tempValue
    );

    if (filterData) {
      this.itemMasterForm.controls['faultType']
        .setValue(filterData.faultType);
    }
  }

  openFileUploadBYEntryList(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    console.log("entryListData", this.entryListData);
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '60dvw';
    dialogConfig.maxHeight = '90dvh';
    dialogConfig.minWidth = '60dvw';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      object: {
        beforeFix: this.entryListData?.beforeFix,
        afterFix: this.entryListData?.afterFix,
      },
      data: {
        module: 'maintenance',
        page: 'vehicleIssueEntry',
        documentId: this.entryListData && this.entryListData?.id ? this.entryListData.id : null,
        vehicleId: this.entryListData?.selectedVehicle,
        uploadedBy: this.loggedInUserId,
        action: this.data?.action,
      },
      tags: [
        'Vehicle Issue Entry',
        this.entryListData?.issueType ? this.entryListData?.issueType : null,
        new Date(),
      ],
      // defaultTag: [
      //   'Vehicle Issue Entry',
      //   this.selectedVehicle.numberPlate,
      //   this.itemMasterForm.value.issueType,
      //   new Date(),
      // ]
    };
    const dialogRef = this.dialog.open(NewFileManagerComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log("After closed FileManager", result);
      console.log("After closed itemMasterForm", this.itemMasterForm.value);
      this.beforeFix = result.beforeFix ? result.beforeFix : [];
      this.afterFix = result.afterFix ? result.afterFix : [];

      // this.itemMasterForm.patchValue({
      //   beforeFix: result.beforeFix ? result.beforeFix : [],
      // });
      // this.itemMasterForm.patchValue({
      //   afterFix: result.afterFix ? result.afterFix : [],
      // });
      console.log("After closed patch itemMasterForm", this.itemMasterForm.value);
    });
  }

}
