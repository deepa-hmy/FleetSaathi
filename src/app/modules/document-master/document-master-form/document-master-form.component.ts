//Common Imports
import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  Inject,
  OnDestroy,
  OnInit,
  ViewChild,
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
import { DocumentData, documentId, where } from '@angular/fire/firestore';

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
import { DocumentMasterService } from '../document-master.service';
import { DocumentMaster } from 'src/app/shared/interfaces/document-master';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { forkJoin, firstValueFrom } from 'rxjs';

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
  selector: 'app-document-master-form',
  templateUrl: './document-master-form.component.html',
  styleUrls: ['./document-master-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class DocumentMasterFormComponent
  implements OnInit, AfterViewInit, OnDestroy {

  action: string;
  showLoader = false;
  docMasterForm: FormGroup;
  editor: Editor;
  html: '';
  optionId: string = '';
  @ViewChild('firstInput') firstInput: ElementRef;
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
  currentactivityObjData: any
  documentTypeControl: FormControl;

  documentTypes: any[];
  allDocTypes: any[];

  // [
  //   { value: 'REGISTRATION', viewValue: 'Registration' },
  //   { value: 'RTO', viewValue: 'RTO' },
  //   { value: 'INSURANCE', viewValue: 'Insurance' },
  //   { value: 'OTHER', viewValue: 'Other' },
  // ].sort((a, b) => a.viewValue.localeCompare(b.viewValue));

  timePeriod = [
    { value: 1, viewValue: 'Days' },
    { value: 30, viewValue: 'Months' },
    { value: 365, viewValue: 'Years' },
  ];

  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<DocumentMasterFormComponent>,
    public documentMasterService: DocumentMasterService,
    public dialog: MatDialog,
    private cdRef: ChangeDetectorRef,
    private validationService: ValidationService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.action = 'create';
    this.hasChange = false;
    //Create form based on DocumentMaster interface
    this.docMasterForm = this.fb.group({
      title: [null, Validators.required],
      type: [null, Validators.required],
      description: [null],
      // docStatus: [null, Validators.compose([])],
      status: ['Active', Validators.compose([Validators.required])],
      renewalFrequency: [30, Validators.required],
      renewalPeriod: [1, Validators.required],
      reminderFrequency: [15, Validators.required],
      reminderPeriod: [1, Validators.required],
    });

    this.documentTypeControl = this.docMasterForm.get('type') as FormControl;


  }

  // getOptionId(data: any) {
  //   console.log("vehicleCategoryId", data);
  //   this.optionId = data;
  //   this.vtmService.getBodyTypes(this.optionId)
  //   this.vtmService.bodyTypes$.subscribe(data => {
  //     // this.bodyTypes = data.filter(data=>data['id'] == this.optionId);
  //     this.bodyTypes = data;
  //     this.copybodyTypes = this.bodyTypes;
  //     this.bodyTypeId = this.bodyTypes[0]?.id;
  //     console.log("bodyType By Id Data", this.bodyTypes);

  //   })
  // }

  ngOnInit(): void {
    this.initializeData()
    this.editor = new Editor();
    this.fiftyYearsAgo.setFullYear(this.today.getFullYear() - 50);

    // this.documentMasterService.getAllDocumentTypes().subscribe((data) => {
    //   this.documentTypes = data
    //   console.log("documentTypes", data);

    // })

    if (this.docMasterForm) {
      const docType = this.docMasterForm.get('type')
      // console.log("docType1", docType);
      if (docType) {
        // console.log("docType2", docType);

        docType.valueChanges.subscribe(value => {
          // this.documentMasterService.getAllDocumentTypes().subscribe((data) => {

          this.documentTypes = this.filterOptions(this.allDocTypes, value, 'type');
          console.log(`Filtered type:`, this.documentTypes);
          // this.validateVehicleType()
          // });
        });
      }
    }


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


  }

  initializeData() {
    forkJoin({
      documentTypes: firstValueFrom(this.documentMasterService.getAllDocumentTypes()),
    }).subscribe((res) => {
      console.log("res123", res)

      this.documentTypes = res.documentTypes
      this.allDocTypes = res.documentTypes

      if (this.data.action === 'edit') {
        setTimeout(() => {
          this.currentactivityObjData = this.docMasterForm.value
        }, 500);
        this.action = 'edit';
        this.handlePatchData()
      } else if (this.data.action === 'view') {
        this.action = 'view';
        this.enableCreateButton = false;
        this.docMasterForm.disable();
        this.handlePatchData()
      }
      // this.handlePatchData()
    })
  }

  handlePatchData() {
    this.documentMasterService
      .getDocumentMaster(this.data.id)
      .then((vtm: DocumentData | null) => {
        if (!vtm) {
          this.toasterService.error('Vehicle not found');
          return;
        }
        this.docMasterForm.patchValue(vtm as any);
        const typeId = this.docMasterForm.controls['type'].value
        if (typeId) {
          const type = this.allDocTypes?.find((x) => x['id'] === typeId)
          this.docMasterForm.controls['type'].setValue(type?.['value'])
        }
        this.hasChange = false;
      });
  }
  // make sure to destory the editor
  ngOnDestroy(): void {
    this.editor.destroy();
  }

  filterOptions(options: any[], value: string, control: string): any[] {
    console.log("options, value, control", options, value, control);

    // Ensure value is a string before calling `.toLowerCase()`
    const filterValue = (value ?? '').toLowerCase();
    console.log("filterValue", filterValue);

    // Return default lists if the value is empty
    // if (!filterValue) {
    //   if (control === 'modelId') return this.copyVehicleModelData;
    //   if (control === 'bodyTypeId') return this.copybodyTypes;
    //   return options; // Return all options if value is empty
    // }

    // Define valid controls that need filtering
    // const filterableControls = [
    //   'categoryId', 'bodyTypeId', 'engineTypeId', 'transmissionTypeId',
    //   'emissionStandardId', 'axleConfiguration', 'fuelTypeId', 'title', 'modelId'
    // ];

    // Perform filtering only if the control is valid
    if (control === 'type')
      return options.filter(option =>
        option['value']?.toLowerCase()?.includes(filterValue)
      );

    return options; // Return original options if control is unknown
  }

  ngAfterViewInit() {
    if (this.data.action === 'create') {

      setTimeout(() => {
        this.firstInput?.nativeElement.focus({ preventScroll: true });
      }, 200);
    }
    this.docMasterForm.valueChanges.subscribe(value => {
      // this.hasChange = Object.keys(initialValue).some(key => this.form.value[key] !=
      //                   initialValue[key])
      this.hasChange = true;
    });
  }




  submitForm() {
    // this.showLoader = true;
    let newactivityObjData = this.docMasterForm.value
    this.docMasterForm.controls['title']?.setValue(this.docMasterForm.controls['title']?.value.toUpperCase().trim())

    console.log('Submit clicked', this.action);
    if (this.action === 'create') {
      this.create();
    } else if (this.action === 'edit') {
      this.update(newactivityObjData);
    }

  }

  async create() {
    const typeId = this.docMasterForm.controls['type'].value
    const type = this.documentTypes.find((x) => x.value === typeId)
    this.docMasterForm.controls['type'].setValue(type?.id)

    console.log("formData", this.docMasterForm.value);

    this.documentMasterService
      .createDocumentMaster(<DocumentMaster>this.docMasterForm.value)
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

  async update(newactivityObjData: any) {

    const typeId = this.docMasterForm.controls['type'].value
    const type = this.documentTypes.find((x) => x.value === typeId)
    this.docMasterForm.controls['type'].setValue(type?.id)

    this.documentMasterService
      .updateDocumentMaster(
        this.data.id,
        <DocumentMaster>this.docMasterForm.value,
        newactivityObjData,
        this.currentactivityObjData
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
    this.docMasterForm.reset();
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

  checkInvalidCategory(value: any, data: any) {
    // let val = value?.toUpperCase()?.trim()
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

  async validateDocMaster() {
    const title = this.docMasterForm.controls['title']?.value?.toUpperCase()?.trim();
    if (title) {

      let query = [where('title', '==', title), where('status', '==', 'Delete')]
      await this.validationService.validateAndRecover(
        'documentMaster',
        query,
        'status',
        this.docMasterForm.controls['title'],
        DocumentMasterFormComponent,
        this.data,
        this.dialogRef
      );
      if (this.data.action === 'create') {
        const queries = [where('title', '==', title)]
        await this.validationService.checkDuplicationOnCreate(
          'documentMaster',
          'title',
          this.docMasterForm.controls['title'],
          queries
        );;
      }
      if (this.data.action === 'edit') {
        const queries = [where('title', '==', title), where(documentId(), '!=', this.data?.id)]
        await this.validationService.checkDuplicationWhileUpdate(
          'documentMaster',
          'title',
          this.docMasterForm.controls['title'],
          queries
        );
      }
    }
  }
}
