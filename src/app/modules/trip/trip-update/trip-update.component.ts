import { Component, Inject, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import * as moment from 'moment';
import {
  MomentDateAdapter,
  MAT_MOMENT_DATE_ADAPTER_OPTIONS,
} from '@angular/material-moment-adapter';
import {
  MAT_DATE_LOCALE,
  MAT_DATE_FORMATS,
  DateAdapter,
} from '@angular/material/core';
import { MY_FORMATS } from '../../employee-master/employee-master.component';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';

@Component({
  selector: 'app-trip-update',
  templateUrl: './trip-update.component.html',
  styleUrls: ['./trip-update.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class TripUpdateComponent implements OnInit {
  startTripForm!: FormGroup;
  today: Date = new Date();
  fiftyYearsAgo: Date = new Date(new Date().setFullYear(this.today.getFullYear() - 50));
  vehicleList: any[] = [];
  vehicleId: any;
  odometerReadingControl: FormControl;
  vehicleTypeMasterData: any[] = [];
  tempVehicleList: any[] = [];
  form: any;
  prevOdometerReading: any;
  tripCardInfo: any;
  vehicleData: import("@angular/fire/firestore").DocumentData | null;
  odometerTitle ='Trip Start Odometer';

  constructor(private fb: FormBuilder,
    public dialogRef: MatDialogRef<TripUpdateComponent>,
    // public vehicleService: VehicleRegisterService,
    public vtmService: VehicleTypeMasterService,
    public vehicleRegisterService: VehicleRegisterService,
    @Inject(MAT_DIALOG_DATA) public data: any,
  ) {
    this.tripCardInfo = this.data.tripCardInfo;
    console.log("trip Data", this.data.vehicleNo);
    this.getVehicles();
  }

  ngOnInit(): void {
    if (this.data.title == 'Resume Trip') {
      this.startTripForm = this.fb.group({
        startDate: [new Date(), [Validators.required, this.customValidator.bind(this)]],
        startTime: [moment().format('HH:mm'), Validators.compose([Validators.required])],
        tripStartOdometerReading: [this.data.tripCardInfo?.tripStartOdometerReading, [Validators.compose([Validators.required])]]

      });
    } else {
      this.startTripForm = this.fb.group({
        startDate: [new Date(), [Validators.required]],
        startTime: [moment().format('HH:mm'), Validators.compose([Validators.required])],
        tripStartOdometerReading: ['', [Validators.compose([Validators.required])]]
      });
    }

    this.odometerReadingControl = this.startTripForm.controls['tripStartOdometerReading'] as FormControl;

    if (this.data.title === "Resume Trip") {
      this.vehicleId = this.data.tripCardInfo.vehicleId;
    } else {
      this.vehicleId = this.data.vehicleNo;
    }


    // console.log("vehicleNo",this.vehicleNo);
  }

  dateValidator() {
    return (control: { value: any; }) => {
      const date = new Date(control.value);
      return isNaN(date.getTime()) ? { 'invalidDate': true } : null;
    };
  }




  customValidator(control: AbstractControl): { [key: string]: boolean } | null {
    const resumeDate = control.value;
    // const resumeTime = this.endTripForm.get('startTime')?.value;    
    const pauseDate = new Date(this.tripCardInfo.pauseDate);
    // const [hours, minutes] = resumeTime.split(':').map(Number); 
    // resumeDate.setHours(hours, minutes);
    if (!pauseDate || !resumeDate) {
      return null; // or handle accordingly
    }
    if (pauseDate >= resumeDate) {
      return { isValid: true }; // Pause Date must be after Start Date
    }
    if (isNaN(resumeDate.getTime())) {
      return { invalidDate: true }; // Invalid date format
    }




    return null; // No errors
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  async onConfirm() {


    if (this.startTripForm.valid) {
      // Handle the confirmation logic
      const formData = this.startTripForm.value;

      await this.vehicleRegisterService.getVehicleMaster(this.vehicleId).then((data) => {
        this.vehicleData = data
      })
      const oldVehicleData = JSON.parse(JSON.stringify(this.vehicleData));
      this.vehicleData!['vehicleStatus'] = "onTrip";
      // console.log('Form Data:', formData);
      // console.log('vehicle Data:', this.vehicleData);
      // console.log('vehicle Data:', this.vehicleData);
      // console.log("old vehicle data", oldVehicleData);
      // console.log("new vehicle data", this.vehicleData);


      this.vehicleRegisterService
        .updateVehicleMaster(this.vehicleId, <VehicleMaster>this.vehicleData, this.vehicleData, oldVehicleData)
        .then(success => {
          // this.showLoader = false;
          if (success) {
            // this.resetvehicleForm();
            console.log("vehicle status updated");
            // this.dialogRef.close(result);
            this.dialogRef.close(formData);

            // this.dialogRef.close();
          }
        })
        .catch(() => {
          // this.showLoader = false;
        });
    }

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

  
  close(status?: string) {
    this.dialogRef.close(status);  
  }
}