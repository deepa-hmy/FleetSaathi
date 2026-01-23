import { AfterViewInit, Component, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { AbstractControl, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import * as moment from 'moment';
import { TripScheduleService } from '../trip-schedule.service';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MAT_MOMENT_DATE_ADAPTER_OPTIONS, MomentDateAdapter } from '@angular/material-moment-adapter';
import { MY_FORMATS } from 'src/app/modules/employee-master/employee-master.component';
import { EmptyError } from 'rxjs';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { VehicleRegisterService } from 'src/app/modules/vehicle-register/vehicle-register.service';
import { VehicleTypeMasterService } from 'src/app/modules/vehicle-type-master/vehicle-type-master.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ValidationService } from 'src/app/shared/services/validation.service';


@Component({
  selector: 'app-end-trip-dialog',
  templateUrl: './end-trip-dialog.component.html',
  styleUrls: ['./end-trip-dialog.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class EndTripDialogComponent implements OnInit, AfterViewInit {
  endTripForm: FormGroup;
  endTripReasons = [
    { value: 'Trip Complete', display: 'Trip Complete' },
    { value: 'Terminated', display: 'Terminated' },
    { value: 'Other', display: 'Other' }
  ];
  pauseTripReasons = [
    { value: '1', display: 'Rest Stop' },
    { value: '2', display: 'Unexpected Delay' },
    { value: '3', display: 'Other' }
  ];
  showCustomReason = false;
  today: Date = new Date();
  optionId: string = '';
  optionValue: string = '';
  reasoncontrol: FormControl;
  reasonsData: any;
  allreasonData: any;
  tripCardInfo: any;
  defualtreasonId: any;
  endTripReasonData: any
  vehicleData: any
  odometerReadingControl: FormControl;
  vehicleList: any[] = [];
  tempVehicleList: any[] = [];
  prevOdometerReading: any;
  vehicleId: any;
  form: any;
  vehicleTypeMasterData: any[] = [];
  odometerTitle = 'Trip End Odometer';


  constructor(
    private fb: FormBuilder,
    public dialogRef: MatDialogRef<EndTripDialogComponent>,
    public tripSchedule: TripScheduleService,
    public vehicleService: VehicleRegisterService,
    public vtmService: VehicleTypeMasterService,
    private backendService: BackendService,
    private validationService: ValidationService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    let type = "";
    if (this.data.title === 'Pause Trip') {
      type = "TripPauseReasons";
    } else {
      type = "TripEndReasons";
    }
    this.tripSchedule.getAllReasons().subscribe(res => {
      this.reasonsData = res;
      // console.log("this.reasonsData", this.reasonsData);
      this.reasonsData = this.reasonsData.filter((d: any) => d.type === type);
      // ➕ ADD NEW REASON TYPE FOR TERMINATED (ONLY FOR END TRIP)
      if (this.data.title !== 'Pause Trip') {
        this.reasonsData.push({
          id: 'TERMINATED',     // OR generate unique ID like backend gives
          value: 'TRIP TERMINATED',
          type: 'TripEndReasons'
        });
      }

      this.allreasonData = this.reasonsData;
    })

    this.tripCardInfo = this.data.tripCardInfo;
    this.getVehicles();
    //  console.log('this.tripCardInfo',this.tripCardInfo);

  }
  ngAfterViewInit(): void {

    console.log("data", this.data);

    this.tripSchedule.getAllReasons().subscribe(res => {
      this.endTripReasonData = res;
      // console.log("this.reasonsData", this.reasonsData);
      this.endTripReasonData = this.endTripReasonData.filter((d: any) => d.type === "TripEndReasons");
      // this.endTripForm.patchValue(this.reasonsData);
      if (this.endTripReasonData != undefined && this.data.title === 'End Trip') {
        this.defualtreasonId = this.endTripReasonData.find((value: any) => value?.value === "Trip Complete" && value?.type === "TripEndReasons")
        console.log(" defualtreason", this.defualtreasonId);
        if (this.endTripForm != undefined && this.defualtreasonId != undefined) {
          this.endTripForm.controls['reason'].setValue(this.defualtreasonId?.id);

        }
      }
    })
    // this.reasoncontrol.valueChanges.subscribe(value => {
    //   // console.log(value);
    // });
  }

  ngOnInit(): void {
    if (this.data.title == 'Pause Trip') {
      this.endTripForm = this.fb.group({
        reason: ['', Validators.required],
        pauseDate: [new Date(), [Validators.required, this.customValidator.bind(this)]],
        pauseTime: [moment().format('HH:mm'), Validators.compose([Validators.required])],
        tripEndOdometerReading: ['']
      });
    } else {
      this.endTripForm = this.fb.group({
        reason: ['TRIP COMPLETE', Validators.required],
        endDate: [new Date(), [Validators.required, this.customValidator.bind(this)]],
        endTime: [moment().format('HH:mm'), Validators.compose([Validators.required])],
        tripEndOdometerReading: [this.data.tripCardInfo?.tripEndOdometerReading, [Validators.compose([Validators.required])]],
        // customReason: ''
        terminatedRemark: ['']  //  ⬅️ Add here ONLY
      });
    }
    this.reasoncontrol = this.endTripForm.controls['reason'] as FormControl;

    if (this.endTripForm) {
      const reasonControl = this.endTripForm.get('reason');
      if (reasonControl) {
        reasonControl.valueChanges.subscribe(reason => {
          this.reasonsData = this.filterOptions(this.allreasonData, reason, 'reason');
          console.log("filter  this.allreasonDataList", this.allreasonData);
        });
      }
    }
    // this.reasoncontrol = this.endTripForm.get('reason') as FormControl;
    this.odometerReadingControl = this.endTripForm.controls['tripEndOdometerReading'] as FormControl;


    let type = "";
    if (this.data.title === 'Pause Trip') {
      this.data.reasonLabel = 'Reason for Pause trip';
      type = "TripPauseReasons";
    } else {
      this.data.title = 'End Trip';
      this.data.reasonLabel = 'Reason for Ending Trip';
      type = "TripEndReasons";


    }
    this.vehicleId = this.data.tripCardInfo?.vehicleId;
    console.log('vehicleNo', this.vehicleId);
    // ⬇️ MOVE THIS HERE — INSIDE ngOnInit ONLY
    this.endTripForm.get('reason')?.valueChanges.subscribe(val => {
      const control = this.endTripForm.get('terminatedRemark');
      if (!control) return;

      if (val === 'TRIP TERMINATED') {
        control.setValidators([Validators.required]);
      } else {
        control.clearValidators();
        control.setValue('');
      }
      control.updateValueAndValidity();
    });
  }

  filterOptions(options: any[], value: string, control: string): any[] {
    const filterValue = value ? value?.toLowerCase() : null;
    if (value === null || value === '') {
      return options;
    }
    if (control === 'reason') {
      return options.filter((option: { [x: string]: string; }) =>
        option['value']?.toLowerCase()?.includes(filterValue!.toLowerCase())
      );
    }
    else return [];
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  async onConfirm() {
    console.log(this.endTripForm.valid)
    // console.log("after",endDateControl?.validator);
    // console.log(endDateControl?.errors);
    // console.log(this.tripScheduleForm.get('endDate')?.value);
    // console.log('invalid controls', invalid);
    if (this.endTripForm.valid) {
      // console.log("this.");

      let result: any;

      if (this.data.title === 'Pause Trip') {
        result = {
          pauseDate: this.endTripForm.value.pauseDate,
          pauseTime: this.endTripForm.value.pauseTime,
          pauseReason: this.endTripForm.value.reason,
          tripStatus: 'pauseTrip'
        }
        console.log("Result....", result);
        this.dialogRef.close(result);
      }
      else {
          // ✅ 1. Set CURRENT TIME *before* creating the result object
          let endTimeValue = this.endTripForm.value.endTime;

          if (this.endTripForm.value.reason === "TRIP TERMINATED") {
            endTimeValue = moment().format("HH:mm");
            this.endTripForm.patchValue({ endTime: endTimeValue });
            console.log("Termination time set to:", endTimeValue);
          }

          // ✅ 2. NOW create the result using updated endTime
          result = {
            endDate: this.endTripForm.value.endDate,
            endTime: endTimeValue,   // <-- NEW CORRECT VALUE
            endReason: this.endTripForm.value.reason,
            tripEndOdometerReading: this.endTripForm.value.tripEndOdometerReading,
            odometerReading: this.endTripForm.value.tripEndOdometerReading
          };

          // Trip status
          if (this.endTripForm.value.reason === "TRIP TERMINATED") {
            result.tripStatus = "tripTerminated";
            result.terminatedRemark = this.endTripForm.value.terminatedRemark;
          } else if (this.endTripForm.value.reason === "TRIP COMPLETE") {
            result.tripStatus = "tripCompleted";
          } else if (this.endTripForm.value.reason === "OTHER") {
            result.tripStatus = "other";
          }

          // Add remark ONLY for terminated
          if (this.endTripForm.value.reason === "TRIP TERMINATED") {
            result.terminatedRemark = this.endTripForm.value.terminatedRemark;
          }



        console.log("result", result);

        await this.vehicleService.getVehicleMaster(this.tripCardInfo.vehicleId).then((data) => {
          this.vehicleData = data
        })
        const oldVehicleData = JSON.parse(JSON.stringify(this.vehicleData));

        console.log("vehicle data", this.vehicleData);
        // this.vehicleData.vehicleStatus = "Idle"; // Now this update won’t affect oldVehicleData

        // console.log("old vehicle data", oldVehicleData);
        // console.log("new vehicle data", this.vehicleData);     


        //  await   this.vehicleService
        //       .updateVehicleMaster(this.tripCardInfo.vehicleId, <VehicleMaster>this.vehicleData, this.vehicleData, oldVehicleData)
       //update vehicle current trip and driver id
        let updateData = this.data.title === 'Pause Trip' ? { 'vehicleStatus': 'Idle'}
        : { 'vehicleStatus': 'Idle','currentTripId': null,'currentDriverId': null  };
        await this.backendService.updateSpecificKeyDocument('vehicleMaster', this.tripCardInfo.vehicleId, updateData)
          .then(() => {
            // this.showLoader = false;
            // if (success) {
            // this.resetvehicleForm();
            console.log("vehicle status updated");

            // this.dialogRef.close();
            // }
          })
          .catch(() => {
            // this.showLoader = false;
          });
        if (this.data.title !== 'Pause Trip') {
          let updateDriverData = {
            'currentTripId': null,
            'currentVehicleId': null
          };
          await this.backendService.updateSpecificKeyDocument('employeeMaster', this.tripCardInfo.driverId, updateDriverData)
            .then(() => {
              console.log("Driver status updated");
            })
            .catch(() => {
              console.log("Error occured while update driver data ");
            });
        }
        // on close send the result data to update the end trip 
        this.dialogRef.close(result);
      };
    }
  }

  // onReasonChange(reason: string): void {
  //   this.showCustomReason = reason === 'Other';
  //   if (!this.showCustomReason) {
  //     this.endTripForm.get('customReason')?.setValue('');
  //   }
  // }

  dateValidator() {
    return (control: { value: any; }) => {
      const date = new Date(control.value);
      return isNaN(date.getTime()) ? { 'invalidDate': true } : null;
    };
  }



  customValidator(control: FormGroup): { [key: string]: boolean } | null {
    // console.log(control.value);
    if (this.data.title === 'Pause Trip') {

      const pauseDate = new Date(control.value);
      const startDate = new Date(this.tripCardInfo.startDate);

      if (!startDate || !pauseDate) {
        return null; // or handle accordingly
      }
      if (pauseDate <= startDate) {
        return { isValid: true }; // Pause Date must be after Start Date
      }
      if (isNaN(pauseDate.getTime())) {
        return { invalidDate: true }; // Invalid date format
      }
    }
    else {

      const endDate = new Date(control.value);
      const startDate = new Date(this.tripCardInfo.startDate);
      const resumeDate = new Date(this.tripCardInfo.resumeDate);

      if ((!startDate || !endDate)) {
        return null; // // end trip after start 
      }
      // if ((!startDate || !endDate || !resumeDate) && this.tripCardInfo.status===3 ) {
      //   return null; // end trip at the pause stage
      // }

      if ((endDate <= startDate)) {
        return { isValid: true }; // Pause Date must be after Start Date
      }
      if (resumeDate) {
        if ((endDate <= resumeDate)) {
          return { isValid: true }; // Pause Date must be after Start Date
        }

      }
      if (isNaN(endDate.getTime())) {
        return { invalidDate: true }; // Invalid date format
      }

    }


    return null; // No errors
  }

  close(status?: string) {
    this.dialogRef.close(status);
  }

  getVehicles() {
    this.vtmService.getAllVehicleTypeMaster().subscribe((data1: any) => {
      this.vehicleService
        .getAllVehicleMaster()
        .subscribe(async (data2: any) => {
          this.vehicleTypeMasterData = data1;
          if (!data2) {
            this.vehicleList = [];
            this.tempVehicleList = [];
            return;
          }
          if (this.form && this.form?.formType === 'vehicle') {
            const matchRecord = data2.find(
              (item: any) => item.id === this.form?.vehicleValue
            );
            if (matchRecord && matchRecord.odometerReading) {
              this.prevOdometerReading = matchRecord.odometerReading;
            }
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

  checkInvalidCategory(value: any, data: any) {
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

  //   customValidator(control:any) {
  //     if (!this.tripCardInfo) { return { 'invalidDate': true }; }

  //     const pauseDate = new Date(control.value);     
  //     // const pauseDate = new Date(this.endTripForm.value.pauseDate);
  //     const startDate = new Date(this.tripCardInfo.startDate);

  //     // Validate if pauseDate is before startDate
  //     const isValid = pauseDate >= startDate;

  //     console.log('pausedate is valid:', isValid);

  //     // Return the validation result
  //     return isValid ? null : { 'isValid': true };
  // }


}
