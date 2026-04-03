import { Component, ElementRef, Inject, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { DocumentMasterService } from '../../document-master/document-master.service';
import { DocumentSchedule } from 'src/app/shared/interfaces/document-schedule';
import { DocumentScheduleService } from '../document-schedule.service';
import { DocumentData, documentId, Timestamp, where } from '@angular/fire/firestore';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { firstValueFrom, forkJoin, Subject, takeUntil } from 'rxjs';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MAT_MOMENT_DATE_ADAPTER_OPTIONS, MomentDateAdapter } from '@angular/material-moment-adapter';
import { MY_FORMATS } from '../../company-master/company-master.component';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import * as moment from 'moment';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { LocationMaster } from 'src/app/shared/interfaces/location-master';
import { TyreSize } from 'src/app/shared/interfaces/tyre/tyre-size';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { NewFileManagerComponent } from 'src/app/shared/components/file-manager/file-manager.component';
import { AuthService } from 'src/app/shared/services/auth.service';

@Component({
  selector: 'app-document-schedule-entry-form',
  templateUrl: './document-schedule-entry-form.component.html',
  styleUrls: ['./document-schedule-entry-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ]
})
export class DocumentScheduleEntryFormComponent implements OnInit, OnDestroy {
  // Variables
  hasChange = false;
  showLoader = false;
  action: string;
  docScheduleForm: FormGroup;
  vehicleId: string;
  vehicle: any | null = null;
  insertedDocumentScheduleDocMasterIds: string[];

  // Select Document
  @ViewChild('filterValue2') filterValue2: any;
  @ViewChild('firstInput') firstInput: ElementRef;
  selectedDocument: any;
  allDocumentTitles: any[] = [];
  allDocTitles: any[] = [];
  tempDocumentTitlesList: any[] = [];
  vehicleMake: any = []
  vehicleModel: any = []
  documentName: string = '';


  // Subscriptions
  destroy$: Subject<boolean> = new Subject<boolean>();

  // Config
  documentTypes: any[]

  // = [
  //   { value: 'REGISTRATION', viewValue: 'Registration' },
  //   { value: 'RTO', viewValue: 'RTO' },
  //   { value: 'INSURANCE', viewValue: 'Insurance' },
  //   { value: 'OTHER', viewValue: 'Other' },
  // ];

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
  // validationService: any;
  originalDocumentTitles: DocumentData[];
  loggedInUserId: string | undefined = '';
  scheduleData: any;

  constructor(
    private dialog: MatDialog,
    private dialogRef: MatDialogRef<DocumentScheduleEntryFormComponent>,
    private fb: FormBuilder,
    public vehicleService: VehicleRegisterService,
    public documentMasterService: DocumentMasterService,
    private toasterService: ToasterService,
    private documentScheduleService: DocumentScheduleService,
    private validationService: ValidationService,
    private vtmService: VehicleTypeMasterService,
    private authService: AuthService,
    @Inject(MAT_DIALOG_DATA)
    public data: { vehicle: any; action: string; id: string }
  ) {
    this.vehicle = data.vehicle;
    this.vehicleId = data.vehicle.id;
    this.action = data.action ?? 'create';
    this.docScheduleForm = this.fb.group({
      vehicleId: [this.vehicleId],
      // title: [null],
      // type: fb.control({ value: null, disabled: true }),
      type: fb.control({
        value: null,
        disabled: true
      }),
      docMasterId: [null, Validators.required],
      // status: ["Active"],
      docStatus: [null],
      renewalFrequency: [30],
      renewalPeriod: [1],
      lastRenewed: [null],
      nextRenewal: [null],
      document: [[],],
      documentName: [[],],
      others: [[],],
    });
    this.documentMasterService
      .getAllDocumentMaster("Active")
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          this.allDocumentTitles = res;
          this.originalDocumentTitles = res;
          if (this.action == 'create') {
            this.documentScheduleService.getDocMasterIdOfDocumentScheduleByVehicleId(this.vehicleId, 'both').subscribe(
              data => {
                let scheduleData = data as DocumentSchedule[];
                this.allDocumentTitles = this.allDocumentTitles.filter(item => !scheduleData.some(scheduleDataItem => scheduleDataItem.docMasterId === item.id));
                console.log("getAllDocumentMaster", data);
                console.log("getDocMasterIdOfDocumentSchedule", res);
                console.log("allDocumentTitles", this.allDocumentTitles);
              }
            );
          }
        },
      });

    if (this.data.action === "create") {
      // this.filterValue2?.nativeElement.focus({ preventScroll: true });
      setTimeout(() => {
        this.filterValue2?.nativeElement.focus({ preventScroll: true });
      }, 200);
    }

    this.vtmService.vehicleMakes$.subscribe(data => {
      this.vehicleMake = data;
    })

    this.vtmService.vehicleModels$.subscribe(data => {
      this.vehicleModel = data;
    })

    this.loggedInUserId = this.authService.userSubject.getValue()?.uid;
  }


  filterOptions(options: any[], value: string, control: string): any[] {
    console.log("options", options);
    console.log("value", value);
    console.log("control", control);
    const filterValue = value ? value?.toLowerCase() : null;

    // Check if value is null and control is 'model'
    // if (value === null && control === 'model') {
    //   console.log("copyModels", this.copyModels);
    //   return this.copyModels;
    // }
    if (value === null || value === '' || value === undefined) {
      return options;
    }

    console.log("filterValue", filterValue);

    if (control === 'docs') {
      return options.filter((option: { [x: string]: string; }) =>
        option['title']?.toLowerCase()?.includes(filterValue!.toLowerCase())
      );
    }
    else return [];
  }

  async ngOnInit() {
    await this.initializeData()

    // this.documentMasterService.getAllDocumentTypes().subscribe((data) => {
    //   this.documentTypes = data
    //   console.log("documentTypes", data);

    // })

  }

  initializeData() {
    forkJoin({
      docTypes: firstValueFrom(this.documentMasterService.getAllDocumentTypes()),
      docTitles: firstValueFrom(this.documentMasterService.getAllDocumentMaster("Active")),


    }).subscribe(
      (results) => {
        console.log('res123', results);
        this.documentTypes = results.docTypes

        this.allDocumentTitles = results.docTitles
        this.allDocTitles = results.docTitles
        // this.getDataSource();
        if (this.data.action === 'edit') {
          this.action = 'edit';
          this.documentScheduleService
            .getDocumentSchedule(this.data.id)
            .then((doc: DocumentData | null) => {
              if (!doc) {
                this.toasterService.error('Document not found');
                return;
              }
              this.formatDates(doc);
              this.scheduleData = doc as DocumentSchedule
              this.selectedDocument = this.allDocumentTitles.find((x: { id: any; }) => x.id == this.scheduleData.docMasterId)
              console.log("docForm", doc);
              // this.docScheduleForm.patchValue(doc as any);
              //==
              const existingFiles = doc?.['document'] ?? [];

              const uniqueFiles = Array.from(
                new Map(existingFiles.map((f:any) => [f.name, f])).values()
              );

              this.docScheduleForm.patchValue({
                ...doc,
                document: uniqueFiles,
                documentName: uniqueFiles
              });
              //==
              const docId = this.docScheduleForm.controls['docMasterId'].value
              const docValue = this.allDocTitles.find((x) => x.id === docId)
              this.docScheduleForm.controls['docMasterId'].setValue(docValue.title)

              const typeId = this.docScheduleForm.controls['type'].value
              const typeValue = this.documentTypes.find((x) => x.id === typeId)
              console.log("type", typeValue);

              this.docScheduleForm.controls['type'].setValue(typeValue.value)

              this.hasChange = false;
            });

        }

        if (this.docScheduleForm) {
          const docControl = this.docScheduleForm.get('docMasterId')

          if (docControl) {
            docControl.valueChanges.subscribe(value => {
              if (!value || typeof value !== 'string') return;
              // this.documentMasterService.getAllDocumentMaster("Active").subscribe(data => {
              this.documentScheduleService.getDocMasterIdOfDocumentScheduleByVehicleId(this.vehicleId, 'both').subscribe({
                next: (scheduleData) => {
                  console.log("scheduleData", scheduleData);
                  if (this.data.action == 'edit') {
                    scheduleData = scheduleData.filter((x) => x?.['docMasterId'] !== this.scheduleData?.docMasterId)
                  }

                  // const existingDocs = scheduleData.filter((x)=>x.status )
                  const docs = this.allDocTitles.filter(item => !scheduleData.some(scheduleDataItem => scheduleDataItem['docMasterId'] === item['id']))

                  console.log("docs", docs);

                  // this.allDocumentTitles = this.filterOptions(docs, value, 'docs');
                  if (this.action === 'create') {
                    if (!docs.some(x => x.title === value)) {
                      this.allDocumentTitles = this.filterOptions(docs, value, 'docs');
                    }
                  }
                }
                // console.log("filter  this.allDocumentTitles", this.allDocumentTitles);


                // });
              })
            });
          }
        }
        this.docScheduleForm.get('docStatus')?.disable();
        this.docScheduleForm.get('nextRenewal')?.disable();
        this.docScheduleForm.valueChanges.pipe(takeUntil(this.destroy$)).subscribe({
          next: () => {
            this.hasChange = true;
          },

        });

        // this.calculateDocumentStatus()
        this.docScheduleForm.get('nextRenewal')?.valueChanges.pipe(takeUntil(this.destroy$)).subscribe({ next: () => this.calculateDocumentStatus() });

        // Check If Form is in edit mode
      },
      (error) => {
        console.error('Error initializing data:', error);
      }
    );
  }

  ngAfterViewInit() {
    if (this.data.action === 'create') {

      setTimeout(() => {
        this.firstInput?.nativeElement.focus({ preventScroll: true });
      }, 200);
    }
  }

  // Select Document
  async onInputFocusDocument(flag: string) {
    // if (flag === 'filterValue2') {
    //   this.tempDocumentTitlesList = this.allDocumentTitles.filter(item => item.status === "Active");
    //   console.log("tempDocumentTitlesList", this.tempDocumentTitlesList);
    // }
    if (flag === 'filterValue2') {
      if (this.filterValue2) {

        this.tempDocumentTitlesList = this.allDocumentTitles
        //   .filter(item => item.status === "Active") // Filter the list
        //   .sort((a, b) => a.title.localeCompare(b.title)); // Sort by title
        // console.log("tempDocumentTitlesList", this.tempDocumentTitlesList);
      }
    }
  }

  onInputBlurDocument(flag: string) {
    if (flag === 'filterValue2') {
      if (this.filterValue2) {
        this.filterValue2.nativeElement.value = '';
      }
    }
  }

  deSelectDocument(element: any) {
    this.selectedDocument = undefined;
    this.docScheduleForm.patchValue({
      docMasterId: null,
      title: null,
      type: null
    });
    this.tempDocumentTitlesList = this.allDocumentTitles;
  }

  checkInvalidCategory(value: any, data1: any, data2?: any) {
    if (value) {
      if (this.action === 'create') {
        const isInvalid = this.validationService.checkInvalidData(value, data1);
        if (isInvalid) {
          return true;
        } else {
          return false;
        }
      } else {
        const isInvalid = this.validationService.checkInvalidData(value, data2);
        if (isInvalid) {
          return true;
        } else {
          return false;
        }
      }
    } else {
      return false;
    }
  }

  async onOptionSelected(event: any, controlName: string) {
    const tempValue = event.option.value;
    console.log("tempValue", tempValue);
    this.selectedDocument = this.allDocumentTitles.find(x => x.title === tempValue);
    this.handleDocMasterChange(this.selectedDocument.id);

    // if (controlName === 'make') {
    //   // this.docScheduleForm.controls['docMasterId'].setValue(null)
    //   // this.vtmService.vehicleTypeMaster$.subscribe(data => {
    //   //   console.log("filterOptions",data);
    //   //   this.makeList = this.filterOptions(data, tempValue, 'make');
    //   //   // console.log("filter citycontrol1",this.options);
    //   // });
    //   // console.log("inside make", this.makeList);

    //   // this.vtmService.vehicleTypeMaster$.subscribe((data) => {
    //   //   let entry = data.find((item) => item['makeId'] === tempValue)
    //   //   // console.log("entry", entry);
    //   //   this.vehicleTypeMaster = entry
    //   // })
    //   // this.vtmService.vehicleMakes$.subscribe(async data => {
    //   let filterMakeListData = this.allDocumentTitles.filter((item: any) => item.id === tempValue)

    //   console.log("filterMakeListData", filterMakeListData);
    //   this.docScheduleForm.controls['docMasterId'].setValue(filterMakeListData[0]?.['value'])
    // })



    // await this.vtmService.vehicleModels(tempValue)

    // this.modelData = data;
    // console.log("vehicleModel",this.vehicleModel);
    // let filterModelsData = this.vtmData.filter(item=>item.makeId === tempValue && item.status == "Active");
    // console.log("filterModelsData",filterModelsData);

    // this.modelData = this.vehicleModel.filter(vehicle =>
    //   filterModelsData.some(model => vehicle.id === model.modelId)
    // );
    // this.copyModels = [...this.modelData];





    //     this.modelData = this.vehicleTypeMaster?.filter((item:any) => item.makeId === tempValue);
    // this.copyModels = this.modelData;
    // this.vtmService.vehicleModels$.subscribe(data => {
    //   })
    // this.selectedMake(tempValue)
    // }


  }

  applyFilterDocument(event: Event, flag: string) {
    if (flag === 'filterValue2') {
      const filterText = (
        this.filterValue2.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();
      this.tempDocumentTitlesList = this.allDocumentTitles.filter(
        (x: any) =>
          x.title.trim().toLowerCase().includes(filterText) ||
          x.type.trim().toLowerCase().includes(filterText)
      );
    }
  }

  // Selected Document Change
  selectDocument(element: any) {
    this.selectedDocument = element;
    this.docScheduleForm.patchValue({
      // docMasterId: this.selectedDocument.id,
      docMasterId: this.selectedDocument.title
    });
    this.tempDocumentTitlesList = [];
    this.filterValue2.nativeElement.value = '';
    this.handleDocMasterChange(this.selectedDocument.id);
  }

  // Selected Doc Master Change
  handleDocMasterChange(event: any) {
    console.log('selectedDocMaster', event);
    this.documentMasterService.getDocumentMaster(event).then(docMaster => {
      console.log("docData", docMaster);

      const docType = this.documentTypes.find((x) => x.id === docMaster!['type'])
      console.log("docType", docType);

      this.docScheduleForm.patchValue({
        title: docMaster?.['title'],
        // type: docMaster?.['type'],
        type: docType['value'],
        renewalFrequency: docMaster?.['renewalFrequency'],
        renewalPeriod: Number(docMaster?.['renewalPeriod']),
      });

      console.log("form", this.docScheduleForm.value);

      this.selectedRenewalDate();
    });
  }

  // Select Renewal Date
  selectedRenewalDate() {
    if (this.docScheduleForm.get('docMasterId')?.value != null) {
      let renewalPeriod = 'days';
      if (this.docScheduleForm.get('renewalPeriod')?.value == 365) {
        renewalPeriod = 'years';
      } else if (this.docScheduleForm.get('renewalPeriod')?.value == 30) {
        renewalPeriod = 'months';
      } else if (this.docScheduleForm.get('renewalPeriod')?.value == 1) {
        renewalPeriod = 'days';
      }

      if (this.docScheduleForm.get('lastRenewed')?.value != null) {
        const lastRenewal = this.docScheduleForm.get('lastRenewed')?.value;
        const renewalFrequency = this.docScheduleForm.get('renewalFrequency')?.value;
        const nextRenewal = moment(lastRenewal).add(renewalFrequency, renewalPeriod).subtract(1, 'days');
        this.docScheduleForm.patchValue({
          nextRenewal: nextRenewal.toDate()
        });
      } else {
        const renewalFrequency = this.docScheduleForm.get('renewalFrequency')?.value;
        const nextRenewal = moment(new Date()).add(renewalFrequency, renewalPeriod).subtract(1, 'days');
        this.docScheduleForm.patchValue({
          lastRenewed: moment().toDate(),
          nextRenewal: nextRenewal.toDate()
        });
      }
    } else {
      if (this.docScheduleForm.get('lastRenewed')?.value != null) {
        const lastRenewal = this.docScheduleForm.get('lastRenewed')?.value;
        const nextRenewal = moment(lastRenewal).add(29, 'days');
        this.docScheduleForm.patchValue({
          nextRenewal: nextRenewal.toDate()
        });
      } else {
        const nextRenewal = moment(new Date()).add(29, 'days');
        this.docScheduleForm.patchValue({
          lastRenewed: moment().toDate(),
          nextRenewal: nextRenewal.toDate()
        });
      }
    }
  }

  // Submit Form
  // async handleSubmit() {
  //   const values = this.docScheduleForm.value;
  //   const docValue = this.docScheduleForm.controls['docMasterId'].value
  //   const doc = this.originalDocumentTitles.find((x) => x['title'] === docValue)
  //   console.log("document", doc, this.allDocumentTitles);

  //   // this.docScheduleForm.controls['docMasterId'].setValue(doc?.['id'])

  //   const typeValue = this.docScheduleForm.controls['type'].value
  //   const type = this.documentTypes.find((x) => x.value === typeValue)
  //   console.log("type", type);

  //   this.docScheduleForm.controls['type'].setValue(type?.id)
  //   console.log('FORM', values);
  //   this.convertMomentToDate(this.docScheduleForm.value);
  //   // this.checkDocumentIsExists();
  //   if (doc) {
  //     this.docScheduleForm.controls['docMasterId'].setValue(doc['id'])
  //   }
  //   if (this.action === 'create') {
  //     this.createDocumentSchedule();
  //   }
  //   else {
  //     this.updateDocumentSchedule();
  //   }
  // }

  async handleSubmit() {

    const raw = this.docScheduleForm.getRawValue();

    const doc = this.originalDocumentTitles.find(
      x => x['title'] === raw.docMasterId
    );

    const type = this.documentTypes.find(
      x => x.value === raw.type
    );

    const formData = {
      ...raw,
      docMasterId: doc?.['id'] ?? raw.docMasterId,
      type: type?.['id'] ?? raw.type,
    };

    this.convertMomentToDate(formData);

    if (this.action === 'create') {
      this.createDocumentSchedule(formData);
    } else {
      this.updateDocumentSchedule(formData);
    }
  }





  // Calculate Document Status From Renewal 
  calculateDocumentStatus() {
    console.log("Call Triggered !");
    const nextRenewal = this.docScheduleForm.get('nextRenewal')?.value;
    // Expired
    if (moment().isBetween(moment(nextRenewal).subtract(1, 'month'), moment(nextRenewal).add(1, 'days'))) {
      this.docScheduleForm.patchValue({ docStatus: "PENDING" });
    }
    else if (moment().isAfter(nextRenewal)) {
      this.docScheduleForm.patchValue({ docStatus: "EXPIRED" });
    }
    else {
      this.docScheduleForm.patchValue({ docStatus: "COMPLETED" })
    }
  }

  // Convert Moment To Date 
  // convertMomentToDate(obj: any) {
  //   console.log("formData", obj);

  //   // for (const prop in obj) {
  //   //   if (Object.prototype.hasOwnProperty.call(obj, prop)) {
  //   //     if (obj[prop] instanceof moment) {
  //   //       obj[prop] = obj[prop].toDate();
  //   //     } else if (typeof obj[prop] === 'object') {
  //   //       this.convertMomentToDate(obj[prop]);
  //   //     }
  //   //   }
  //   // }
  // }

  isMoment(value: any): boolean {
    return moment.isMoment(value); // Ensures proper moment detection
  }

  convertMomentToDate(obj: any) {
    if (obj === null || obj === undefined) {
      return;
    }

    if (Array.isArray(obj)) {
      obj.forEach((item, index) => {
        if (this.isMoment(item)) {
          obj[index] = item.toDate();
        } else if (typeof item === 'object') {
          this.convertMomentToDate(item);
        }
      });
    } else if (typeof obj === 'object') {
      Object.keys(obj).forEach((prop) => {
        const value = obj[prop];
        if (this.isMoment(value)) {
          obj[prop] = value.toDate();
        } else if (typeof value === 'object') {
          this.convertMomentToDate(value);
        }
      });
    }
  }

  // Check Document Schedule Is Exists For Same Vehicle and Document
  checkDocumentIsExists() {
    // this.documentScheduleService
    //   .checkDocumentExists(this.docScheduleForm.get('vehicleId')?.value, this.docScheduleForm.get('docMasterId')?.value)
    //   .subscribe(data => {
    //     let existData = data as DocumentSchedule[];
    //     console.log('existData: ' + existData)
    // if (this.action === 'create') {
    // if (existData.length > 0) {
    //   this.toasterService.info('Document schedule already exists with selected vehicle and document.');
    //   return
    // }
    // else {
    // this.createDocumentSchedule();
    // return
    // }
    // }
    // else {
    // if (existData.length > 0) {


    //   console.log('id:' + data[0]['id'])
    //   if (data[0]['id'] != this.data.id) {
    //     this.toasterService.info('Document schedule already exists with selected vehicle and document.');
    //     return
    //   } else {
    // this.updateDocumentSchedule();
    //     return;
    //   }
    // } else {
    //   this.updateDocumentSchedule();
    //   return
    // }
    // }
    // })
  }

  // Create Document Schedule
  // createDocumentSchedule() {
  //   const logDesc = this.docScheduleForm.get('title')?.value + ' document for vehicle (' + this.data.vehicle.numberPlate + ') created.';
  //   let formData = { ...this.docScheduleForm.value, type: this.docScheduleForm.get('type')?.value, nextRenewal: this.docScheduleForm.get('nextRenewal')?.value, docStatus: this.docScheduleForm.get('docStatus')?.value }
  //   this.documentScheduleService
  //     .createDocumentSchedule(<DocumentSchedule>formData,
  //       logDesc
  //     )
  //     .then(success => {
  //       this.showLoader = false;
  //       if (success) {
  //         this.resetForm();
  //         this.dialogRef.close();
  //       }
  //     })
  //     .catch(() => {
  //       this.showLoader = false;
  //     });
  // }

  createDocumentSchedule(formData: any) {

    const logDesc =
      formData.title + ' document for vehicle (' +
      this.data.vehicle.numberPlate + ') created.';

    this.documentScheduleService
      .createDocumentSchedule(formData, logDesc)
      .then(success => {
        if (success) {
          this.dialogRef.close('created');
        }
      });
  }
  // Update Document Schedule
  // updateDocumentSchedule() {
  //   const logDesc = this.docScheduleForm.get('title')?.value + ' document for vehicle (' + this.data.vehicle.numberPlate + ') updated.';
  //   if (this.docScheduleForm.get('vehicleId')?.value != null) {
  //     this.convertMomentToDate(this.docScheduleForm.value)

  //     console.log("formdata", this.docScheduleForm.value);
  //     let formData = {
  //       // ...this.docScheduleForm.value,
  //       ...this.docScheduleForm.getRawValue(),
  //       type: this.docScheduleForm.get('type')?.value,
  //       nextRenewal: this.docScheduleForm.get('nextRenewal')?.value,
  //       docStatus: this.docScheduleForm.get('docStatus')?.value
  //     }
  //     this.documentScheduleService
  //       .updateDocumentSchedule(
  //         this.data.id,
  //         <DocumentSchedule>formData,
  //         logDesc
  //       )
  //       .then(success => {
  //         this.showLoader = false;
  //         if (success) {
  //           this.resetForm();
  //           this.dialogRef.close();
  //         }
  //       })
  //       .catch(() => {
  //         this.showLoader = false;
  //       });
  //   }
  // }

  updateDocumentSchedule(formData: any) {

    const logDesc =
      formData.title + ' document for vehicle (' +
      this.data.vehicle.numberPlate + ') updated.';

    this.documentScheduleService
      .updateDocumentSchedule(this.data.id, formData, logDesc)
      .then(success => {
        if (success) {
          this.dialogRef.close('updated');
        }
      });
  }
  // Format Dates
  formatDates(doc: any) {
    if (doc!['lastRenewed']) {
      doc!['lastRenewed'] = doc!['lastRenewed'].toDate();
    }
    if (doc!['nextRenewal']) {
      doc!['nextRenewal'] = doc!['nextRenewal'].toDate();
    }
  }

  // Reset Form
  resetForm() {
    this.docScheduleForm.reset();
  }

  // Close Dialog
  close(status?: string) {
    if (this.hasChange) {
      //show confirmation dialog
      const enterAnimationDuration = '225ms';
      const exitAnimationDuration = '225ms';
      const confirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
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
      confirmDialogRef.afterClosed().subscribe(result => {
        console.log(`Dialog result: ${result}`);
        if (result) {
          this.dialogRef.close(status);
        }
      });
    } else {
      this.dialogRef.close(status);
    }
  }


  // Upload File
  triggerFileUpload() {
    this.openUploadFileDialog('200ms', '100ms');
  }

  openUploadFileDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    console.log("this.vehicle", this.vehicle);//allDocumentTitles
    let titleId = this.originalDocumentTitles.find((x: any) => x.title == this.docScheduleForm.getRawValue()?.docMasterId)?.['id'];
    console.log("this.docScheduleForm.value.vehicleId", this.docScheduleForm.value?.vehicleId);
    console.log("this.docScheduleForm.value.docMasterId", this.docScheduleForm.getRawValue()?.docMasterId);
    console.log("titleId", titleId);
    if (titleId == undefined) {
      this.toasterService.showToaster("Please Select Document Title");
      return;
    }
    let rawDocName = this.docScheduleForm.getRawValue()?.docMasterId ?? '';
    let date = this.docScheduleForm.get('nextRenewal')?.value;
    if (moment.isMoment(date)) {
      date = date.toDate();
    }
    if (typeof date === "string") {
      date = new Date(date)
    }
    if (!date) {
      this.toasterService.showToaster(`Please Fill All Details`);
    }
    let fileName = this.getFileName(rawDocName, this.vehicle.numberPlate, date);
    this.documentName = this.toCamelCase(rawDocName);
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '60dvw';
    dialogConfig.maxHeight = '90dvh';
    dialogConfig.minWidth = '60dvw';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      object: {
        // document: this.docScheduleForm.getRawValue()?.docMasterId,
        //==
        document: this.docScheduleForm.getRawValue()?.document ?? [],
        //==
        others: this.docScheduleForm.getRawValue()?.others,
        [this.documentName]: this.docScheduleForm.value.documentName,
      },
      data: {
        module: 'document',
        page: 'documentScheduleForm',
        fileName: fileName,
        vehicleId: this.docScheduleForm.value.vehicleId,
        documentId: titleId,
        action: this.action,
        uploadedBy: this.loggedInUserId
      },
      tags: [
        'Document Schedule Form',
        this.vehicle.numberPlate,
        new Date(),
      ]
    };
    const dialogRef = this.dialog.open(NewFileManagerComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log("UPLOAD RESULT FULL:", result);
      // this.docScheduleForm.patchValue({
      //   documentName: result[this.documentName] ?? [],   //  fine, but form must have "documentName"
      //   others: result?.others ?? [],
      // });

      //==
      if (!result) return;

      // const files = result[this.documentName] ?? [];
      const files =
        result[this.documentName] ||
        result.files ||
        result.document ||
        [];
      const uniqueFiles = Array.from(
        new Map(files.map((f: any) => [f.name, f])).values()
      );
      this.docScheduleForm.patchValue({
        document: uniqueFiles,
        documentName: uniqueFiles,
        others: result?.others ?? []
      });
      //==
    });
  }

  getFileName(docName: string, vehicleNumber: string, expiryDate: any): string {
    let date = expiryDate instanceof Timestamp ? expiryDate.toDate() : expiryDate;
    const formattedDate = date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    return docName + '_' + vehicleNumber + '_' + formattedDate;
  }

  toCamelCase(str: string): string {
    return str
      .replace(/\s+/g, ' ') // normalize spaces
      .trim()
      .toLowerCase()
      .replace(/(?:^\w|[A-Z]|\b\w)/g, (word, index) =>
        index === 0 ? word.toLowerCase() : word.toUpperCase()
      )
      .replace(/\s+/g, ''); // remove spaces
  }


  // Destroy Cleanup
  ngOnDestroy(): void {
    this.destroy$.next(true);
  }

  getIdByName(id: any, name: string) {
    if (name == "make") {
      let data = this.vehicleMake.find((data: any) => data.id == id)
      return data.value;
    }
    if (name == "model") {
      let data = this.vehicleModel.find((data: any) => data.id == id)
      // console.log("data model", data);
      return data.value;
    }
    return;
  }

  async validateDocSchedule() {

    let docValue = this.docScheduleForm.controls['docMasterId']?.value?.toUpperCase()?.trim()
    if (docValue) {

      let doc = this.originalDocumentTitles?.find((x) => x?.['title'] === docValue)
      let docId = doc?.['id']
      const query = [where('vehicleId', '==', this.vehicleId), where('docMasterId', '==', docId), where('status', '==', 'Delete')]
      if (this.data.action === 'create') {
        await this.validationService.validateAndRecover(
          'documentSchedule',
          query,
          'status',
          this.docScheduleForm.controls['docMasterId'],
          DocumentScheduleEntryFormComponent,
          this.data,
          this.dialogRef
        );
      }

      if (this.data.action === 'create') {
        const queries = [where('vehicleId', '==', this.vehicleId), where('docMasterId', '==', docId)]
        await this.validationService.checkDuplicationOnCreate(
          'documentSchedule',
          'docMasterId',
          this.docScheduleForm.controls['docMasterId'],
          queries
        );;
      }
      if (this.data.action === 'edit') {
        const queries = [where('vehicleId', '==', this.vehicleId), where('docMasterId', '==', docId), where(documentId(), '!=', this.data?.id)]
        await this.validationService.checkDuplicationWhileUpdate(
          'documentSchedule',
          'docMasterId',
          this.docScheduleForm.controls['docMasterId'],
          queries
        );
      }
    }
  }
}
