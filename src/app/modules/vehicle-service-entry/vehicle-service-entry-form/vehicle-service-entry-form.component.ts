import { SelectionModel } from '@angular/cdk/collections';
import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  Inject,
  Output,
  ViewChild,
} from '@angular/core';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { FormGroup, FormBuilder, Validators, FormControl } from '@angular/forms';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import {
  MatDialogRef,
  MatDialog,
  MAT_DIALOG_DATA,
} from '@angular/material/dialog';
import { MatInput } from '@angular/material/input';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { UtilityService } from 'src/app/shared/services/utility.service';
import { ServiceItemMasterFormComponent } from '../../service-item-master/service-item-master-form/service-item-master-form.component';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { MatCheckboxChange } from '@angular/material/checkbox';
import { LocationMasterService } from '../../location-master/location-master.service';
import { VendorMasterService } from '../../vendor-master/vendor-master.service';
import { MatSelectChange } from '@angular/material/select';
import { VehicleServiceEntryService } from '../vehicle-service-entry.service';
import { VehicleServiceEntry } from 'src/app/shared/interfaces/vehicle-service-entry';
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
import { ServiceIssuesDetailsComponent } from '../service-issues-details/service-issues-details.component';
import * as moment from 'moment';
import { firstValueFrom } from 'rxjs';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { MaintenanceScheduleService } from '../../maintenance-schedule/maintenance-schedule.service';
import { IssueTrackerService } from '@app/modules/issue-tracker/issue-tracker.service';


@Component({
  selector: 'app-vehicle-service-entry-form',
  templateUrl: './vehicle-service-entry-form.component.html',
  styleUrls: ['./vehicle-service-entry-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class VehicleServiceEntryFormComponent {
  action: string;
  hasChange: boolean;
  @ViewChild(MatInput, { static: false }) firstInput: MatInput;
  @ViewChild('dateReported') dateReported: ElementRef;
  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('autoInput2') autoInput2: ElementRef;
  @ViewChild('autoInput3') autoInput3: ElementRef;
  @ViewChild('filterValue1') filterValue1: any;
  itemMasterForm: FormGroup;
  itemListData: any = [];
  showLoader = false;
  isOdometerMatch = false;
  selectedElements: any = [];
  selection = new SelectionModel<any>(true, []);
  itemList: any = [];
  serviceData: any = [];
  tempListData: any = [];
  priorityList: string[] = ['High', 'Medium', 'Low'];
  statusList: string[] = ['Open', 'Inprogress', 'Resolved', 'Closed'];
  tempVehicleList: any = [];
  vehicleList: any = [];
  idleVehicles: any = [];
  empList: any = [];
  tempEmpList: any = [];
  categoryData: any = [];
  deleteServiceList: any = [];
  selectedVehicle: any;
  selectedWO = false;
  today = new Date();
  issueProgressId:any;
  steps:any=[];


  currentactivityObjData: any

  odometerReadingControl: FormControl = new FormControl();
  @ViewChild(ServiceIssuesDetailsComponent) childComponent!: ServiceIssuesDetailsComponent;
  @ViewChild('scrollTarget') scrollTarget!: ElementRef;

  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<ServiceItemMasterFormComponent>,
    public vehicleMasterService: VehicleRegisterService,
    public utilityService: UtilityService,
    public locationMasterService: LocationMasterService,
    public vendorMasterService: VendorMasterService,
    public dialog: MatDialog,
    public cdRef: ChangeDetectorRef,
    public vehicleServiceEntryService: VehicleServiceEntryService,
    public validationService: ValidationService,
    private maintenanceScheduleService: MaintenanceScheduleService,
    private issueTrackerService:IssueTrackerService,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    console.log("this.data", this.data);
    this.action = 'create';
    this.hasChange = false;

    this.vehicleServiceEntryService.dataChange.subscribe((res: any) => {
      // if (res && res.length) {
      console.log('res-->119', res);
      this.itemMasterForm.patchValue({ serviceList: res });
      // console.log('form updated', this.itemMasterForm);
      // }
    });

    //Create form based on service item interface
    this.itemMasterForm = this.fb.group({
      selectedVehicle: [null, Validators.compose([Validators.required])],
      serviceDate: [new Date(), Validators.compose([Validators.required])],
      odometerReading: [null, Validators.compose([Validators.required])],
      serviceList: [null, Validators.compose([])],
      refDate: [new Date(), Validators.compose([Validators.required])],
      refId: [null, Validators.compose([])],
      // issueDate: [new Date(), Validators.compose([])],
      // isWorkOrder: [null, Validators.compose([])],
      // workOrderNumber: [null, Validators.compose([])],
      // remarks: [null, Validators.compose([])],
      // serviceProvider: [null, Validators.compose([Validators.required])],
      // contactName: [null, Validators.compose([])],
      // contactNumber: [null, Validators.compose([])],
      // jobInvoiceNumber: [null, Validators.compose([])],
      // jobInvoiceDate: [null, Validators.compose([])],
      // partInvoiceNumber: [null, Validators.compose([])],
      // partInvoiceDate: [null, Validators.compose([])],
    });
    this.odometerReadingControl = this.itemMasterForm.controls['odometerReading'] as FormControl;
    this.vehicleMasterService.getAllVehicleMaster().subscribe(data => {
      this.vehicleList = data;
      this.idleVehicles = data.filter((x: any) => x?.['vehicleStatus']?.toLowerCase()?.trim() == 'idle')
    });

    // this.vehicleServiceEntryService.changeServiceData(
    //   this.itemMasterForm.value.serviceList
    // );

    this.selectedVehicle = this.data?.selectedVehicle;
    this.itemMasterForm?.patchValue({
      selectedVehicle: this?.selectedVehicle?.id,
    });

  }
    handleInvalidVehicle() {
    this.toasterService.showToaster('Vehicle not found');
    this.itemMasterForm.patchValue({ vehicleId: null });
  }

  ngOnInit(): void {
    // this.action = 'create';
    this.vehicleMasterService.getAllVehicleMaster().subscribe(data => {
      this.tempVehicleList = data;
    });

    // if (this.data.action === 'edit') {
    //   this.action = 'edit';
    // } else if (this.data.action === 'view') {
    //   this.action = 'view';
    // } else {
    //   this.selectedElements = [];
    //   this.selection.clear();
    //   this.action = 'create';
    // }

    if (this.data.action === 'edit') {
      // this.validationService.showLoader = true;
      this.action = 'edit';
      this.vehicleServiceEntryService
        .getVehicleServiceEntry(this.data.id)
        .then(async (scm: DocumentData | any) => {
          if (!scm) {
            this.toasterService.error('Location not found');
            return;
          }
          this.formatDates(scm);
          // console.log("scm",scm);

          if (scm?.serviceList?.length > 0) {
            scm.serviceList.forEach((service: any) => {
              console.log("Service:", service);

              if (Array.isArray(service.partDetails) && service.partDetails.length > 0) {
                service.partDetails.forEach((part: any) => {
                  console.log("Part Details:", part);

                  if (part?.partId) {
                    part.part = part.partId;
                  }

                  if (part?.makeId) {
                    part.make = part.makeId;
                  }

                  if (part?.modelId) {
                    part.model = part.modelId;
                  }
                });
              }
            });
          }


          this.itemMasterForm.patchValue(scm as any);
          console.log("isOdometerMatch scm", scm);
          this.isOdometerMatch = await firstValueFrom(this.validationService.checkLastOdometerMatch(scm?.odometerReading, scm.selectedVehicle));
          console.log("isOdometerMatch", this.isOdometerMatch);
          this.vehicleServiceEntryService.changeServiceData(
            this.itemMasterForm.value.serviceList
          );
          this.vehicleMasterService
            .getAllVehicleMaster()
            .subscribe(async data => {
              if (data) {
                const list = (await data) as any[];
                this.selectedVehicle = list.find(
                  (x: any) => x.id === scm['selectedVehicle']
                );
                this.itemMasterForm.controls['selectedVehicle'].setValue(
                  this.selectedVehicle.id
                );
                // this.oldVehicle = this.selectedVehicle.id;
                setTimeout(() => {
                  this.currentactivityObjData = this.itemMasterForm.value
                }, 500);
                this.cdRef.markForCheck();
              }
            });


          this.hasChange = false;
          this.validationService.showLoader = false;
        });
    } else if (this.data.action === 'view') {
      // this.validationService.showLoader = true;
      this.action = 'view';
      this.vehicleServiceEntryService
        .getVehicleServiceEntry(this.data.id)
        .then((scm: DocumentData | null) => {
          if (!scm) {
            this.toasterService.error('Report fault entry data not found');
            return;
          }
          this.formatDates(scm);
          this.itemMasterForm.patchValue(scm as any);
          this.itemMasterForm.disable();
          this.vehicleServiceEntryService.changeServiceData(
            this.itemMasterForm.value.serviceList
          );
          this.vehicleMasterService
            .getAllVehicleMaster()
            .subscribe(async data => {
              if (data) {
                const list = (await data) as any[];
                this.selectedVehicle = list.find(
                  (x: any) => x.id === scm['selectedVehicle']
                );
                this.itemMasterForm.controls['selectedVehicle'].setValue(
                  this.selectedVehicle.id
                );
                this.cdRef.markForCheck();
              }
            });
          this.hasChange = false;
          this.validationService.showLoader = false;
        });
    } else {
      this.tempListData = [];
      this.selectedElements = [];
      this.selection.clear();
      this.action = 'create';
    }
  }

  ngOnDestroy() {
    this.itemMasterForm.patchValue({ serviceList: []});
    // OR if you want to clear the whole form
    this.itemMasterForm.reset();
    this.vehicleServiceEntryService.clearServiceData();
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  async ngAfterViewInit() {
    if (this.action !== 'view' && this.action !== 'edit')
      if (this?.firstInput) {
        setTimeout(() => {
          this.firstInput.focus({ preventScroll: true });
        }, 200);
      }
    this.itemMasterForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
    const data1 = await this.locationMasterService.getGarageLocationMaster(
      'Garage'
    );
    const data2 = await this.vendorMasterService.getServiceCenterVendorMaster(
      'serviceCenter', 'active'
    );
    const tempArray = [...data1, ...data2];
    this.serviceData = tempArray.sort((a: any, b: any) =>
      (a.locationName || a.vendorName)
        .toUpperCase()
        .localeCompare((b.locationName || b.vendorName).toUpperCase())
    );
    if (this.data && this.data.flag && this.data.flag === 'createME') {
      // console.log('calling ?', this.data, this.serviceData);

      this.vehicleMasterService.getAllVehicleMaster().subscribe(async data => {
        if (data) {
          const list = (await data) as any[];
          this.selectedVehicle = list.find(
            (x: any) => x.id === this.data?.vehicleId
          );
          this.itemMasterForm.patchValue({
            selectedVehicle: this.selectedVehicle?.id,
          });

          this.itemMasterForm.patchValue({
            serviceList: this.data?.serviceItem,
          });
          this.vehicleServiceEntryService.changeServiceData(
            this.itemMasterForm.value.serviceList
          );

          this.tempVehicleList = [];
          if (this.filterValue1) this.filterValue1.nativeElement.value = '';
          this.cdRef.markForCheck();
        }
      });
    }
  }

  selectVehicle(element: any) {
    this.selectedVehicle = element;
    this.itemMasterForm.patchValue({
      selectedVehicle: this.selectedVehicle.id,
    });
    this.tempVehicleList = [];
    if (this.filterValue1) this.filterValue1.nativeElement.value = '';

  }

  formatDates(element: any) {
    if (element!['issueDate']) {
      element!['issueDate'] = element!['issueDate'].toDate();
    }
    if (element!['serviceDate']) {
      element!['serviceDate'] = element!['serviceDate'].toDate();
    }
    if (element!['refDate']) {
      element!['refDate'] = element!['refDate'].toDate();
    }
    if (element!['jobInvoiceDate']) {
      element!['jobInvoiceDate'] = element!['jobInvoiceDate'].toDate();
    }
    if (element!['partInvoiceDate']) {
      element!['partInvoiceDate'] = element!['partInvoiceDate'].toDate();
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


  // onServiceProviderChange(event: MatSelectChange) {
  //   // console.log('event', event);
  //   if (event && event.value) {
  //     const foundElement = this.serviceData.find(
  //       (element: any) => element.id === event.value
  //     );
  //     if (foundElement.locationName) {
  //       this.itemMasterForm.patchValue({
  //         contactNumber: foundElement.primaryContactNumber,
  //       });
  //       this.itemMasterForm.patchValue({
  //         contactName: null,
  //       });
  //     } else {
  //       this.itemMasterForm.patchValue({
  //         contactNumber: foundElement.primaryContactNumber,
  //       });
  //       this.itemMasterForm.patchValue({
  //         contactName: foundElement.contactPerson,
  //       });
  //     }
  //   }
  // }

  onOptionSelected(
    event: MatAutocompleteSelectedEvent,
    controlName: string
  ): void {
    const tempValue = event.option.value;
    if (controlName === 'serviceProvider') {
      this.itemMasterForm.patchValue({ serviceProvider: tempValue });
    }
  }

  onlyNumericInput(event: any): void {
    const inputElement = event.target;
    const inputValue = inputElement.value;
    const numericValue = inputValue.replace(/[^0-9.]/g, ''); // Remove non-numeric characters
    inputElement.value = numericValue;
  }

  async onInputFocus(flag: string) {
    if (flag === 'filterValue1') {
      this.tempVehicleList = this.vehicleList;
    }
  }

  onInputBlur(flag: string) {
    if (flag === 'filterValue1' && this?.filterValue1) {
      this.filterValue1.nativeElement.value = '';
    }
  }

  applyFilter(event: Event, flag: string) {
    if (flag === 'filterValue1') {
      const filterText = (
        this.filterValue1.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();
      this.tempVehicleList = this.vehicleList.filter(
        (x: any) =>
          x.numberPlate.trim().toLowerCase().includes(filterText) ||
          x.vehicleTypeMaster.trim().toLowerCase().includes(filterText)
      );
    }
  }

  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
    // else if (control === 'autoInput2') this.autoInput2.nativeElement.select();
    // else if (control === 'autoInput3') this.autoInput3.nativeElement.select();
  }

  deSelectVehicle(element: any) {
    this.selectedVehicle = undefined;
    this.tempVehicleList = this.vehicleList;
    this.itemMasterForm.patchValue({
      selectedVehicle: null,
    });
    this.vehicleServiceEntryService.changeServiceData([]);
  }

  isWOChange(event: MatCheckboxChange) {
    event.checked = false
    if (event.checked) {
      this.selectedWO = true;
    } else {
      this.selectedWO = false;
    }
  }

  getDeleteServiceList(event: any) {
    console.log('event of deleteServiceList', event);
    this.deleteServiceList.push(event);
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
          title: 'Are you sure?',
          message: 'Do you want to discard the changes?',
          confirmButtonText: 'Yes',
          cancelButtonText: 'No',
        },
      });
      consfirmDialogRef.afterClosed().subscribe(result => {
        if (result) {
          this.vehicleServiceEntryService.changeServiceData([]);
          this.dialogRef.close(status);
        }
      });
    } else {
      this.vehicleServiceEntryService.changeServiceData([]);
      this.dialogRef.close(status);
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  submitForm() {
    let newactivityObjData = this.itemMasterForm.value
    if (
      this.itemMasterForm.value.dateReported &&
      !(this.itemMasterForm.value.dateReported instanceof Date)
    )
      this.itemMasterForm.value.dateReported = Timestamp.fromDate(
        this.itemMasterForm.value.dateReported.toDate()
      );

    if (
      this.itemMasterForm.value.jobInvoiceDate &&
      !(this.itemMasterForm.value.jobInvoiceDate instanceof Date)
    )
      this.itemMasterForm.value.jobInvoiceDate = Timestamp.fromDate(
        this.itemMasterForm.value.jobInvoiceDate.toDate()
      );

    if (
      this.itemMasterForm.value.partInvoiceDate &&
      !(this.itemMasterForm.value.partInvoiceDate instanceof Date)
    )
      this.itemMasterForm.value.partInvoiceDate = Timestamp.fromDate(
        this.itemMasterForm.value.partInvoiceDate.toDate()
      );

    if (
      this.itemMasterForm.value.refDate &&
      !(this.itemMasterForm.value.refDate instanceof Date)
    )
      this.itemMasterForm.value.refDate = Timestamp.fromDate(
        this.itemMasterForm.value.refDate.toDate()
      );
    if (
      this.itemMasterForm.value.serviceDate &&
      moment.isMoment(this.itemMasterForm.value.serviceDate) // Check if it's a Moment.js object
    ) {
      // Convert Moment object to JavaScript Date object
      this.itemMasterForm.value.serviceDate = this.itemMasterForm.value.serviceDate.toDate();
    }

    if (this.action === 'create') {
      this.create();
    } else if (this.action === 'edit') {
      this.update(newactivityObjData);
    }
  }

  create() {
    console.log("this.itemMasterForm.value", this.itemMasterForm.value);
    const payload = { ...this.itemMasterForm.value } as VehicleServiceEntry & {
      scheduleDueDate?: Timestamp | Date;
    };
    const due = this.data?.scheduleDueDate;
    if (due != null) {
      payload.scheduleDueDate =
        due instanceof Timestamp
          ? due
          : Timestamp.fromDate(
              due instanceof Date
                ? due
                : typeof (due as { toDate?: () => Date }).toDate === 'function'
                  ? (due as { toDate: () => Date }).toDate()
                  : new Date(due as string)
            );
    }
    this.vehicleServiceEntryService
      .createVehicleServiceEntry(<VehicleServiceEntry>payload)
      .then(async (success) => {
        this.showLoader = false;
        if (success) {
          let formData = this.itemMasterForm.value;
          // if (this.data?.action == 'create' && this.data?.id) {
          // || item?.itemType === 'Unschedule'

          if (formData?.serviceList?.length > 0) {
            for (let i = 0; i < formData.serviceList?.length; i++) {
              const selectedObjs = formData.serviceList[i]?.selectedObjs || [];
              for (let j = 0; j < selectedObjs.length; j++) {
                if (selectedObjs?.length > 0 && selectedObjs[j]?.itemType == 'Schedule') {
                  let item = selectedObjs[j];
                  // formData.serviceList[i].selectedObjs[j].partDetails = await this.checkAvailableStock(selectedObjs[j]);
                  let frequencyInTime = item?.frequencyInTime ?? 1;
                  let frequencyInTimeType = (item?.frequencyInTimeType)?.toLowerCase() ?? 'days';
                  let serviceDate = formData?.serviceDate instanceof Timestamp ? formData.serviceDate?.toDate() : formData.serviceDate;
                  let nextRenewalDate = (moment(serviceDate).add(frequencyInTime, frequencyInTimeType))?.toDate();
                  let lastPerformedDate = formData?.serviceDate;
                  let data = {
                    selectedItems: [{
                      frequencyInTime: item.frequencyInTime ?? 1,
                      frequencyInTimeType: item.frequencyInTimeType ?? 'days',
                      lastPerformedKms: formData?.odometerReading ?? 0,
                      lastPerformedDate: lastPerformedDate ?? null,
                      nextDueDate: nextRenewalDate ?? null,
                      nextDueKms: item.nextDueKms ?? null,
                      frequencyInKm: item?.frequencyInKm ?? null,
                      priorityLevel: item?.priorityLevel ?? null,
                      itemName: item.itemName ?? null,
                    }],
                    isSampleMode: this.data?.documentData?.isSampleMode,
                    status: this.data?.documentData?.status ? this.data?.documentData?.status : 'Active',
                    selectedVehicle: this.data?.selectedVehicle?.id ?? this.selectedVehicle?.id ?? null,
                    id: item?.id,
                  };
                  await this.updateMaintenanceSchedule(data)
                }
                 // resolved check
  this.updateFaultTracker(formData);
              }
            }
            this.resetForm();
          }
          this.resetForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  async updateMaintenanceSchedule(formData: any) {
    console.log("updateMaintenanceSchedule", formData)
    this.vehicleServiceEntryService.updateMaintenanceSchedule(formData.id, formData)
      .then(success => {
        console.log("success", success)
        this.showLoader = false;
        if (success) {
          // this.resetForm();
          return true;
        }
        return false;
      })
      .catch(() => {
        this.showLoader = false;
        this.resetForm();
      });
  }

  async update(empActivityObjData: any) {

    console.log("empActivityObjData", empActivityObjData);
    console.log("currentactivityObjData", this.currentactivityObjData);
    console.log('deleteServiceList', this.deleteServiceList);
    if (this.isOdometerMatch) {
      const activityObj = {
        module: 'maintenance',
        page: 'maintenanceServiceEntry',
        action: 'update',
        title: 'odometer reading',
      };
      let data = await this.vehicleServiceEntryService.updateMaintenanceServiceEntry(this.data.id, <VehicleServiceEntry>this.itemMasterForm.value,
        empActivityObjData,
        this.currentactivityObjData, this.deleteServiceList
      )
      console.log("updateMaintenanceServiceEntry", data);
      let formData = this.itemMasterForm.value;
      let serviceList = formData?.serviceList?.filter((item: any) => item?.itemType === "Schedule");
      // || item?.itemType === "Unschedule"
      if (serviceList?.length > 0) {
        serviceList.forEach(async (item: any) => {
          let frequencyInTime = item?.frequencyInTime ?? 1;
          let frequencyInTimeType = (item?.frequencyInTimeType)?.toLowerCase() ?? 'days';
          let serviceDate = formData?.serviceDate instanceof Timestamp ? formData.serviceDate?.toDate() : formData.serviceDate;
          let nextRenewalDate = (moment(serviceDate).add(frequencyInTime, frequencyInTimeType))?.toDate();
          let lastPerformedDate = formData?.serviceDate;
          let data = {
            selectedItems: [{
              frequencyInTime: item.frequencyInTime ?? 1,
              frequencyInTimeType: item.frequencyInTimeType ?? 'days',
              lastPerformedKms: formData?.odometerReading ?? 0,
              lastPerformedDate: lastPerformedDate ?? null,
              nextDueDate: nextRenewalDate ?? null,
              nextDueKms: item.nextDueKms ?? null,
              frequencyInKm: item?.frequencyInKm ?? null,
              priorityLevel: item?.priorityLevel ?? null,
              itemName: item.itemName ?? null,
            }],
            isSampleMode: this.data?.documentData?.isSampleMode ?? this.data.isSampleMode ?? null,
            status: this.data?.documentData?.status ? this.data?.documentData?.status : 'Active',
            selectedVehicle: this.data?.selectedVehicle?.id,
            id: item?.id ?? null,
          };
          console.log("updateMaintenanceSchedule", data)
          await this.updateMaintenanceSchedule(data)
        })
       // this.resetForm();
      }
      await this.updateFaultTracker(formData); 
      this.validationService.updateAndRecalculate(empActivityObjData?.selectedVehicle, empActivityObjData?.odometerReading, activityObj);
      this.resetForm();
      this.dialogRef.close();

    }
    else {
      let data = await this.vehicleServiceEntryService.updateMaintenanceServiceEntry(this.data.id, <VehicleServiceEntry>this.itemMasterForm.value,
        empActivityObjData,
        this.currentactivityObjData, this.deleteServiceList
      )
      let formData = this.itemMasterForm.value;
      await this.updateFaultTracker(formData); 
      this.resetForm();
      this.dialogRef.close();
    }
  }

  resetForm() {
    this.itemMasterForm.reset();
  }

  async updateFaultTracker(formData: any) {
  if (formData?.serviceList?.length > 0) {
    
  for (let i = 0; i < formData.serviceList.length; i++) {
    
  const serviceProviderId = formData.serviceList[i].serviceProvider ?? null;
  const selectedObjs = formData.serviceList[i]?.selectedObjs || [];
    
  for (let j = 0; j < selectedObjs.length; j++) {
    
  if (selectedObjs[j]?.itemType === 'Faults') {
    
  const item = selectedObjs[j];
    
  // Get existing steps from DB
  const scm: DocumentData | null =
  await this.issueTrackerService.getIssueProgressUpdates(item.id);
    
  if (!scm) {
  this.toasterService.error('Fault Progress Updates data not found');
  return;
  }
    
  this.issueProgressId = scm?.[0]?.id;
    
 
  this.steps = scm?.[0]?.progress ? [...scm[0].progress] : [];
    
  if (item.isResolved === true) {
    
  const faultStatus = 'Resolved';
  //skip fault status update if last status already resolved
  const lastStep=this.steps[this.steps.length-1];
  if(lastStep?.label?.startsWith('Resolved')){
    continue;
  }
    
 
  this.steps.push({
  label: `Resolved - ${this.formatDate(formData?.serviceDate)}`,
  content: {
  against: serviceProviderId,
  notes: null,
  closedBy: null,
  resolvedDate: formData?.serviceDate instanceof Timestamp
  ? formData.serviceDate.toDate()
  : formData.serviceDate
  }
  });
    
  const cleanedSteps = this.steps.map((step:any) => {
  if (step.content && typeof step.content === 'object') {
  const updatedContent = { ...step.content };
  Object.keys(updatedContent).forEach(key => {
  const value = updatedContent[key];
  if (value instanceof Timestamp || moment.isMoment(value)) {
  updatedContent[key] = value.toDate();
  }
  });
  return { ...step, content: updatedContent };
  }
  return step;
  });
    
 
  if (!this.issueProgressId) {
  await this.issueTrackerService.createIssueProgessUpdates({
  issueId: item.id,
  progress: this.clean(cleanedSteps)
  });
  } else {
  await this.issueTrackerService.updateIssueProgressUpdates(
  this.issueProgressId,
  {
  issueId: item.id,
  progress: this.clean(cleanedSteps)
  }
  );
  }
    

  this.updateStatusOfFaults(faultStatus, item.id);
  }else{     
    
      //skip fault status update if last status already resolved
      const lastStep=this.steps[this.steps.length-1];
      if(lastStep?.label?.startsWith('Resolved')){
        this.steps.pop();
      }
     const  newLastSteps=this.steps[this.steps.length-1];
     const status=newLastSteps?.label?.split('-')[0]??null;
      const cleanedSteps = this.steps.map((step:any) => {
      if (step.content && typeof step.content === 'object') {
      const updatedContent = { ...step.content };
      Object.keys(updatedContent).forEach(key => {
      const value = updatedContent[key];
      if (value instanceof Timestamp || moment.isMoment(value)) {
      updatedContent[key] = value.toDate();
      }
      });
      return { ...step, content: updatedContent };
      }
      return step;
      });       
     
      if (this.issueProgressId) {     
      await this.issueTrackerService.updateIssueProgressUpdates(
      this.issueProgressId,
      {
      issueId: item.id,
      progress: this.clean(cleanedSteps)
      }
      );
      }
        
    
      this.updateStatusOfFaults(status, item.id);
      }
 
  }
  }
  }
  }
    }

  onAddScheduledService() {
    this.childComponent.addServiceModel('maintenanceSchedule', this.selectedVehicle, this.serviceData, this.itemMasterForm.value);
  }

  onAddUnscheduledService() {
    this.childComponent.addServiceModel('serviceItemMaster');
  }

  onAddOpenFaults() {
    this.childComponent.addServiceModel('vehicleIssueEntry', this.selectedVehicle, this.serviceData, this.itemMasterForm.value);
  }

  onAddNewFault() {
    this.childComponent.addServiceModel('serviceItem');
  }

  scrollToTop() {
    if (this.scrollTarget) {
      console.log("this.scrollTarget", this.scrollTarget);
      this.scrollTarget.nativeElement?.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }
  }

  clean(data: any) {
    return JSON.parse(
      JSON.stringify(data, (key, value) => (value === undefined ? null : value))
    );
  }
  formatDate(date: any): string {
    if (!date) return '';  
    const d = new Date(date);
  
    // check for Invalid Date
    if (isNaN(d.getTime())) return '';
  
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();
  
    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;
  
    return `${day}/${month}/${year}`;
  }

  updateStatusOfFaults(faultStatus: string,id:any) {
    let data = {
      'faultStatus': faultStatus
    }
    console.log("faultStatus data", data)
    this.issueTrackerService.updateStatusOfFaults(id, data).then((success: any) => {
      console.log("sucess the faultStatus", success);
      if (success) {
       console.log('vehicle issue entry status updated')
       
      }
    })
  }
}