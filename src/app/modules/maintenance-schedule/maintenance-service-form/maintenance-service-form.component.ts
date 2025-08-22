import { Component, ElementRef, Inject, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDatepickerInputEvent } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import * as moment from 'moment';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { MaintenanceSchedule, MaintenanceScheduleList } from 'src/app/shared/interfaces/maintenance-schedule';
import { ServiceItemMasterService } from '../../service-item-master/service-item-master.service';
import { MaintenanceTemplateService } from '../../maintenance-template/maintenance-template.service';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { MaintenanceScheduleService } from '../maintenance-schedule.service';
import { firstValueFrom, forkJoin, lastValueFrom, Subject, takeUntil } from 'rxjs';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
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
import { DocumentSchedule } from 'src/app/shared/interfaces/document-schedule';

@Component({
  selector: 'app-maintenance-service-form',
  templateUrl: './maintenance-service-form.component.html',
  styleUrls: ['./maintenance-service-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class MaintenanceServiceFormComponent {
  // checkInvalidCategory(arg0: any, arg1: any[]): any {
  //   throw new Error('Method not implemented.');
  // }
  onOptionSelected //     cell: (element: MaintenanceSchedule) => `${element.lastPerformedDate}`,
    ($event: MatAutocompleteSelectedEvent, arg1: string) {
    throw new Error('Method not implemented.');
  }

  columnConfigs: ColumnConfig[] = [];
  // displayedColumns: string[] = [
  //   'serviceItem',
  //   'lastPerformedDate',
  //   'lastPerformedKms',
  //   'frequencyInTime',
  //   'frequencyInKm',
  //   'nextDueDate',
  //   'nextDueKms',
  //   'reminderSetting',
  //   'priorityLevel',
  //   'actions',
  // ];
  maintenanceServiceForm: FormGroup;
  itemListData: { type: string; }[];
  mainListData: any[];
  hasChange = false;
  destroy$: Subject<boolean> = new Subject<boolean>();
  originalListData: any[];
  copyData: any = [];
  showLoader = false;
  maintenanceListData: { type: string; }[];
  currentactivityObjData: any
  @ViewChild('firstInput') firstInput: ElementRef;

  constructor(private fb: FormBuilder, public dialog: MatDialog,
    private dialogRef: MatDialogRef<MaintenanceServiceFormComponent>,
    public itemMasterService: ServiceItemMasterService,
    public maintenanceTemplateService: MaintenanceTemplateService,
    private validationService: ValidationService,
    public maintenanceScheduleService: MaintenanceScheduleService,
    @Inject(MAT_DIALOG_DATA) public data: any) {
    console.log("this.data", this.data);
    this.maintenanceServiceForm = this.fb.group({
      itemName: [null, Validators.required, Validators.compose([])],
      lastPerformedDate: [null, Validators.compose([])],
      lastPerformedKms: [null, Validators.compose([])],
      frequencyInTime: [null, Validators.required, Validators.compose([])],
      frequencyInTimeType: [null, Validators.required, Validators.compose([])],
      frequencyInKm: [null, Validators.compose([])],
      nextDueDate: [null, Validators.required, Validators.compose([])],
      nextDueKms: [null, Validators.compose([])],
      priorityLevel: [null, Validators.compose([])],
      status: ["Active", Validators.compose([])]
    });


    // this.mainListData = [
    //   ...new Set([...this.itemListData, ...this.maintenanceListData]),
    // ];
    // this.originalListData = [
    //   ...new Set([...this.itemListData, ...this.maintenanceListData]),
    // ];

  }

  checkInvalidCategory(value: any, data1: any, data2: any) {
    if (value) {
      if (this.data.action === 'create') {
        const isInvalid = this.validationService.checkInvalidData(value, data1);
        if (isInvalid) {
          return true;
        } else {
          return false;
        }
      } else {
        const isInvalid = this.validationService.checkInvalidData(value, data2);
        if (isInvalid) {
          return true;
        } else {
          return false;
        }
      }
    } else {
      return false;
    }
  }
  filterOptions(options: any[], value: string): any[] {
    // console.log("options", options);
    // console.log("value", value);
    // console.log("control", control);
    const filterValue = value ? value?.toLowerCase() : null;

    // Check if value is null and control is 'model'
    // if (value === null) {
    //   // console.log("copyModels", this.copyModels);
    //   return this.mainListData;
    // }
    if (value === null || value === '') {
      return options;
    }

    // console.log("filterValue", filterValue);

    if (filterValue) {
      return options?.filter((option: { [x: string]: string; }) =>
        option['itemName']?.toLowerCase()?.includes(filterValue!.toLowerCase()) || option['templateName']?.toLowerCase()?.includes(filterValue!.toLowerCase())
      );
    }
    else return [];
  }

  ngOnInit(): void {
    this.initializeData()
    if (this.maintenanceServiceForm) {
      const itemName = this.maintenanceServiceForm.get('itemName')
      console.log("itemName111", itemName);

      if (itemName) {
        itemName.valueChanges.subscribe((value) => {
          // console.log("itemName222", value);
          this.mainListData = this.filterOptions(this.copyData, value)
        })

      }

      this.maintenanceServiceForm.valueChanges.pipe(takeUntil(this.destroy$)).subscribe({
        next: () => {
          this.hasChange = true;
        },

      });


    }


    // this.columnConfigs = [
    //   {
    //     columnDef: 'serviceItem',
    //     header: 'Item Name',
    //     cell: (element: MaintenanceSchedule) => `${element.itemName}`,
    //     sortable: true,
    //     filterable: true,
    //     width: '100px',
    //   },
    //   {
    //     columnDef: 'lastPerformedDate',
    //     header: 'Last Performed Date',
    //     cell: (element: MaintenanceSchedule) => `${element.lastPerformedDate}`,
    //     sortable: true,
    //     filterable: true,
    //     width: '100px',
    //   },
    //   {
    //     columnDef: 'lastPerformedKms',
    //     header: 'Last Performed Kms',
    //     cell: (element: MaintenanceSchedule) => `${element.lastPerformedKms}`,
    //     sortable: true,
    //     filterable: true,
    //     width: '100px',
    //   },
    //   {
    //     columnDef: 'frequencyInTime',
    //     header: 'Frequency (in Time)',
    //     cell: (element: MaintenanceSchedule) =>
    //       `${element.frequencyInTime} ${element.frequencyInTime}`,
    //     sortable: true,
    //     filterable: true,
    //     width: '100px',
    //   },
    //   {
    //     columnDef: 'frequencyInKm',
    //     header: 'Frequency (in Km)',
    //     cell: (element: MaintenanceSchedule) => `${element.frequencyInKms}`,
    //     sortable: true,
    //     filterable: true,
    //     width: '100px',
    //   },
    //   {
    //     columnDef: 'nextDueDate',
    //     header: 'Next Due Date',
    //     cell: (element: MaintenanceSchedule) => `${element.nextDueDate}`,
    //     sortable: true,
    //     filterable: true,
    //     width: '100px',
    //   },
    //   {
    //     columnDef: 'nextDueKms',
    //     header: 'Next Due Kms',
    //     cell: (element: MaintenanceSchedule) => `${element.nextDueKms}`,
    //     sortable: true,
    //     filterable: true,
    //     width: '100px',
    //   },
    //   {
    //     columnDef: 'reminderSetting',
    //     header: 'Reminder Setting',
    //     cell: (element: MaintenanceSchedule) => `${element.reminderSetting}`,
    //     sortable: true,
    //     filterable: true,
    //     width: '100px',
    //   },
    //   {
    //     columnDef: 'priorityLevel',
    //     header: 'Priority Level',
    //     cell: (element: MaintenanceSchedule) => `${element.priorityLevel}`,
    //     sortable: true,
    //     filterable: true,
    //     width: '100px',
    //   },
    // ];


  }

  initializeData() {
    forkJoin({
      itemMasterData: firstValueFrom(this.itemMasterService.getAllItemMaster('Active')),
      maintenanceListData: firstValueFrom(this.maintenanceTemplateService.getAllMaintenanceTemplate('Active')),
      scheduleData: firstValueFrom(this.maintenanceScheduleService.getMaintenanceScheduleWithVehicleId(this.data?.vehicle?.id ?? this.data?.element?.selectedVehicle).pipe(takeUntil(this.destroy$))),


    }).subscribe(
      (res) => {
        console.log('res123', res);

        this.itemListData = res.itemMasterData.map(x => ({ ...x, type: 'Item' }));
        this.maintenanceListData = res.maintenanceListData.map(x => ({ ...x, type: 'Template' }));

        if (this?.itemListData && this?.maintenanceListData) {
          this.originalListData = [...this.itemListData, ...this.maintenanceListData];
          this.mainListData = [...this.itemListData, ...this.maintenanceListData]
          if(this.data.action === 'create') {
            this.mainListData = this.mainListData.filter((x) => !res.scheduleData.some((scheduleDataItem: any) => scheduleDataItem.selectedItems[0].itemName === x.id));
          }
          this.copyData = [...this.mainListData];

          console.log("originalListData", this.originalListData);
        }

        if (this.data.action === 'edit') {
          // this.currentactivityObjData = this.maintenanceServiceForm.value
          // if (this.maintenanceServiceForm) {

          //   console.log("originalListData123", this.originalListData);
          //   this.formatDates(this.data?.element?.selectedItems[0]);
          //   this.maintenanceServiceForm?.patchValue(this.data?.element?.selectedItems[0])
          //   console.log("this.maintenanceServiceForm.value", this.maintenanceServiceForm.value);
          //   // this.maintenanceServiceForm.setValue({ 'status': this.data?.element?.status })
          //   this.maintenanceServiceForm.controls['status'].setValue(this.data?.element?.status)
          //   // const itemName = this.maintenanceServiceForm.controls['itemName'].value

          //   // if (itemName) {
          //   if (this?.originalListData) {
          //     const itemValue = this.originalListData?.find((x: any) => x.id === this.data?.element?.selectedItems[0]?.itemName)
          //     console.log("itemName123", itemValue);
          //     this.maintenanceServiceForm.controls['itemName'].setValue(itemValue.itemName || itemValue.templateName)
          //   }
          //   // }
          //   // this.maintenanceServiceForm.disable();
          //   // this.hasChange = false;
          // }
          this.handlePatchdata()
        }
        else if (this.data.action === "view") {
          // this.action = "view"
          // this
          this.maintenanceServiceForm.disable();
          this.handlePatchdata()
          // console.log("data.element", this.data.element.selectedItems[0]);


          // this.maintenanceServiceForm.patchValue({ itemName: itemName.itemName || itemName.templateName })


        } else {

        }
      },
      (error) => {
        console.error('Error initializing data:', error);
      }
    );
  }

  handlePatchdata() {
    if (this.maintenanceServiceForm) {

      console.log("originalListData123", this.originalListData);
      this.formatDates(this.data?.element?.selectedItems[0]);
      this.maintenanceServiceForm?.patchValue(this.data?.element?.selectedItems[0])
      // const itemName = this.maintenanceServiceForm.controls['itemName'].value

      // if (itemName) {
      if (this?.originalListData) {
        const itemValue = this.originalListData?.find((x: any) => x.id === this.data?.element?.selectedItems[0]?.itemName)
        console.log("itemName123", itemValue);
        this.maintenanceServiceForm.controls['itemName'].setValue(itemValue.itemName || itemValue.templateName)
      }
      // }
      // this.hasChange = false;
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next(true);
  }

  async ngAfterViewInit() {
    if (this.data.action === 'create') {

      setTimeout(() => {
        this.firstInput?.nativeElement.focus({ preventScroll: true });
      }, 200);
    }
    // await this.maintenanceScheduleService
    //   .getMaintenanceScheduleWithVehicleId(this.data?.vehicle?.id ?? this.data?.element?.selectedVehicle).pipe(takeUntil(this.destroy$))
    //   .subscribe(async (scheduleData: any) => {


    //     const itemMasterData = await firstValueFrom(this.itemMasterService.getAllItemMaster('Active'));
    //     console.log("this.itemListData", itemMasterData);
    //     this.itemListData = itemMasterData.map(x => ({ ...x, type: 'Item' }));

    //     const maintenanceTemplateData = await firstValueFrom(this.maintenanceTemplateService.getAllMaintenanceTemplate('Active'));
    //     console.log("this.maintenanceListData", maintenanceTemplateData);
    //     this.maintenanceListData = maintenanceTemplateData.map(x => ({ ...x, type: 'Template' }));

    //     if (this?.itemListData && this?.maintenanceListData) {
    //       this.originalListData = [...this.itemListData, ...this.maintenanceListData];
    //       this.mainListData = [...this.itemListData, ...this.maintenanceListData]
    //       this.mainListData = this.mainListData.filter((x) => !scheduleData.some((scheduleDataItem: any) => scheduleDataItem.selectedItems[0].itemName === x.id));
    //       this.copyData = [...this.mainListData];

    //       console.log("originalListData", this.originalListData);
    //     }
    //     // }


    //   })

  }


  formatDates(doc: any) {
    // if()
    if (doc!['lastPerformedDate'] && doc!['lastPerformedDate'] instanceof Timestamp) {
      // if (doc!['lastPerformedDate'] instanceof Timestamp) {
      doc!['lastPerformedDate'] = doc!['lastPerformedDate'].toDate();
      // } else {
      doc!['lastPerformedDate'] = doc!['lastPerformedDate'];
      // }
    }
    if (doc!['nextDueDate'] && doc!['nextDueDate'] instanceof Timestamp) {
      doc!['nextDueDate'] = doc!['nextDueDate'].toDate();
    }
  }
  close(status?: string) {
    // const enterAnimationDuration = '225ms';
    // const exitAnimationDuration = '225ms';
    // const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
    //   width: '350px',
    //   enterAnimationDuration,
    //   exitAnimationDuration,
    //   data: {
    //     title: 'Are you sure?',
    //     message: 'Do you want to discard the changes?',
    //     confirmButtonText: 'Yes',
    //     cancelButtonText: 'No',
    //   },
    // });
    // consfirmDialogRef.afterClosed().subscribe(result => {
    //   if (result) {
    //   }
    this.dialogRef.close(status);
  }


  handleSubmit() {
    // Merge the original data with the updated form values
    // const updatedData = {
    //   ...this.data.maintenanceSerivceData,
    //   ...this.maintenanceServiceForm.value, // Overwrites only the updated fields
    // };
    let newactivityObjData = this.maintenanceServiceForm.value
    // this.maintenanceServiceForm.controls['selectedVehicle'].setValue(this.data.vehicle.id)
    const itemName = this.maintenanceServiceForm.controls['itemName'].value
    const itemValue = this.mainListData.filter((item) => item?.itemName || item?.templateName === itemName)
    this.maintenanceServiceForm.controls['itemName'].setValue(itemValue[0]?.id)
    console.log("Merged data:", this.maintenanceServiceForm.value);
    // this.dialogRef.close(updatedData);


    // const lastPerformedDate = this.maintenanceServiceForm.controls['lastPerformedDate'].value
    // if (moment?.isMoment(lastPerformedDate)) {
    //   this.maintenanceServiceForm.controls['lastPerformedDate'].setValue(lastPerformedDate?.toDate())
    // }

    // console.log("formdata", data);
    this.convertMomentToDate(this.maintenanceServiceForm.value)
    this.convertMomentToDate(newactivityObjData)

    if (this.data.action === 'create') {
      delete this.maintenanceServiceForm.value['status']
      let data = {
        selectedItems: [this.maintenanceServiceForm.value],
        selectedVehicle: this.data.vehicle.id,
        status: this.maintenanceServiceForm.controls['status'].value
      }

      this.create(data)
    } else {
      delete this.maintenanceServiceForm.value['status']
      let data = {
        selectedItems: [this.maintenanceServiceForm.value],
        selectedVehicle: this.data.element.selectedVehicle,
        status: this.maintenanceServiceForm.controls['status'].value
      }
      this.update(newactivityObjData, data)
    }

  }


  update(newactivityObjData: any, formData: any) {
    this.maintenanceScheduleService
      .updateMaintenanceSchedule(this.data.id,
        <any>formData,
        newactivityObjData, this.currentactivityObjData)
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.resetForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
    console.log("formData", formData);
    // console.log("maintenanceServiceForm", this.maintenanceServiceForm.value);

  }

  create(formData: any) {
    console.log("this.itemMasterForm.value", formData);

    this.maintenanceScheduleService
      .createMaintenanceSchedule(
        <any>formData
      )
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.resetForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  resetForm() {
    this.maintenanceServiceForm.reset();
  }
  selectedRenewalDate() {
    let period = this.maintenanceServiceForm.get('frequencyInTimeType')?.value as string;
    let time = this.maintenanceServiceForm.get('frequencyInTime')?.value ?? 1;
    let lastPerformedDate = this.maintenanceServiceForm.get('lastPerformedDate')?.value
    let newDate = moment(lastPerformedDate).add(time, period)
    this.maintenanceServiceForm.get('nextDueDate')?.setValue(newDate.toDate())
  }

  isMoment(value: any): boolean {
    return moment.isMoment(value); // Ensures proper moment detection
  }

  convertMomentToDate(obj: any) {
    if (obj === null || obj === undefined) {
      return;
    }

    if (Array.isArray(obj)) {
      obj.forEach((item, index) => {
        if (this.isMoment(item)) {
          obj[index] = item.toDate();
        } else if (typeof item === 'object') {
          this.convertMomentToDate(item);
        }
      });
    } else if (typeof obj === 'object') {
      Object.keys(obj).forEach((prop) => {
        const value = obj[prop];
        if (this.isMoment(value)) {
          obj[prop] = value.toDate();
        } else if (typeof value === 'object') {
          this.convertMomentToDate(value);
        }
      });
    }
  }

  calculateNextDueKms() {
    let kmValue = Number(this.maintenanceServiceForm.get('frequencyInKm')!.value);
    let lastPerformedKms = Number(this.maintenanceServiceForm.get('lastPerformedKms')!.value);
    let totalNextDueKms = (kmValue ?? 0) + (lastPerformedKms ?? 0);
    this.maintenanceServiceForm.get('nextDueKms')?.setValue(totalNextDueKms)
  }

}