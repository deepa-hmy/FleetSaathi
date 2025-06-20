// import { Component, Input, SimpleChanges } from '@angular/core';
// import { OdometerService } from '../../services/odometer.service';
// import { FormControl } from '@angular/forms';
// import * as moment from 'moment';

// @Component({
//   selector: 'app-odometer',
//   templateUrl: './odometer.component.html',
//   styleUrls: ['./odometer.component.scss']
// })
// export class OdometerComponent {

//   @Input() control: FormControl;
//   @Input() vehicleList : any ;
//   @Input() form : any ;
//   @Input() fuelDate : any ;
//   @Input() vehicleNo : any ;
//   lastOdometerreading : any  

//   constructor(private odometerService:OdometerService){}
//   errorMessage : any;
//   ngOnChanges(changes: SimpleChanges) {    
//     if (
//       changes &&
//       changes['vehicleList'] && changes['form'] && changes['fuelDate'] &&
//       changes['vehicleNo'] && changes['control'] && changes['control'].currentValue
//     ) {
//       this.control = changes['control'].currentValue;
//       console.log("vehicleNo",this.vehicleNo);
//       console.log("fuelDate",this.fuelDate);
//       console.log("vehicleList",this.vehicleList);

//     }
//   }

//   getOdometerReading() {    
//     const matchItem = this.vehicleList.find((item:any) =>
//       this.form?.formType === 'vehicle'
//         ? item.id === this.form?.vehicleValue
//         : item.id === this.vehicleNo
//     );    
//     this.lastOdometerreading = matchItem?.odometerReading;
//     // if(this.lastOdometerreading)
//     // {
//     //   this.odometerService.getLastOdmeterDate(this.lastOdometerreading,matchItem.id).then((date)=>{
//     //     console.log("date",date);


//     //   })
//     // }
//     return matchItem?.odometerReading
//       ? `Last odometer reading: ${matchItem?.odometerReading}`
//       : '';
//   }

//    checkOdometerReading(event: any) {
//     let odometerValue = event.target.value;
//     // let date = this.fuelDate;
//     let date = moment.isMoment(this.fuelDate) ? this.fuelDate.toDate() : this.fuelDate;
//     let vehicleId = this.vehicleNo;
//      this.odometerService.checkOdoMeterValue(odometerValue, date, vehicleId, this.lastOdometerreading).then((success)=>{
//       console.log("sucess");

//        if(success != true)
//        {
//         this.errorMessage = success;
//          console.log("data",success);
//          this.control.reset(); // Resets to the initial value or null if no initial value is set
//        }
//        else
//        {
//          this.errorMessage = null;
//        }
//      })

//   }

// }
import { AfterViewInit, Component, EventEmitter, Input, OnInit, Output, SimpleChanges } from '@angular/core';
import { OdometerService } from '../../services/odometer.service';
import { FormControl } from '@angular/forms';
import * as moment from 'moment';
import { BackendService } from '../../services/backend.service';
import { Timestamp, where } from '@angular/fire/firestore';
import { MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { CommonComponent } from '../common/common.component';
import { ToasterService } from '../../services/toaster.service';

@Component({
  selector: 'app-odometer',
  templateUrl: './odometer.component.html',
  styleUrls: ['./odometer.component.scss']
})
export class OdometerComponent {

  @Input() control: FormControl;
  @Input() vehicleList: any;
  @Input() form: any;
  @Input() fuelDate: any;
  @Input() vehicleNo: any;
  @Input() isOdometerMatch: boolean = false;
  lastOdometerreading: any
  @Input() Title: any;

  @Input() requiredLabel: boolean = true;

  @Output() odometerValue = new EventEmitter<any>();
  sortedActivityOdometerData: any = [];


  constructor(private odometerService: OdometerService, private backendService: BackendService, private dailog: MatDialog, private dailogRef: MatDialogRef<CommonComponent>, private toasterService: ToasterService) {
  }

  errorMessage: any;
  ngOnChanges(changes: SimpleChanges) {
    if (!this.Title) {
      this.Title = "Odometer Reading (Kms)";
    }
    if (
      changes &&
      changes['vehicleList'] && changes['form'] && changes['fuelDate'] &&
      changes['vehicleNo'] && changes['isOdometerMatch'] && changes['control'] && changes['control'].currentValue
    ) {
      this.control = changes['control'].currentValue;
      console.log("vehicleNo", this.vehicleNo);
      console.log("fuelDate", this.fuelDate);
      console.log("vehicleList", this.vehicleList);
      console.log("isOdometerMatch", this.isOdometerMatch);

    }
    if (changes && changes['vehicleNo'] && changes['vehicleNo'].currentValue) {
      this.vehicleNo = this.vehicleNo;
      console.log("vehicleList vehicleNo", this.vehicleNo);
      if (this?.vehicleNo) {
        const queries = [where("vehicle", "==", this.vehicleNo)];
        this.backendService.getCollection('vehicleOdometerTracking', queries).subscribe((data) => {
          const activityOdometerData = data[0]?.['activity'] || [];

          this.sortedActivityOdometerData = [...activityOdometerData].sort((a: any, b: any) => {
            return b.odometerReading - a.odometerReading; // Sort descending by date
          });

          // console.log("activityOdometerData sorted data", this.sortedActivityOdometerData);
        });
      }
    }
  }


  ngOnInit() {
    console.log('OdometerComponent loaded', this.vehicleList, this.fuelDate);
  }









  getOdometerReading() {

    if (this.isOdometerMatch) {
      const secondLatestEntry = this.sortedActivityOdometerData[1]; // Get the second latest entry
      // console.log("secondLatestEntry", secondLatestEntry);
      this.lastOdometerreading = secondLatestEntry?.odometerReading;
      // console.log("lastOdometerreading", this.lastOdometerreading);
      // if(this.lastOdometerreading)
      // {
      //   this.odometerService.getLastOdmeterDate(this.lastOdometerreading,matchItem.id).then((date)=>{
      //     console.log("date",date);


      //   })
      // }
      return secondLatestEntry?.odometerReading
        ? `Last odometer reading: ${secondLatestEntry?.odometerReading}`
        : '';
    }
    else {
      const matchItem = this.vehicleList?.find((item: any) =>
        this.form?.formType === 'vehicle'
          ? item.id === this.form?.vehicleValue
          : item.id === this.vehicleNo
      );
      this.lastOdometerreading = matchItem?.odometerReading;
      // if(this.lastOdometerreading)
      // {
      //   this.odometerService.getLastOdmeterDate(this.lastOdometerreading,matchItem.id).then((date)=>{
      //     console.log("date",date);


      //   })
      // }
      return matchItem?.odometerReading
        ? `Last odometer reading: ${matchItem?.odometerReading}`
        : '';
    }
  }

  getOdometer(value: any) {
    this.odometerValue.emit(value)
  }

  checkOdometerReading(event: any) {
    let odometerValue = event.target.value;
    // let date = this.fuelDate;
    console.log("this.fuelDate", this.fuelDate);

    // if (moment?.isMoment(this?.fuelDate)) {
    //   // Set the current time
    //   const now = moment();
    //   this.fuelDate.set({ 
    //     hour: now.hour(), 
    //     minute: now.minute(), 
    //     second: now.second() 
    //   });
    // }

    let date = moment.isMoment(this.fuelDate) ? this.fuelDate.toDate() : this.fuelDate;
    date = new Date(((date instanceof Timestamp ? date.toDate() : date) ?? new Date()).setHours(0, 0, 0, 0));
    console.log("this.fuelDate after format", date);

    let vehicleId = this.vehicleNo;
    // if (this.isOdometerMatch) {
    this.odometerService.checkOdoMeterValue(odometerValue, date, vehicleId, this.lastOdometerreading, this.isOdometerMatch).then((success) => {
      console.log("sucess", success);

      if (success != true) {
        this.errorMessage = success;
        console.log("data", success);
        this.control.reset(); // Resets to the initial value or null if no initial value is set
      }
      else {
        this.errorMessage = null;
      }
    })
    // }
    // else {
    //   this.odometerService.checkOdoMeterValue(odometerValue, date, vehicleId, this.lastOdometerreading,this.isOdometerMatch).then((success) => {
    //     console.log("sucess");

    //     if (success != true) {
    //       this.errorMessage = success;
    //       console.log("data", success);
    //       this.control.reset(); // Resets to the initial value or null if no initial value is set
    //     }
    //     else {
    //       this.errorMessage = null;
    //     }
    //   })
    // }

  }



  showVehRunnHistory(): void {
    console.log('fuelDate', this.fuelDate);
    console.log('vehicleNo', this.vehicleNo);

    if (moment.isMoment(this.fuelDate)) {
      this.fuelDate = this.fuelDate.toDate();
    }

    if (!this.fuelDate || !this.vehicleNo) {
      this.toasterService.showToasterWithAction(
        'Please select date and vehicle Number',
        'Ok'
      );
      return;
    }

    let vehicleName = this.vehicleList.find((x: any) => x.id == this.vehicleNo)

    const dialogConfig = new MatDialogConfig();
    dialogConfig.enterAnimationDuration = '200ms';
    dialogConfig.exitAnimationDuration = '300ms';
    dialogConfig.width = '60wh';
    dialogConfig.height = '70vh';
    dialogConfig.maxWidth = '60wh';
    dialogConfig.maxHeight = '70vh';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      type: 'odoMeterHistory',
      date: new Date(this?.fuelDate?.setHours(0, 0, 0, 0)),
      vehicleId: this.vehicleNo,
      odometerData: this.sortedActivityOdometerData,
      vehicleName: vehicleName.numberPlate,
    };
    const dailogRef = this.dailog.open(CommonComponent, dialogConfig);
    dailogRef.afterClosed().subscribe((result) => {
      console.log('Dialog result: value', result);
    })
  }












}