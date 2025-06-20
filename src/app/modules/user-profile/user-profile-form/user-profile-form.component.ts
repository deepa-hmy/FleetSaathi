//Common Imports
import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  Inject,
  OnDestroy,
  OnInit,
  inject,
} from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormControl,
  FormGroup,
  Validators,
} from '@angular/forms';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { Editor, Toolbar } from 'ngx-editor';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogRef,
} from '@angular/material/dialog';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { DocumentData } from '@angular/fire/firestore';

import {
  MomentDateAdapter,
  MAT_MOMENT_DATE_ADAPTER_OPTIONS,
} from '@angular/material-moment-adapter';
import {
  DateAdapter,
  MAT_DATE_FORMATS,
  MAT_DATE_LOCALE,
} from '@angular/material/core';
import * as moment from 'moment';
import { Moment } from 'moment';
import { MatDatepicker } from '@angular/material/datepicker';

//Module Imports
import { UserProfileService } from '../user-profile.service';
import { UserProfileComponent } from '../user-profile.component';
import { UserProfile } from 'src/app/shared/interfaces/user-profile';

export const MY_FORMATS = {
  parse: {
    dateInput: 'LL',
  },
  display: {
    dateInput: 'LL', // this is the format showing on the input element
    monthYearLabel: 'MMM YYYY', // this is showing on the calendar
  },
};

@Component({
  selector: 'app-user-profile-form',
  templateUrl: './user-profile-form.component.html',
  styleUrls: ['./user-profile-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class UserProfileFormComponent {
  action: string;
  showLoader = false;
  dataForm: FormGroup;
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

  filesToUpload: { [k: string]: any } = {};
  enableCreateButton = true;
  today = new Date();
  fiftyYearsAgo = new Date();

  roles = [
    { value: 'ADMIN', viewValue: 'Admin' },
    { value: 'MANAGER', viewValue: 'Manager' },
    { value: 'DRIVER', viewValue: 'Driver' },
  ];

  genders = [
    { value: 'MALE', viewValue: 'Male' },
    { value: 'FEMALE', viewValue: 'Female' },
  ];

  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<UserProfileComponent>,
    public profileService: UserProfileService,
    public dialog: MatDialog,
    private cdRef: ChangeDetectorRef,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.action = 'create';
    this.hasChange = false;
    //Create form based on UserProfile interface

    this.dataForm = this.fb.group({
      fullName: [null, Validators.compose([Validators.required])],
      email: [
        { value: null, disabled: true },
        Validators.compose([Validators.required]),
      ],
      mobile: [null, Validators.compose([Validators.required])],
      role: [null, Validators.compose([Validators.required])],
      dob: [null],
      gender: [null],
      description: [null],
      image: [null],
    });
  }

  ngOnInit(): void {
    this.editor = new Editor();
    this.fiftyYearsAgo.setFullYear(this.today.getFullYear() - 50);
    console.log('PROFILE DATA', this.data);

    if (this.data.action === 'edit') {
      this.action = 'edit';
      this.profileService
        .getUserProfile(this.data.id)
        .then((docData: DocumentData | null) => {
          if (!docData) {
            this.toasterService.error('User not found');
            return;
          }
          this.formatDates(docData);
          this.dataForm.patchValue(docData as any);
          this.hasChange = false;
        });
    } else if (this.data.action === 'view') {
      this.action = 'view';
      this.enableCreateButton = false;
      this.profileService
        .getUserProfile(this.data.id)
        .then((docData: DocumentData | null) => {
          if (!docData) {
            this.toasterService.error('User not found');
            return;
          }
          this.formatDates(docData);
          this.dataForm.patchValue(docData as any);
          this.dataForm.disable();
          this.hasChange = false;
        });
    } else {
      this.dataForm.controls['email'].enable();
    }
  }

  formatDates(userData: any) {
    if (userData!['dob']) {
      userData!['dob'] = userData!['dob'].toDate();
    }
  }

  // make sure to destory the editor
  ngOnDestroy(): void {
    this.editor.destroy();
  }

  submitForm() {
    // this.showLoader = true;
    console.log('Submit valid', this.findInvalidControls());
    console.log('Submit clicked', this.action);
    this.convertMomentToDate(this.dataForm.value);
    if (this.action === 'create') {
      // call create service
      // this.createVehicleForm();
    } else if (this.action === 'edit') {
      // call update service
      this.updateDocument();
    }
  }

  findInvalidControls() {
    const invalid = [];
    const controls = this.dataForm.controls;
    for (const name in controls) {
      if (controls[name].invalid) {
        invalid.push(name);
      }
    }
    return invalid;
  }

  createDocument() {
    // this.vehicleService
    //   .createVehicleMaster(<VehicleMaster>this.vehicleForm.value)
    //   .then(success => {
    //     this.showLoader = false;
    //     if (success) {
    //       this.resetvehicleForm();
    //       this.dialogRef.close();
    //     }
    //   })
    //   .catch(() => {
    //     this.showLoader = false;
    //   });
  }

  updateDocument() {
    // this.showLoader = true;
    this.profileService
      .updateUserProfile(this.data.id, <UserProfile>this.dataForm.value)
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
    this.dataForm.reset();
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

  uploadImage(event: any, key: string) {
    console.log('event img', key);
    // let ctrl: AbstractControl;
    // let name;
    // switch (key) {
    //   case 'vehicleImg':
    //     ctrl = this.vehicleForm.controls['vehicleImg']
    //     name = 'signature'
    //     break;

    //   default:
    //     break;
    // }
    if (event.target.files && event.target.files[0]) {
      // const mimeType = files[0].type;
      // if (mimeType.match(/image\/*/) == null) {
      //     this.message = "Only images are supported.";
      //     return;
      // }

      const ctrl = this.dataForm.controls['image'];
      const name = 'image';
      const file: File = event.target.files[0];
      this.filesToUpload[name] = { name: name, file: file };
      const myReader: FileReader = new FileReader();

      myReader.readAsDataURL(file);

      myReader.onload = e => {
        // this.featuredImage = myReader.result;
        // console.log('Image', e);
        ctrl.setValue(myReader.result);
        // this.quizForm.controls.questions['controls'][this.questionIdx]['controls']['options']['controls'][i]['controls'].newImage.setValue(myReader.result);
        this.cdRef.detectChanges();
      };
    }
  }

  triggerFile(fileInput: HTMLElement) {
    // do something
    fileInput.click();
  }

  convertMomentToDate(obj: any) {
    for (const prop in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, prop)) {
        if (obj[prop] instanceof moment) {
          obj[prop] = obj[prop].toDate();
        } else if (typeof obj[prop] === 'object') {
          this.convertMomentToDate(obj[prop]);
        }
      }
    }
  }
}
