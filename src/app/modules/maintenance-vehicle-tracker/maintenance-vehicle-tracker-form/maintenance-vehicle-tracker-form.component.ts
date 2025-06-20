import { Component, Inject } from '@angular/core';
import { DocumentData } from '@angular/fire/firestore';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatRadioChange } from '@angular/material/radio';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { EmployeeMasterService } from '../../employee-master/employee-master.service';

@Component({
  selector: 'app-maintenance-vehicle-tracker-form',
  templateUrl: './maintenance-vehicle-tracker-form.component.html',
  styleUrls: ['./maintenance-vehicle-tracker-form.component.scss']
})

export class MaintenanceVehicleTrackerFormComponent {
  getFormData($event: any) {
    throw new Error('Method not implemented.');
  }
  modelData: DocumentData;
  action = '';
  formType: string = 'vehicleOut';

  constructor(
    public dialog: MatDialog,
    public dialogRef: MatDialogRef<MaintenanceVehicleTrackerFormComponent>,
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
