import { Component, Inject } from '@angular/core';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import {
  MatDialogRef,
  MatDialog,
  MAT_DIALOG_DATA,
} from '@angular/material/dialog';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { LocationMasterService } from '../../location-master/location-master.service';
import { EmployeeMasterService } from '../employee-master.service';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import * as moment from 'moment';
import { ValidationService } from 'src/app/shared/services/validation.service';

@Component({
  selector: 'app-employee-master-form',
  templateUrl: './employee-master-form.component.html',
  styleUrls: ['./employee-master-form.component.scss'],
})
export class EmployeeMasterFormComponent {
  action = '';
  showLoader = false;
  formType: string;
  modelData: DocumentData;
  constructor(
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<EmployeeMasterFormComponent>,
    public locationMasterService: LocationMasterService,
    public employeeMasterService: EmployeeMasterService,
    public dialog: MatDialog,
    private validationService: ValidationService,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    console.log("data", data);
  }

  ngOnInit(): void {
    if (this.data && this.data.action) {
      this.action = this.data.action;
    } else {
      this.action = 'create';
    }
    if (this.data && this.data.selectedIndex) {
      this.data.selectedIndex === 0
        ? (this.formType = 'employee')
        : (this.formType = 'driver');
    } else {
      this.formType = 'employee';
    }
    if (this.data && this.data.id) {
      this.employeeMasterService
        .getEmployeeMaster(this.data.id)
        .then((cm: DocumentData | null) => {
          if (!cm) {
            this.toasterService.error('Employee data not found');
            return;
          }
          this.modelData = cm;
          console.log("this.modelData", cm);

          this.formType =
            this.modelData['type'] === 'employee' ? 'employee' : 'driver';
          console.log("this.formType", this.formType);
        });
    }
  }

  getFormData(event: any) {
    console.log('Received data from child data:', event);
    if (event) {
      event.data['type'] = this.formType;
      if (event.action === 'create') {
        this.create(event.data);
      } else if (event.action === 'edit') {
        console.log("event.data", event.data);
        this.update(event.data, event.newactivityObjData, event.currentactivityObjData);
      }
    }
  }

  convertMomentToDate(obj: any) {
    for (const prop in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, prop)) {
        if (moment.isMoment(obj[prop])) { // before: obj[prop] instanceof moment
          obj[prop] = obj[prop].toDate();
        } else if (typeof obj[prop] === 'object' && obj[prop] !== null) {
          this.convertMomentToDate(obj[prop]);
        }
      }
    }
  }

  async create(data: EmployeeMaster | undefined) {
    console.log('data', data);
    this.convertMomentToDate(data);
    const convertedData = this.convertDateToTimeStampDate(data);
    console.log("crete data", data);
    console.log("convertMomentToDate data", convertedData);
    console.log("convertedData", convertedData);

    // if (convertedData!.employeeCode !== null || undefined) {
    //   //check if duplicate employee code exists
    //   // const codeExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   //   'employeeMaster',
    //   //   'employeeCode',
    //   //   formData.employeeCode
    //   // );
    //   // if (codeExists) {
    //   //   this.toasterService.showToasterWithAction(
    //   //     formData.type === 'employee'
    //   //     ? 'Employee Creation Failed: Duplicate Employee Code'
    //   //     : 'Driver Creation Failed: Duplicate Driver Code',
    //   //     'Ok'
    //   //   );
    //   //   return false;
    //   // }

    //  return await this.validationService.checkDuplication(
    //     'employeeMaster',
    //     'employeeCode',
    //     convertedData!.employeeCode
    //   )

    // }

    // //check if duplicate driver licence number exists
    // if (convertedData?.type === 'driver') {
    //   // const codeExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   //   'employeeMaster',
    //   //   'licenceNo',
    //   //   formData.licenceNo
    //   // );
    //   // if (codeExists) {
    //   //   this.toasterService.showToasterWithAction(
    //   //     'Driver Creation Failed: Duplicate Licence Number',
    //   //     'Ok'
    //   //   );
    //   //   return false;
    //   // }

    //  return await this.validationService.checkDuplication(
    //     'employeeMaster',
    //     'employeeCode',
    //     convertedData!.employeeCode
    //   )

    // }


    // if(codeExists){


    return this.employeeMasterService
      .createEmployeeMaster(<EmployeeMaster>convertedData)
      .then((success: any) => {
        this.showLoader = false;
        if (success) {
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
    // }
  }

  convertDateToTimeStampDate(data: EmployeeMaster | undefined) {
    if (!data) {
      return undefined;
    }
    const convertedData: EmployeeMaster = { ...data };
    // if (convertedData.validTill instanceof Timestamp) {
    //   convertedData.validTill = this.convertTimestampToDate(convertedData.validTill);
    // } 

    // // Convert issueDate if present
    if (typeof convertedData.issueDate === 'string') {
      convertedData.issueDate = new Date(convertedData.issueDate);
    }
    if (typeof convertedData.validTill === 'string') {
      convertedData.validTill = new Date(convertedData.validTill);
      console.log(" convertedData.validTill sring", convertedData.validTill);
    }
    if (typeof convertedData.birthDate === 'string') {
      convertedData.birthDate = new Date(convertedData.birthDate);
    }
    if (typeof convertedData.joinDate === 'string') {
      convertedData.joinDate = new Date(convertedData.joinDate);
    }
    return convertedData;
  }


  // private convertTimestampToDate(timestamp: Timestamp): Date {
  //   return timestamp.toDate(); // Convert Firestore Timestamp to Date
  // }

  update(data: EmployeeMaster | undefined, empActivityObjData: any, currentactivityObjData: any) {
    console.log("after event.data", data);
    const convertedData = this.convertDateToTimeStampDate(data);
    this.convertMomentToDate(convertedData);
    this.convertMomentToDate(empActivityObjData);
    console.log("convertedData", convertedData);
    this.employeeMasterService
      .updateEmployeeMaster(this.data.id, <EmployeeMaster>convertedData, empActivityObjData, currentactivityObjData)
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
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
      consfirmDialogRef.afterClosed().subscribe(result => {
        if (result) {
          this.dialogRef.close(status);
        }
      });
    } else {
      this.dialogRef.close(status);
    }
  }

  changeFormType(event: any) {
    this.formType = event.value;
  }


}
