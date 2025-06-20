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
import { DocumentService } from 'src/app/shared/services/document.service';
import { DocumentRenewalService } from '../document-renewal.service';
import { DocumentRenewal } from 'src/app/shared/interfaces/document-renewal';
import { DocumentMasterService } from '../../document-master/document-master.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';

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
  selector: 'app-document-entry-form',
  templateUrl: './document-entry-form.component.html',
  styleUrls: ['./document-entry-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class DocumentEntryFormComponent
  implements OnInit, AfterViewInit, OnDestroy
{
  action: string;
  showLoader = false;
  docEntryForm: FormGroup;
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

  documentTypes = [
    { value: 'REGISTRATION', viewValue: 'Registration' },
    { value: 'RTO', viewValue: 'RTO' },
    { value: 'INSURANCE', viewValue: 'Insurance' },
    { value: 'OTHER', viewValue: 'Other' },
  ];

  documentStatus = [
    { value: 'PENDING', viewValue: 'Pending' },
    { value: 'COMPLETED', viewValue: 'Completed' },
    { value: 'EXPIRED', viewValue: 'Expired' },
  ];

  timePeriod = [
    { value: 1, viewValue: 'Days' },
    { value: 30, viewValue: 'Months' },
    { value: 365, viewValue: 'Years' },
  ];

  selectedVehicleItem = null;
  selectedDocItem = null;

  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<DocumentEntryFormComponent>,
    public documentService: DocumentRenewalService,
    public documentMasterService: DocumentMasterService,
    public dialog: MatDialog,
    private cdRef: ChangeDetectorRef,
    public vehicleService: VehicleRegisterService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.action = 'create';
    this.hasChange = false;
    //Create form based on DocumentRenewal interface
    this.docEntryForm = this.fb.group({
      vehicleId: [null, Validators.required],
      vehicleNo: [null, Validators.required],
      docMasterId: [null, Validators.required],
      title: [null, Validators.required],
      type: [null, Validators.required],
      status: [null, Validators.required],
      renewalFrequency: [30, Validators.required],
      renewalPeriod: [1, Validators.required],
      reminderFrequency: [15, Validators.required],
      reminderPeriod: [1, Validators.required],
      lastRenewal: [null, Validators.required],
      nextRenewal: [null, Validators.required],
      docUrl: [null, Validators.required],
      vehicle: [null],
      documentMaster: [null],
    });
  }

  ngOnInit(): void {
    this.editor = new Editor();
    this.fiftyYearsAgo.setFullYear(this.today.getFullYear() - 50);

    const data = {
      title: 'Document 1',
      type: 'RTO',
      description: 'Description 1',
      renewalFrequency: 5,
      renewalPeriod: 30,
      reminderFrequency: 5,
      reminderPeriod: 1,
    };

    // this.vehicleForm.patchValue(data);

    if (this.data.action === 'edit') {
      this.action = 'edit';
      this.documentService
        .getDocumentEntry(this.data.id)
        .then((doc: DocumentData | null) => {
          if (!doc) {
            this.toasterService.error('Document not found');
            return;
          }
          console.log("DocumentEntry",doc);
          

          this.formatDates(doc);
          this.docEntryForm.patchValue(doc as any);

          this.vehicleService
            .getVehicleMaster(doc['vehicleId'])
            .then(vehicle => {
              this.docEntryForm.patchValue({
                vehicle: vehicle,
                vehicleNo: vehicle?.['numberPlate'],
              });
              this.hasChange = false;
            });

          this.documentMasterService
            .getDocumentMaster(doc['docMasterId'])
            .then(docMaster => {
              this.docEntryForm.patchValue({
                documentMaster: docMaster,
              });
              this.hasChange = false;
            });
        });
    } else if (this.data.action === 'view') {
      this.action = 'view';
      this.enableCreateButton = false;
      this.documentService
        .getDocumentEntry(this.data.id)
        .then((doc: DocumentData | null) => {
          if (!doc) {
            this.toasterService.error('Document not found');
            return;
          }
          this.formatDates(doc);
          this.docEntryForm.patchValue(doc as any);
          this.docEntryForm.disable();
          this.hasChange = false;
        });
    }
  }

  formatDates(doc: any) {
    if (doc!['lastRenewal']) {
      doc!['lastRenewal'] = doc!['lastRenewal'].toDate();
    }
    if (doc!['nextRenewal']) {
      doc!['nextRenewal'] = doc!['nextRenewal'].toDate();
    }
  }

  // make sure to destory the editor
  ngOnDestroy(): void {
    this.editor.destroy();
  }

  ngAfterViewInit() {
    this.docEntryForm.valueChanges.subscribe(value => {
      // this.hasChange = Object.keys(initialValue).some(key => this.form.value[key] !=
      //                   initialValue[key])
      this.hasChange = true;
    });
  }

  submitForm() {
    // this.showLoader = true;
    console.log('Submit clicked', this.action);
    delete this.docEntryForm.value['vehicle'];
    delete this.docEntryForm.value['documentMaster'];
    this.convertMomentToDate(this.docEntryForm.value);
    if (this.action === 'create') {
      this.create();
    } else if (this.action === 'edit') {
      this.update();
    }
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

  create() {
    this.documentService
      .createDocumentEntry(<DocumentRenewal>this.docEntryForm.value)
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

  update() {
    // this.showLoader = true;
    this.documentService
      .updateDocumentEntry(
        this.data.id,
        <DocumentRenewal>this.docEntryForm.value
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

  selectedVehicle(event: any) {
    console.log('slectedVehicle', event);
    this.vehicleService.getVehicleMaster(event).then(vehicle => {
      console.log('vehicle', vehicle);
      this.docEntryForm.patchValue({
        vehicleNo: vehicle?.['numberPlate'],
      });
    });
  }

  selectedDocMaster(event: any) {
    console.log('selectedDocMaster', event);

    this.documentMasterService.getDocumentMaster(event).then(docMaster => {
      this.docEntryForm.patchValue({
        title: docMaster?.['title'],
        type: docMaster?.['type'],
        renewalFrequency: docMaster?.['renewalFrequency'],
        renewalPeriod: docMaster?.['renewalPeriod'],
        reminderFrequency: docMaster?.['reminderFrequency'],
        reminderPeriod: docMaster?.['reminderPeriod'],
      });
    });
  }

  selectedRenewalDate() {
    // add renewal period to last renewal date and save to next renewal date
    const lastRenewal = this.docEntryForm.get('lastRenewal')?.value;
    const renewalPeriod = this.docEntryForm.get('renewalPeriod')?.value;
    const renewalFrequency = this.docEntryForm.get('renewalFrequency')?.value;
    const nextRenewal = moment(lastRenewal).add(
      renewalPeriod * renewalFrequency,
      'days'
    );
    this.docEntryForm.patchValue({
      nextRenewal: nextRenewal.toDate(),
    });
  }

  resetForm() {
    this.docEntryForm.reset();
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

  uploadFile(event: any, key: string) {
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

      const ctrl = this.docEntryForm.controls['docUrl'];
      const name = 'docUrl';
      const file: File = event.target.files[0];
      this.filesToUpload[name] = { name: name, file: file };
      const filename = file.name;
      const extension = file.type;
      // const myReader: FileReader = new FileReader();

      // myReader.readAsDataURL(file);

      // myReader.onload = e => {
      //   ctrl.setValue(myReader.result);
      this.documentService.uploadFile(file, filename, extension).then(url => {
        ctrl.setValue(url);
        this.filesToUpload[name] = null;
        this.cdRef.detectChanges();
      });

      // this.quizForm.controls.questions['controls'][this.questionIdx]['controls']['options']['controls'][i]['controls'].newImage.setValue(myReader.result);
      this.cdRef.detectChanges();
      // };
    }
  }

  triggerFile(fileInput: HTMLElement) {
    // do something
    fileInput.click();
  }

  downloadFile(url: string) {
    console.log('Download:', url);
    window.open(url, '_blank');
  }
}
