import { Component, ElementRef, Inject, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { Editor, Toolbar } from 'ngx-editor';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { RotationSchedulerService } from '../rotation-scheduler.service';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { TyreRotationScheduler } from 'src/app/shared/interfaces/tyre/tyre-rotation-scheduler';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import * as moment from 'moment';
import { isString } from 'lodash';

@Component({
  selector: 'app-tyre-rotation-scheduler-form',
  templateUrl: './tyre-rotation-scheduler-form.component.html',
  styleUrls: ['./tyre-rotation-scheduler-form.component.scss']
})
export class TyreRotationSchedulerFormComponent {

  action: string;
  showLoader = false;
  tyreRotationSchedulerForm: FormGroup;
  editor: Editor;
  html: '';
  toolbar: Toolbar = [
    // default value
    ['bold', 'italic'],
    ['underline', 'strike'],
    ['code', 'blockquote'],
    ['ordered_list', 'bullet_list'],
    [{ heading: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] }],
    ['link', 'image'],
    ['text_color', 'background_color'],
    ['align_left', 'align_center', 'align_right', 'align_justify'],
    ['horizontal_rule', 'format_clear'],
  ];

  hasChange: boolean;
  duplicateSizeCode = false;
  vehicleMaster: VehicleMaster[];
  today = new Date();
  filteredVehicle: VehicleMaster[];


  @ViewChild('autoInput1') autoInput1: ElementRef;

  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<TyreRotationSchedulerFormComponent>,
    public dialog: MatDialog,
    public rotationSchedulerService: RotationSchedulerService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.action = 'create';
    this.hasChange = false;
    //Create form based on VehicleTypeMaster interface
    this.tyreRotationSchedulerForm = this.fb.group({
      vehicle: ['', Validators.compose([Validators.required])],
      rotationInterval: [0, Validators.compose([Validators.required, Validators.min(1)])],
      rotationIntervalPeriod: [0, [Validators.required,]],
      // rotationIntervalPeriodType: ['days', [Validators.required]],
      rotationIntervalPeriodType: [''],
      status: ['Active', Validators.compose([])],
      lastRotationDate: [new Date(), Validators.compose([Validators.required])]
    });
  }

  // ngOnInit(): void {
  //   this.editor = new Editor();
  //   if (this.data.action === 'edit') {
  //     this.action = 'edit';
  //     this.rotationSchedulerService
  //       .getTyreRotationScheduler(this.data.id)
  //       .then((tyreRotationScheduler: DocumentData | null) => {
  //         if (!tyreRotationScheduler) {
  //           this.toasterService.error('Tyre Rotation Scheduler not found');
  //         }
  //         // this.formatDates(tyreRotationScheduler);
  //         this.tyreRotationSchedulerForm.patchValue(tyreRotationScheduler as any);
  //         // this.tyreRotationSchedulerForm.patchValue({
  //         //   ...tyreRotationScheduler,
  //         //   lastRotationDate: this.normalizeDate(
  //         //     tyreRotationScheduler.lastRotationDate
  //         //   )
  //         // });

  //         this.hasChange = false;
  //       });
  //   } else if (this.data.action === 'view') {
  //     this.action = 'view';
  //     this.rotationSchedulerService
  //       .getTyreRotationScheduler(this.data.id)
  //       .then((tyreRotationScheduler: DocumentData | null) => {
  //         if (!tyreRotationScheduler) {
  //           this.toasterService.error('Tyre Rotation Scheduler not found');
  //         }
  //         // this.formatDates(tyreRotationScheduler);
  //         this.tyreRotationSchedulerForm.patchValue(tyreRotationScheduler as any);
  //         // this.tyreRotationSchedulerForm.patchValue(
  //         //   this.formatDates(tyreRotationScheduler)
  //         // );
  //         this.tyreRotationSchedulerForm.disable();
  //         this.hasChange = false;
  //       });
  //   }

  //   this.vehicleMaster = this.data.vehicleMaster;
  //   this.filteredVehicle = this.vehicleMaster;
  // }
  //======
  ngOnInit(): void {
    this.editor = new Editor();

    this.vehicleMaster = this.data.vehicleMaster;
    this.filteredVehicle = this.vehicleMaster;

    if (this.data.action === 'edit' || this.data.action === 'view') {
      this.action = this.data.action;

      this.rotationSchedulerService
        .getTyreRotationScheduler(this.data.id)
        .then((tyreRotationScheduler: DocumentData | null) => {
          if (!tyreRotationScheduler) {
            this.toasterService.error('Tyre Rotation Scheduler not found');
            return;
          }

          // 🔴 IMPORTANT: Normalize date before patchValue
          const formData = {
            ...tyreRotationScheduler,
            lastRotationDate: this.normalizeDate(
              tyreRotationScheduler['lastRotationDate']
            ),
          };

          this.tyreRotationSchedulerForm.patchValue(formData);

          // View mode → disable form AFTER patching
          if (this.action === 'view') {
            this.tyreRotationSchedulerForm.disable();
          }

          this.hasChange = false;
        })
        .catch((error) => {
          console.error(error);
          this.toasterService.error('Failed to load Tyre Rotation Scheduler');
        });
    }
  }

  normalizeDate(date: any): Date | null {
    if (!date) return null;

    // Firestore Timestamp
    if (date.seconds) {
      return new Date(date.seconds * 1000);
    }

    // ISO string / normal date
    return new Date(date);
  }


  ngOnDestroy(): void {
    this.editor.destroy();
  }

  ngAfterViewInit() {
    this.tyreRotationSchedulerForm.valueChanges.subscribe(value => {
      // this.hasChange = Object.keys(initialValue).some(key => this.form.value[key] !=
      //                   initialValue[key])
      this.hasChange = true;
    });
  }

  submitTyreRotationScheduler() {



    // if (moment(lastRotationDate)) {
    //   this.tyreRotationSchedulerForm.controls['lastRotationDate'].setValue(this.tyreRotationSchedulerForm.controls['lastRotationDate'].value.toDate())
    // }
    // else {
    //   this.tyreRotationSchedulerForm.controls['lastRotationDate'].setValue(this.tyreRotationSchedulerForm.controls['lastRotationDate'].value)
    // }

    this.showLoader = true;
    if (this.action === 'create') {
      let lastRotationDate = this.tyreRotationSchedulerForm.controls['lastRotationDate'].value

      // if (moment.isMoment(lastRotationDate.value)) {
      // }
      const date = new Date(lastRotationDate)
      this.tyreRotationSchedulerForm.controls['lastRotationDate'].setValue(date)

      // console.log("moment(lastRotationDate)",(Timestamp.fromDate(date)));
      console.log("date", date);
      console.log("lastRotationDate", (Timestamp.fromDate(date)));
      this.createTyreRotationScheduler();
    } else if (this.action === 'edit') {
      this.updateTyreRotationScheduler();
    }
  }


  formatDates(dataString: any) {

    const data = dataString.lastRotationDate

    console.log("Raw data in formatDate:", data);
    return dataString;
    // if (data && typeof data.toDate === 'function') {
    //   // Firebase Timestamp
    //   return data; // Returning the Timestamp itself as it's already formatted
    // }

    // if (data && data.seconds) {
    //   // Plain object with 'seconds' and 'nanoseconds'
    //   return new Timestamp(data.seconds, data.nanoseconds); // Re-create Timestamp
    // }

    // if (typeof data === 'string' || data instanceof Date) {
    //   // String or Date object
    //   const date = typeof data === 'string' ? new Date(data) : data;
    //   const timestamp = Timestamp.fromDate(date); // Convert back to Timestamp
    //   return timestamp;
    // }
    // else {
    //   // if (data && typeof data.toDate === 'function') {
    //   // Convert the Timestamp to a Date object
    //   // const date = data.toDate();
    //   // Format the Date object to 'YYYY-MM-DD' format
    //   // const formattedDate = date.toISOString();
    //   const formattedDate = this.jsonToTimestamp(data);
    //   return formattedDate;
    // }
    // return;
  }
  // formatDates(dataString: any) {
  //   if (!dataString) return dataString;

  //   const data = dataString.lastRotationDate;

  //   let normalizedDate: Date;

  //   // Firestore Timestamp
  //   if (data instanceof Timestamp) {
  //     normalizedDate = data.toDate();
  //   }
  //   // Plain object {seconds, nanoseconds}
  //   else if (data?.seconds) {
  //     normalizedDate = new Date(data.seconds * 1000);
  //   }
  //   // JS Date
  //   else if (data instanceof Date) {
  //     normalizedDate = data;
  //   }
  //   // String or fallback
  //   else {
  //     normalizedDate = new Date(data);
  //   }

  //   if (isNaN(normalizedDate.getTime())) {
  //     console.warn('Invalid date found, using today instead');
  //     normalizedDate = new Date();
  //   }

  //   return {
  //     ...dataString,
  //     lastRotationDate: normalizedDate
  //   };
  // }

  jsonToTimestamp(data: { seconds: number, nanoseconds: number }): Timestamp {
    return new Timestamp(data.seconds, data.nanoseconds);
  }

  // createTyreRotationScheduler() {
  //   this.showLoader = true;
  //   this.showLoader = true;

  //   
  //   const payload: TyreRotationScheduler = {
  //     ...this.tyreRotationSchedulerForm.value,
  //     rotationInterval: Number(this.tyreRotationSchedulerForm.value.rotationInterval),
  //   };
  //   this.rotationSchedulerService
  //     .createTyreRotationScheduler(<TyreRotationScheduler>this.tyreRotationSchedulerForm.value)
  //     .then(success => {
  //       this.showLoader = false;
  //       if (success) {
  //         this.resettyreRotationSchedulerForm();
  //         this.dialogRef.close();
  //       }
  //     })
  //     .catch(() => {
  //       this.showLoader = false;
  //     });
  // }
  //=======

  createTyreRotationScheduler() {
    this.showLoader = true;

    const payload: TyreRotationScheduler = {
      ...this.tyreRotationSchedulerForm.value,
      rotationInterval: Number(
        this.tyreRotationSchedulerForm.value.rotationInterval
      ),
      createdAt: new Date()
    };

    this.rotationSchedulerService
      .createTyreRotationScheduler(payload)
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.resettyreRotationSchedulerForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }


  updateTyreRotationScheduler() {
    // this.showLoader = true;
    this.rotationSchedulerService
      .updateTyreRotationScheduler(this.data.id, <TyreRotationScheduler>this.tyreRotationSchedulerForm.value)
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.resettyreRotationSchedulerForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  resettyreRotationSchedulerForm() {
    this.tyreRotationSchedulerForm.reset();
  }

  onKeyPress(event: any) {
    const input = event.target;
    const value = input.value + event.key;
    const pattern = /^\d+(\.\d{0,2})?$/;
    if (!pattern.test(value)) {
      event.preventDefault();
    }
  }

  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
  }

  onOptionSelected(
    event: MatAutocompleteSelectedEvent,
    controlName: string
  ): void {
    const tempValue = event.option.value;
    if (controlName === 'vehicle') {
      const vehicle = this.vehicleMaster.find((x: any) => x.id == tempValue)?.numberPlate;
      this.tyreRotationSchedulerForm.patchValue({ vehicle: vehicle });
    }
  }

  public filterTyreVehicle(event: any) {
    const filterValue = event.target.value.toLowerCase();
    this.filteredVehicle =
      filterValue ?
        this.vehicleMaster.filter(option => option.id.toLowerCase().includes(filterValue)) : this.vehicleMaster
  }

  close(status?: string) {
    if (this.hasChange) {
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
        console.log(`Dialog result: ${result}`);
        if (result) {
          this.dialogRef.close(status);
        }
      });
    } else {
      this.dialogRef.close(status);
    }
  }


  OpenActivityLog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string,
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
      action: 'EntryPage',
      DocId: this.data.id,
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
}
