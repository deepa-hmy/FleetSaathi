import { Component, ElementRef, Inject, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Editor, Toolbar } from 'ngx-editor';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { TyreRetreadingService } from '../tyre-retreading.service';
import { MAT_DIALOG_DATA, MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { MatRadioChange } from '@angular/material/radio';
import { EmployeeMasterService } from 'src/app/modules/employee-master/employee-master.service';

@Component({
  selector: 'app-tyre-retreading-form',
  templateUrl: './tyre-retreading-form.component.html',
  styleUrls: ['./tyre-retreading-form.component.scss']
})
export class TyreRetreadingFormComponent {
  getFormData($event: any) {
    throw new Error('Method not implemented.');
  }
  modelData: DocumentData;
  action = '';
  formType: string = 'vehicleOut';

  constructor(
    public dialog: MatDialog,
    public dialogRef: MatDialogRef<TyreRetreadingFormComponent>,
    public toasterService: ToasterService,
    public employeeMasterService: EmployeeMasterService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    if (this.data && this.data.selectedIndex) {
      this.data.selectedIndex == 0
        ? (this.formType = 'vehicleIn')
        : (this.formType = 'vehicleOut');
    } else {
      this.formType = 'vehicleIn';
    }
  }

  ngOnInit(): void {
    console.log("this.data", this.data)
    if (this.data && this.data.action) {
      this.action = this.data.action;
    } else {
      this.action = 'create';
    }
    console.log("this.action", this.action);

    if (this.data && this.data.id) {
      this.employeeMasterService
        .getEmployeeMaster(this.data.id)
        .then((cm: DocumentData | null) => {
          if (!cm) {
            // this.toasterService.error('Vehicle data not found');
            return;
          }
          this.modelData = cm;
          console.log("this.modelData", cm);

          this.formType =
            this.modelData['type'] === 'vehicleOut' ? 'vehicleOut' : 'vehicleIn';
          console.log("this.formType", this.formType);
        });
    }
  }

  changeFormType($event: MatRadioChange) {
    throw new Error('Method not implemented.');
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
      consfirmDialogRef.afterClosed().subscribe(result => {
        if (result) {
          this.dialogRef.close(status);
        }
      });
    } else {
      this.dialogRef.close(status);
    }
  }
}
