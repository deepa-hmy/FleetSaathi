import { Component, Inject, OnInit, ViewChild, OnDestroy, ElementRef, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import * as moment from 'moment';
import { firstValueFrom, forkJoin, Subject, take, takeUntil } from 'rxjs';
import { MatInput } from '@angular/material/input';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import {
  MAT_DATE_LOCALE,
  MAT_DATE_FORMATS,
  DateAdapter,
} from '@angular/material/core';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { DocumentMasterService } from '../../document-master/document-master.service';
import { NewFileManagerComponent } from 'src/app/shared/components/file-manager/file-manager.component';
import { EmployeeMasterService } from 'src/app/modules/employee-master/employee-master.service';
import { DocumentService } from '../document.service';
import { DocumentRenewalModel } from 'src/app/shared/interfaces/document-renewal-model';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { DocumentSchedule } from 'src/app/shared/interfaces/document-schedule';
import { DocumentScheduleService } from '../../document-schedule/document-schedule.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { MAT_MOMENT_DATE_ADAPTER_OPTIONS, MomentDateAdapter } from '@angular/material-moment-adapter';
import { MY_FORMATS } from '../../employee-master/employee-master.component';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ValidationService } from '@app/shared/services/validation.service';

@Component({
  selector: 'app-document-renewal-form',
  templateUrl: './document-renewal-form.component.html',
  styleUrls: ['./document-renewal-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class DocumentRenewalFormComponent implements OnInit, OnDestroy {
  // Variables
  maxDate: Date;
  hasChange = false;
  showLoader = false;
  docRenewalForm: FormGroup;
  action: string;
  vehicleId: string | null = null;
  docMasterId: string | null = null;
  documentData: any | null = null;
  id: string | null = null;
  documentRenewalData: any | null = null

  // Select Vehicle
  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('autoInput2') autoInput2: ElementRef;
  @ViewChild('filterValue1') filterValue1: any;
  selectedVehicle: any;
  tempVehicleList: any = [];
  vehicleList: any = [];
  // @ViewChild(MatInput, { static: false }) firstInput: MatInput;

  // Subscriptions
  destroy$: Subject<boolean> = new Subject<boolean>();

  // Employees data
  allEmployees: EmployeeMaster[] = [];
  loggedInUserId: string | undefined = '';

  // Select Document
  @ViewChild('filterValue2') filterValue2: any;
  selectedDocument: any;
  allDocumentTitles: any[] = [];
  copyDocumentTitls: any[] = [];
  tempDocumentTitlesList: any[] = [];
  docMasterData: DocumentData | null;
  documentName: any;
  // Config
  documentTypes: any = [];
  driverName: string | null = null;
  driverImg: string | null = null;
  licenceNo: string | null = null;
  driverIssueDate: Date | null = null;
  driverValidTill: Date | null = null;
  constructor(
    private dialog: MatDialog,
    private dialogRef: MatDialogRef<DocumentRenewalFormComponent>,
    private fb: FormBuilder,
    public vehicleService: VehicleRegisterService,
    public documentMasterService: DocumentMasterService,
    private documentService: DocumentService,
    private documentScheduleService: DocumentScheduleService,
    public toasterService: ToasterService,
    private authService: AuthService,
    private backendService: BackendService,
    private cdref: ChangeDetectorRef,
    public validationService: ValidationService,
    private employeeMasterService: EmployeeMasterService,

    @Inject(MAT_DIALOG_DATA)
    public data: {
      type: string;
      action: string;
      vehicleId: string;
      docMasterId: string;
      documentData: any;
      hasAuthortiyToUpdate: boolean;
      documents: any;
      documentTypes: any;
      id: string;
    
      // ✅ DRIVER SUPPORT
      isDriver?: boolean;
      driver?: string;
      driverImg?: string;
      licenceNo?: string;
    }
  ) {
    console.log("dialog data", data);
    this.action = data.action ?? 'create';
    this.vehicleId = data.vehicleId;
    this.docMasterId = data.docMasterId;
    this.documentData = data.documentData;
    this.maxDate = new Date();
    this.docRenewalForm = this.fb.group({
      vehicleId: [null, Validators.required],
      // docMasterId: [null, this.data.action === 'create' ? Validators.required : []],
      docMasterId: [{ value: null, disabled: true }, Validators.required],
      title: [null],
      // type: fb.control({ value: null, disabled: true }),
      type: [null, Validators.required],
      receiptNumber: [null, Validators.required],
      receiptDate: [new Date(), Validators.required],
      validityPeriodFromDate: [null, [Validators.required]],
      validityPeriodToDate: [null, Validators.required],
      renewalCost: [null, Validators.required],
      otherCharges: [null],
      document: [[], Validators.compose([])],
      documentName: [[],],
      purchaseReceipt: [[], Validators.compose([])],
      others: [[], Validators.compose([])],
      remarks: [null],
      createdAt: [new Date()],
      updatedAt: [new Date()]
    });

  }

  async ngOnInit() {
    // if(this.data?.action === 'edit' || this.data?.action === 'view'){
    //   this.validationService.showLoader = true;
    // }
    await this.initailizeData()
    if (this.data?.isDriver && this.data?.documentData?.licenceNo) {

      const licence = this.data.documentData.licenceNo;
    
      this.employeeMasterService
        .getAllEmployeeMaster('both', 'driver')
        .subscribe((drivers: any[]) => {
    
          const driver = drivers.find(d => d.licenceNo === licence);
    
          if (driver) {
            this.driverName = driver.name;
            this.driverImg = driver.profileImg;
            this.licenceNo = driver.licenceNo;
          
            this.driverIssueDate = driver.issueDate?.toDate?.() || driver.issueDate;
            this.driverValidTill = driver.validTill?.toDate?.() || driver.validTill;
          }
    
        });
    
    }
    if (this.docRenewalForm) {
      const docControl = this.docRenewalForm.get('docMasterId')

      if (docControl) {
        docControl.valueChanges.subscribe(value => {
          // this.documentService.getAllDocumentMaster("active").subscribe(data => {
          // console.log("filter  this.allDocumentTitles", this.allDocumentTitles);
          this.allDocumentTitles = this.filterOptions(this.copyDocumentTitls, value, 'docs');

          // });
        });
      }
    }
    this.docRenewalForm.controls['type'].disable()

    console.log("new Date().getTime()", new Date().getTime());

    if (this.action !== 'view' && this.action !== 'edit')
      // setTimeout(() => {
      //   this.firstInput.focus({ preventScroll: true });
      // }, 200);
      this.docRenewalForm.valueChanges.pipe(takeUntil(this.destroy$)).subscribe({
        next: () => {
          this.hasChange = true;
        },
      });

    // Check If Form is in edit mode
    if (this.data.action === 'edit' && this.data.type == null) {
      console.log("this.data?.vehicleId, this.data?.docMasterId", this.data?.vehicleId, this.data?.docMasterId)
      this.documentService.getDocumentScheduleByVehicleIdAndDocumentMasterId(
        this.data?.vehicleId, this.data?.docMasterId).pipe(take(1))
        .subscribe((data: DocumentData[]) => {
          this.documentRenewalData = data[data.length - 1] as DocumentRenewalModel;
          if (this.documentTypes && this.allDocumentTitles) {
            console.log("documentRenewalData", this.documentRenewalData)
            this.selectedVehicle = this.vehicleList.find((x: { id: any; }) => x.id == this.data.vehicleId);
            this.selectedDocument = this.allDocumentTitles.find((x: { id: any; }) => x.id == this.documentRenewalData.docMasterId);
            const type = this?.data?.documentTypes.find((x: any) => x.id === this.documentRenewalData?.type)
            console.log("type", type)
            console.log("this?.selectedDocument", this?.selectedDocument)

            this.hasChange = false;
            if (data.length == 0) {
              this.action = 'create';
              this.docRenewalForm.patchValue({
                vehicleId: this.data.vehicleId,
                docMasterId: this.selectedDocument.title
              });
              // this.handleDocMasterChange(this.data.docMasterId);
              this.selectedRenewalDate(this.data?.documentData);

            } else {
              this.action = 'edit';
              this.formatDates(this.documentRenewalData);

              // this.docRenewalForm?.controls['type']?.setValue(this?.selectedDocument?.title)

              this.docRenewalForm.patchValue({
                vehicleId: this.documentRenewalData.vehicleId ?? null,
                docMasterId: this?.selectedDocument?.title ?? null,
                type: type?.value ?? null,
                receiptDate: this.documentRenewalData?.receiptDate ?? new Date(),
                renewalCost: this.documentRenewalData?.renewalCost ?? null,
                others: this.documentRenewalData.others ?? null,
                remarks: this.documentRenewalData.remarks ?? null,
              });
              this.docRenewalForm.controls['docMasterId'].disable()
              this.docRenewalForm.controls['type'].disable()
              console.log("this.docRenewalForm.value on edit and null", this.docRenewalForm.getRawValue())
              // this.handleDocMasterChange(this.data.docMasterId);
              this.selectedRenewalDate(this.documentRenewalData);
            }
          }
        });

      this.hasChange = false;
      this.validationService.showLoader = false;

    }
    else if (this.data.action === 'edit' && this.data.type === 'editDocument') {
      this.action = 'edit';
      let documentRenewalData = await this.documentService.getDocumentRenewal(this.data.id)
      console.log("documentRenewalData", documentRenewalData);
      this.docRenewalForm.patchValue(documentRenewalData as any)

      this.vehicleList = await firstValueFrom(this.backendService?.getAllVehicleMasterOfLoggedInUser());
      this.selectedVehicle = this.vehicleList.find((x: { id: any; }) => x.id == this.documentData.vehicleId);
      this.selectedDocument = this.data.documents.find((x: any) => x.id == documentRenewalData?.['docMasterId']);
      const type = this.data?.documentTypes.find((x: any) => x.id === documentRenewalData?.['type'])
      console.log("this.selectedDocument", this.selectedDocument);

      this.docRenewalForm.patchValue({
        vehicleId: this.documentData.vehicleId ?? null,
        docMasterId: this.selectedDocument.title ?? null,
        title: this.documentData.title ?? null,
        type: type?.value ?? null,
        receiptDate: documentRenewalData?.['receiptDate'] instanceof Timestamp ? documentRenewalData?.['receiptDate'].toDate() : documentRenewalData?.['receiptDate'],
        validityPeriodFromDate: documentRenewalData?.['validityPeriodFromDate'] instanceof Timestamp ? documentRenewalData?.['validityPeriodFromDate'].toDate() : documentRenewalData?.['validityPeriodFromDate'],
        validityPeriodToDate: documentRenewalData?.['validityPeriodToDate'] instanceof Timestamp ? documentRenewalData?.['validityPeriodToDate'].toDate() : documentRenewalData?.['validityPeriodToDate']
      });

      this.docRenewalForm.controls['docMasterId'].disable()

      this.hasChange = false;
      this.validationService.showLoader = false;

    }
    else if (this.data.action === 'view') {
      this.action = 'view';
    
      let documentRenewalData = await this.documentService.getDocumentRenewal(this.data.id);
    
      // 🔹 Merge driver + vehicle sources
      const doc = documentRenewalData || this.data?.documentData;
    
      this.vehicleList = await firstValueFrom(
        this.backendService?.getAllVehicleMasterOfLoggedInUser()
      );
    
      this.selectedVehicle = this.vehicleList.find(
        (x: { id: any }) => x.id == doc?.vehicleId
      );
    
      const docId = doc?.docMasterId;
      this.selectedDocument = this.data.documents.find(
        (x: any) => x.id === docId
      );
    
      const type = this.data?.documentTypes.find(
        (x: any) => x.id === doc?.type
      );
    
      this.docRenewalForm.patchValue({
      
        vehicleId: doc?.vehicleId ?? null,
        docMasterId: this.selectedDocument?.title ?? null,
        title: doc?.title ?? null,
        type: type?.value ?? null,
        receiptNumber: doc?.receiptNumber ?? null,
        receiptDate:
          doc?.receiptDate instanceof Timestamp
            ? doc.receiptDate.toDate()
            : doc?.receiptDate,
      
            validityPeriodFromDate:
            this.data?.isDriver
              ? this.driverIssueDate
              : (doc?.validityPeriodFromDate instanceof Timestamp
                  ? doc.validityPeriodFromDate.toDate()
                  : doc?.validityPeriodFromDate),
          
          validityPeriodToDate:
            this.data?.isDriver
              ? this.driverValidTill
              : (doc?.validityPeriodToDate instanceof Timestamp
                  ? doc.validityPeriodToDate.toDate()
                  : doc?.validityPeriodToDate)

          
      
      });
      this.docRenewalForm.disable();
      this.hasChange = false;
      this.validationService.showLoader = false;
    }
  } 


  async initailizeData() {
    this.vehicleList = await firstValueFrom(this.backendService?.getAllVehicleMasterOfLoggedInUser())

    this.documentTypes = await firstValueFrom(this.documentMasterService.getAllDocumentTypes())

    // this.documentService.getAllDocumentMaster().subscribe({ next: res => { this.allDocumentTitles = res; } });

    this.allDocumentTitles = await firstValueFrom(this.documentService.getAllDocumentMaster("Active"))
    this.copyDocumentTitls = [... this.allDocumentTitles]


    console.log("allDocumentTitles in constr", this.allDocumentTitles);

    let res = await firstValueFrom(this.documentService.getAllEmployees())
    console.log("res of getAllEmployees", res);

    this.allEmployees = res.filter((x: any) => {
      return x['type'] === 'employee' && x.status === 'Active';
    });
    console.log("this.allEmployees", this.authService.userSubject.getValue()?.uid);
    this.loggedInUserId = this.authService.userSubject.getValue()?.uid;
    // this.loggedInUserId = this.allEmployees.find((x: any) => x.uid == this.authService.userSubject.getValue()?.uid)?.id;
    console.log("this.loggedInUserId", this.loggedInUserId);

  }

  // initailizeData() {
  //   forkJoin({
  //     vehicleList: firstValueFrom(this.backendService?.getAllVehicleMasterOfLoggedInUser()),
  //     documentTypes: firstValueFrom(this.documentMasterService.getAllDocumentTypes()),
  //     allDocumentTitles: firstValueFrom(this.documentService.getAllDocumentMaster("active")),
  //     allEmployees: firstValueFrom(this.documentService.getAllEmployees())
  //   }).subscribe(
  //     (results) => {
  //       this.vehicleList = results?.vehicleList ?? [];
  //       this.documentTypes = results?.documentTypes ?? [];
  //       this.allDocumentTitles = results?.allDocumentTitles ?? [];
  //       this.copyDocumentTitls = results?.allDocumentTitles ?? [];


  //       console.log("documentTypes", this.documentTypes);
  //       console.log("this.data123", this.allDocumentTitles);

  //       // Filtering active employees
  //       this.allEmployees = results?.allEmployees.filter((x: any) => x.type === 'employee' && x.status === 'Active');

  //       console.log("this.allEmployees", this.authService.userSubject.getValue()?.uid);

  //       // Get logged-in user ID
  //       this.loggedInUserId = this.allEmployees.find((x: any) =>
  //         x.uid === this.authService.userSubject.getValue()?.uid
  //       )?.id;

  //       console.log("this.loggedInUserId", this.loggedInUserId);

  //     },
  //     (error) => {
  //       console.error('Error initializing data:', error);
  //     }
  //   );
  // }


  async onOptionSelected(event: any, controlName: string) {
    const tempValue = event.option.value;
    console.log("allDocumentTitles", this.allDocumentTitles);
    this.selectedDocument = this.allDocumentTitles.find(x => x.title === tempValue);
    // this.docRenewalForm.patchValue({
    //   docMasterId: this.selectedDocument.id,
    // })
    this.handleDocMasterChange(this.selectedDocument.id);

    console.log("tempValue", tempValue);
  }

  // if (controlName === 'make') {
  //   this.vehicleForm.controls['modelListId'].setValue(null)
  //   // this.vtmService.vehicleTypeMaster$.subscribe(data => {
  //   //   console.log("filterOptions",data);
  //   //   this.makeList = this.filterOptions(data, tempValue, 'make');
  //   //   // console.log("filter citycontrol1",this.options);
  //   // });
  //   console.log("inside make", this.makeList);

  //   // this.vtmService.vehicleTypeMaster$.subscribe((data) => {
  //   //   let entry = data.find((item) => item['makeId'] === tempValue)
  //   //   // console.log("entry", entry);
  //   //   this.vehicleTypeMaster = entry
  //   // })
  //   this.vtmService.vehicleMakes$.subscribe(async data => {
  //     let filterMakeListData = await data.filter((item: any) => item.id === tempValue)

  //     console.log("filterMakeListData", filterMakeListData);
  //     this.vehicleForm.controls['makeListId'].setValue(filterMakeListData[0]?.['value'])
  //   })



  // await this.vtmService.vehicleModels(tempValue)

  // this.modelData = data;
  // console.log("vehicleModel", this.vehicleModel);
  // let filterModelsData = this.vtmData.filter(item => item.makeId === tempValue && item.status == "Active");
  // console.log("filterModelsData", filterModelsData);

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

  //    if (controlName === 'model') {
  //   this.vehicleForm.controls['vehicleTypeMasterCategory'].setValue(null)
  //   console.log("this.modelData", this.modelData);
  //   this.selectedModelToVehicleTypeMasterCategory(tempValue)
  //   // let data = this.modelData.filter(item => item.id === tempValue)
  //   let data = this.vehicleModel.filter(item => item.id === tempValue)
  //   console.log("modelData", data);
  //   this.vehicleForm.controls['modelListId'].setValue(data[0]?.value)
  // }

  // if (controlName === 'vehicleLocation') {
  //   let filterLocationData = this.locationMaster.filter(item => item.id == tempValue)
  //   console.log("filterLocationData", filterLocationData);
  //   this.vehicleForm.controls['locationId'].patchValue(filterLocationData[0]?.locationName)
  // }



  onFilterApplied(flag: string) {
    if (flag === 'filterValue1') {
      const filterText = (
        this.filterValue1?.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();
      this.tempVehicleList = this.vehicleList.filter(
        (x: any) =>
          (x.yearOfManufacture &&
            x.yearOfManufacture
              .toString()
              .trim()
              .toLowerCase()
              .includes(filterText)) ||
          x.make.trim().toLowerCase().includes(filterText) ||
          x.model.trim().toLowerCase().includes(filterText) ||
          x.numberPlate.trim().toLowerCase().includes(filterText) ||
          x.vehicleTypeMaster.trim().toLowerCase().includes(filterText)
      );
    }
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

  // otherCharges: this.documentRenewalData?.otherCharges ?? null,
  // receiptNumber: this.documentRenewalData.receiptNumber,conb
  // validityPeriodFromDate: this.documentRenewalData.validityPeriodFromDate,
  // validityPeriodToDate: this.documentRenewalData.validityPeriodToDate,
  // document: this.documentRenewalData.document,
  // purchaseReceipt: this.documentRenewalData.purchaseReceipt,
  // createdAt: this.documentRenewalData.createdAt

  // this.docRenewalForm.controls['docMasterId'].disable()
  //   this.docRenewalForm.controls['type'].disable()
  //   console.log("this.docRenewalForm.value on edit and null", this.docRenewalForm.value)
  //   // this.handleDocMasterChange(this.data.docMasterId);


  checkhasAuthortiyToUpdate() {
    return !this.data.hasAuthortiyToUpdate;
  }

  // Select Vehicle
  async onInputFocus(flag: string) {
    if (flag === 'filterValue1') {
      this.tempVehicleList = this.vehicleList;
    }
  }

  onInputBlur(flag: string) {
    if (flag === 'filterValue1') {
      if (this.filterValue1) {
        this.filterValue1.nativeElement.value = '';
      }
    }
  }

  deSelectVehicle(element: any) {
    this.selectedVehicle = undefined;
    this.docRenewalForm.patchValue({
      vehicleId: null,
      docMasterId: null,
      title: null,
      type: null
    });
    this.docRenewalForm.get('docMasterId')?.disable();
    this.allDocumentTitles = [...this.copyDocumentTitls];
    this.tempVehicleList = this.vehicleList;
  }

  applyFilter(event: Event, flag: string) {
    if (flag === 'filterValue1') {
      const filterText = (
        this.filterValue1.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();
      this.tempVehicleList = this.vehicleList.filter(
        (x: any) =>
          (x.yearOfManufacture &&
            x.yearOfManufacture
              .toString()
              .trim()
              .toLowerCase()
              .includes(filterText)) ||
          x.make.trim().toLowerCase().includes(filterText) ||
          x.model.trim().toLowerCase().includes(filterText) ||
          x.numberPlate.trim().toLowerCase().includes(filterText) ||
          x.vehicleTypeMaster.trim().toLowerCase().includes(filterText)
      );
    }
  }

  // Selected Vehicle Change
  selectVehicle(element: any) {
    this.selectedVehicle = element;
    this.docRenewalForm.patchValue({
      vehicleId: this.selectedVehicle.id,
    });
    this.docRenewalForm.get('docMasterId')?.enable();
    this.tempVehicleList = [];
    // this.filterValue1.nativeElement.value = '';
    this.updateDocumentData();
  }

  handleInvalidVehicle() {
    this.toasterService.showToaster('Vehicle not found');
    this.docRenewalForm.patchValue({ vehicleId: null });
  }

  // Select Document
  async onInputFocusDocument(flag: string) {
    if (flag === 'filterValue2') {
      this.tempDocumentTitlesList = this.allDocumentTitles;
    }
  }

  onInputBlurDocument(flag: string) {
    if (flag === 'filterValue2') {
      this.filterValue2.nativeElement.value = '';
    }
  }

  deSelectDocument(element: any) {
    this.selectedDocument = undefined;
    this.docRenewalForm.patchValue({
      docMasterId: null,
      title: null,
      type: null
    });
    this.tempDocumentTitlesList = this.allDocumentTitles;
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
    this.docRenewalForm.patchValue({
      docMasterId: this.selectedDocument.id,
    });
    this.tempDocumentTitlesList = [];
    this.filterValue2.nativeElement.value = '';
    this.handleDocMasterChange(this.selectedDocument.id);
  }

  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
    if (control === 'autoInput2') this.autoInput2.nativeElement.select();
  }
  // Upload File
  triggerFileUpload() {
    this.openUploadFileDialog('200ms', '100ms');
  }

  openUploadFileDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    let titleId = this.allDocumentTitles.find((x: any) => x.title == this.docRenewalForm.getRawValue()?.docMasterId)?.id;
    console.log("this.docRenewalForm.value.vehicleId", this.docRenewalForm.value?.vehicleId);
    console.log("this.docRenewalForm.value.docMasterId", this.docRenewalForm.getRawValue()?.docMasterId);
    console.log("titleId", titleId);
    if (titleId == undefined) {
      this.toasterService.showToaster("Please Select Document Title");
      return;
    }
    let rawDocName = this.docRenewalForm.getRawValue()?.docMasterId ?? '';
    let date = this.docRenewalForm.get('validityPeriodToDate')?.value;
    if (moment.isMoment(date)) {
      date = date.toDate();
    }
    if (typeof date === "string") {
      date = new Date(date)
    }
    if (!date) {
      this.toasterService.showToaster(`Please Fill All Details`);
    }
    let fileName = this.getFileName(rawDocName, this.selectedVehicle.numberPlate, date);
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
        document: this.docRenewalForm.getRawValue()?.docMasterId,
        [this.documentName]: this.docRenewalForm.value.documentName,
        // purchaseReceipt: this.docRenewalForm.value.purchaseReceipt,
        others: this.docRenewalForm.value.others
      },
      data: {
        module: 'document',
        page: 'documentRenewalForm',
        vehicleId: this.docRenewalForm.value.vehicleId,
        documentId: titleId,
        fileName: fileName,
        action: this.action,
        uploadedBy: this.loggedInUserId
      },
      tags: [
        'Document Renewal Form',
        this.selectedVehicle.numberPlate,
        new Date(),
      ]
    };
    const dialogRef = this.dialog.open(NewFileManagerComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      this.docRenewalForm.patchValue({
        document: result.document ? result.document : [],
        purchaseReceipt: result.purchaseReceipt ? result.purchaseReceipt : [],
        others: result.others ? result.others : [],
        documentName: result[this.documentName] ?? []
      });
    });
  }
  // End Upload File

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

  // Get Document Schedule Data For Update After Selecting the Vehicle & Doc Master
  updateDocumentData() {

    if (!this.selectedDocument?.id ||
      !this.docRenewalForm.get('vehicleId')?.value) {

      this.changevalidityPeriodToDateValue();
      return;
    }

    this.documentService
      .getDocumentScheduleByVehicleIdAndDocumentMasterId(
        this.docRenewalForm.get('vehicleId')?.value,
        this.selectedDocument?.id
      )
      .subscribe((data: DocumentData[]) => {
        console.log("updateDocumentData", data);
        this.documentData = data?.[0] ?? null;
        this.changevalidityPeriodToDateValue();
      });
  }


  // Selected Doc Master Change
  handleDocMasterChange(event: string) {
    console.log('selectedDocMaster', event);
    this.documentMasterService.getDocumentMaster(event).then(docMaster => {
      console.log("docMaster", docMaster);

      const docType = this.documentTypes.find((x: any) => x.id === docMaster!['type'])
      console.log("docType", docType);
      this.docRenewalForm.controls['type'].setValue(docType?.['value'])
      this.docRenewalForm.patchValue({
        renewalFrequency: docMaster?.['renewalFrequency'],
        renewalPeriod: docMaster?.['renewalPeriod'],
      });

      console.log("handleDocMasterChangeForm", this.docRenewalForm.value);
      this.updateDocumentData();
    });
  }


  // docMasterId: event,
  // title: event,
  // type: docType?.['value'],
  // type: docMaster?.['type'],

  // Change Validity Period To Date Value
  changevalidityPeriodToDateValue() {
    console.log("this.selectedDocument.id", this?.selectedDocument?.id);
    if (this.docRenewalForm.get('docMasterId')?.value != null) {

      if (this.action == 'create') {
        this.documentMasterService.getDocumentMaster(this.selectedDocument.id).then(docMaster => {
          this.docMasterData = docMaster;
          console.log("docMaster", docMaster);
          let renewalPeriod = 'days';
          if (docMaster?.['renewalPeriod'] == 365) {
            renewalPeriod = 'years';
          } else if (docMaster?.['renewalPeriod'] == 30) {
            renewalPeriod = 'months';
          } else if (docMaster?.['renewalPeriod'] == 1) {
            renewalPeriod = 'days';
          }

          console.log("docMaster?.['renewalPeriod']", docMaster?.['renewalPeriod']);
          console.log("renewalPeriod", renewalPeriod);
          if (this.docRenewalForm.get('validityPeriodFromDate')?.value != null) {
            const validityPeriodFromDate = this.docRenewalForm.get('validityPeriodFromDate')?.value;
            console.log("validityPeriodFromDate", validityPeriodFromDate);
            const renewalFrequency = docMaster?.['renewalFrequency'];
            console.log("renewalFrequency", renewalFrequency);
            const validityPeriodToDate = moment(validityPeriodFromDate).add(renewalFrequency, renewalPeriod).subtract(1, 'days');
            this.docRenewalForm.patchValue({
              validityPeriodToDate: validityPeriodToDate.toDate()
            });
          } else {
            const renewalFrequency = docMaster?.['renewalFrequency'];
            if (this.documentData != null && this.documentData != undefined) {
              const today = moment(new Date().setHours(0, 0, 0, 0));
              // const validityPeriodFromDate = moment(this.documentData?.nextRenewal.toDate()).add(1, 'days');
              const validityPeriodFromDate = moment(today);
              const validityPeriodToDate = moment(validityPeriodFromDate.toDate()).add(renewalFrequency, renewalPeriod).subtract(1, 'days');
              this.docRenewalForm.patchValue({
                validityPeriodFromDate: validityPeriodFromDate.toDate(),
                validityPeriodToDate: validityPeriodToDate.toDate()
              });
            } else {
              const validityPeriodToDate = moment(new Date()).add(renewalFrequency, renewalPeriod).subtract(1, 'days');
              this.docRenewalForm.patchValue({
                validityPeriodFromDate: moment().toDate(),
                validityPeriodToDate: validityPeriodToDate.toDate()
              });
            }
          }
        });
      }
      else {
        let formData = this.docRenewalForm.getRawValue();
        const filterdocTitle = this.data?.documents.find((x: any) => x.title == formData?.docMasterId);
        const filterdoctype = this?.data?.documentTypes.find((x: any) => x.value == formData?.type)
        console.log("changevalidityPeriodToDateValue on else condition", formData)
        this.documentService.getScheduleByVehIdAndDocIdAndType(formData?.vehicleId, filterdocTitle?.id, filterdoctype?.id).pipe(take(1)).subscribe(async (data) => {
          // Update the dataArray with new values
          console.log("changevalidityPeriodToDateValue data in get document", data);
          this.documentData = data?.[0];

          let renewalPeriod = 'days';
          if (this.documentData?.['renewalPeriod'] == 365) {
            renewalPeriod = 'years';
          } else if (this.documentData?.['renewalPeriod'] == 30) {
            renewalPeriod = 'months';
          } else if (this.documentData?.['renewalPeriod'] == 1) {
            renewalPeriod = 'days';
          }

          console.log("renewalFrequency", this.documentData?.['renewalFrequency']);

          if (this.docRenewalForm.get('validityPeriodFromDate')?.value != null) {
            const validityPeriodFromDate = this.docRenewalForm.get('validityPeriodFromDate')?.value;
            console.log("validityPeriodFromDate", validityPeriodFromDate);
            const renewalFrequency = this.documentData?.['renewalFrequency'];
            const validityPeriodToDate = moment(validityPeriodFromDate).add(renewalFrequency, renewalPeriod).subtract(1, 'days');
            this.docRenewalForm.patchValue({
              validityPeriodToDate: validityPeriodToDate.toDate()
            });
          }

          // await this.selectedRenewalDate(documentData)

        })
      }

    } else {
      if (this.docRenewalForm.get('validityPeriodFromDate')?.value != null) {
        const validityPeriodFromDate = this.docRenewalForm.get('validityPeriodFromDate')?.value;
        const validityPeriodToDate = moment(validityPeriodFromDate).add(29, 'days');
        this.docRenewalForm.patchValue({
          validityPeriodToDate: validityPeriodToDate.toDate()
        });
      } else {
        const validityPeriodToDate = moment(new Date()).add(29, 'days');
        this.docRenewalForm.patchValue({
          validityPeriodFromDate: moment().toDate(),
          validityPeriodToDate: validityPeriodToDate.toDate()
        });
      }
    }
  }

  // Submit Form
  handleSubmit() {

    // console.log('FORM', this.docRenewalForm.value);

    let documentName = this.docRenewalForm.controls['docMasterId'].value;
    let docType = this.docRenewalForm.controls['type'].value;
    console.log('documentName', documentName);
    console.log('docType', docType);

    const filterdocTitle = this.allDocumentTitles.find((x: any) => x.title == documentName);
    const filterdoctype = this.documentTypes.find((x: any) => x.value == docType)

    console.log('filterdocTitle', filterdocTitle);
    console.log('filterdoctype', filterdoctype);

    this.docRenewalForm.patchValue({
      docMasterId: filterdocTitle?.id,
      type: filterdoctype?.id,
    })


    const formData = { ...this.docRenewalForm.getRawValue() }; // Clone to avoid mutability issues
    this.convertMomentToDate(formData);

    console.log("formData", formData)

    if (this.data.action === 'create') {
      console.log("inside if edit condtion");
      this.createDocumentRenewal();
      console.log("this.documentData", this.documentData);
      // if (this.documentData != null && this.documentData != undefined) { //  Document Renewal contain the data or not 
      //   console.log("this.documentData != null && this.documentData != undefined");
      //   // this.updateDocumentSchedule();
      // }
    }
    else if (this.data.action === 'edit' && this.data.type == null) {
      console.log("inside else if edit condtion", this.docRenewalForm.controls['title'].value);
      // let docMasterId = this.data.documentData.docMasterId
      // console.log("docMasterId", docMasterId);
      // this.docRenewalForm.controls['docMasterId'].setValue(docMasterId) // comment 3 line code 
      this.docRenewalForm.controls['docMasterId'].setValue(this.data.docMasterId)
      this.docRenewalForm.controls['title'].setValue(this.data.docMasterId)

      console.log("formData of edit", formData);
      // this.updateDocumentRenewal();
      this.updateDocumentSchedule(formData);
    }
    else if (this.data.action === 'edit' && this.data.type == 'editDocument') {
      // this.docRenewalForm.controls['docMasterId'].setValue(this.data.docMasterId)
      console.log("formData of edit with type", formData, this.data.docMasterId);
      console.log("inside else if edit condtion");
      // this.updateDocumentRenewal();
      this.updateDocumentAndRenewalSchedule(formData);
    }
  }

  // Convert Moment To Date 
  // convertMomentToDate(obj: any) {
  //   for (const prop in obj) {
  //     if (Object.prototype.hasOwnProperty.call(obj, prop)) {
  //       if (obj[prop] instanceof moment) {
  //         obj[prop] = obj[prop].toDate();
  //       } else if (typeof obj[prop] === 'object') {
  //         this.convertMomentToDate(obj[prop]);
  //       }
  //     }
  //   }
  // }


  isMoment(value: any): boolean {
    return moment.isMoment(value); // Ensures proper moment detection
  }


  // convertMomentToDate(obj: any) {
  //   if (obj === null || obj === undefined) {
  //     return;
  //   }

  //   for (const prop in obj) {
  //     if (Object.prototype.hasOwnProperty.call(obj, prop)) {
  //       const value = obj[prop];
  //       if (this.isMoment(value)) {
  //         obj[prop] = value.toDate();
  //       } else if (typeof value === 'object') {
  //         this.convertMomentToDate(value);
  //       }
  //     }
  //   }
  // }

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


  // Create Document Renewal
  createDocumentRenewal() {
    // const formValues = this.docRenewalForm.value;
    // console.log("formValues createDocumentRenewal", formValues);
    // // formValues['docMasterId'] = 
    // console.log("createDocumentRenewal this.docRenewalForm.get('docMasterId')?.value", this.docRenewalForm.get('docMasterId')?.value)

    // // Convert receiptDate if it's a Moment.js object
    // if (formValues.receiptDate && moment.isMoment(formValues.receiptDate)) {
    //   formValues.receiptDate = formValues.receiptDate.toDate();
    // }
    const formValues = this.docRenewalForm.getRawValue();

    let filterData = this.allDocumentTitles.find(item => item?.id == formValues?.docMasterId)

    const logDesc = filterData?.title + ' document for vehicle (' + this.selectedVehicle.numberPlate + ') renewed.';



    // const type = this.documentTypes.find((x: any) => x.value === this.docRenewalForm.get('type')?.value)
    // if (type) {
    //   formValues.type = type?.id
    // }

    // if (filterData) {
    //   console.log("createDocumentRenewal documentId", filterData);
    //   this.docRenewalForm.controls['docMasterId'].setValue(filterData.id)
    // }

    // formValues.lastRenewed = formValues.lastRenewal
    // console.log("createDocumentRenewal formData Before:", formValues);
    this.convertMomentToDate(formValues)
    console.log("createDocumentRenewalformData After:", formValues);
    console.log("logDesc After:", logDesc);

    this.documentService
      .createDocumentRenewal(<DocumentRenewalModel>{ ...formValues, type: this.docRenewalForm.get('type')?.value },
        logDesc
      )
      .then((success: any) => {
        this.showLoader = false;
        if (success) {
          this.dialogRef.close();

          console.log("vehicleId", formValues?.vehicleId);
          console.log("docMasterId", formValues?.docMasterId);
          console.log("docMasterType", formValues?.type);

          if (this?.data?.type == null && this?.data?.action == 'create') {
            console.log("type == null && action == 'create'")
            this.documentService.getDocumentScheduleByVehicleIdAndDocumentMasterId(formValues?.vehicleId, formValues?.docMasterId)
              .pipe(take(1)) // it only processes the first emission and then unsubscribes, preventing infinite loops or repeated subscriptions
              .subscribe(async (data) => {
                console.log("data", data);

                if (data.length > 0) {
                  // Update the dataArray with new values
                  const updatedDataArray = data.map(item => ({
                    ...item,
                    lastRenewed: formValues.validityPeriodFromDate,
                    nextRenewal: formValues.validityPeriodToDate
                  }));

                  const formValueData = updatedDataArray.reduce((accumulator: any, currentObject: any) => {
                    return { ...accumulator, ...currentObject };
                  }, {});

                  console.log('mergedObject', formValueData);

                  try {
                    const checkUpdate = await this.documentService.updateDocumentScheduleByVehicleIdAndDocumentMasterId(formValueData.id, formValueData);
                    console.log("checkUpdate--", checkUpdate);

                    // Assuming resetForm doesn't cause re-subscription
                    this.resetForm();
                  } catch (error) {
                    console.error("Update failed", error);
                  }

                } else {
                  // Transform form values to match the new structure
                  const updatedValues = {
                    docMasterId: formValues?.docMasterId ?? null,
                    lastRenewed: formValues?.validityPeriodFromDate ?? null,
                    nextRenewal: formValues?.validityPeriodToDate ?? null,
                    renewalCost: formValues?.renewalCost ?? null,
                    renewalFrequency: this.docMasterData!['renewalFrequency'] ?? 1,
                    renewalPeriod: this.docMasterData!['renewalPeriod'] ?? '30',
                    docStatus: 'COMPLETED',
                    title: this.docMasterData!['title'] ?? null,
                    type: this.docMasterData!['type'] ?? null,
                    status: 'Active',
                    vehicleId: formValues?.vehicleId ?? null,
                  };

                  try {
                    const data = await this.documentScheduleService.createDocumentSchedule(updatedValues, logDesc);
                    console.log("createDocumentSchedule", data);

                    if (data) {
                      // Assuming resetForm doesn't cause re-subscription
                      this.resetForm();
                    }
                  } catch (error) {
                    console.error("Create failed", error);
                  }
                }
              });

          }

        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }





  selectedRenewalDate(documentData: any) {
    console.log("documentData", documentData);

    // if (documentData) {
    //   if (documentData.renewalFrequency == 365) {
    //     renewalPeriod = 'years';
    //   } else if (documentData.renewalFrequency == 30) {
    //     renewalPeriod = 'months';
    //   } else if (documentData.renewalFrequency == 1) {
    //     renewalPeriod = 'days';
    //   }

    //   const lastRenewal = this.docRenewalForm.get('validityPeriodToDate')?.value ?? new Date();
    //   console.log("lastRenewal", lastRenewal)
    //   const renewalFrequency = documentData?.renewalFrequency;
    //   const nextRenewal = moment(lastRenewal).add(renewalFrequency, renewalPeriod).subtract(1, 'days');
    //   console.log("nextRenewal Before:", nextRenewal);
    //   documentData.lastRenewed = lastRenewal
    //   documentData.nextRenewal = nextRenewal?.toDate()
    //   console.log("nextRenewal After:", documentData);

    //   this.docRenewalForm.patchValue({
    //     validityPeriodFromDate: moment(lastRenewal)?.toDate(),
    //     validityPeriodToDate: nextRenewal?.toDate()
    //   });
    // }
    let renewalPeriod = 'days';
    if (documentData) {
      if (documentData.renewalPeriod == 365) {
        renewalPeriod = 'years';
      } else if (documentData.renewalPeriod == 30) {
        renewalPeriod = 'months';
      } else if (documentData.renewalPeriod == 1) {
        renewalPeriod = 'days';
      } else {
        console.error("Invalid renewalFrequency:", documentData.renewalPeriod);
      }
      console.log("renewalPeriod", renewalPeriod);
      const lastRenewal = this.docRenewalForm.get('validityPeriodToDate')?.value ?? new Date();
      console.log("lastRenewal:", lastRenewal);
      console.log("documentData.renewalFrequency:", documentData.renewalPeriod);

      const nextRenewal = moment(lastRenewal).add(documentData.renewalFrequency, renewalPeriod).subtract(1, 'days');
      console.log("nextRenewal:", nextRenewal);

      documentData.lastRenewed = lastRenewal;
      documentData.nextRenewal = nextRenewal.toDate();


      this.docRenewalForm.patchValue({
        validityPeriodFromDate: moment().toDate(),
        validityPeriodToDate: nextRenewal.toDate()
      });
    }
    else {
      const lastRenewal = this.docRenewalForm?.get('validityPeriodToDate')?.value ?? new Date();
      const nextRenewal = moment(lastRenewal).add(29, 'days');
      documentData.lastRenewed = moment().toDate(),
        documentData.nextRenewal = nextRenewal.toDate()
      this.docRenewalForm.patchValue({
        validityPeriodFromDate: moment(lastRenewal)?.toDate(),
        validityPeriodToDate: nextRenewal?.toDate()
      });
    }
  }

  // Update Document Schedule
  async updateDocumentSchedule(formData: any) {
    console.log("updateDocumentSchedule Function", formData);
    if (this.documentData != null && this.documentData != undefined) {

      if (this.documentData.nextRenewal && moment.isMoment(this.documentData.nextRenewal)) {
        this.documentData.nextRenewal = this.documentData.nextRenewal.toDate();
      }
      // this.documentData.lastRenewal = this.docRenewalForm.get('validityPeriodFromDate')?.value;
      this.documentData.lastRenewed = formData.validityPeriodFromDate;
      this.documentData.nextRenewal = formData.validityPeriodToDate;


      // await this.selectedRenewalDate(this.documentData)



      this.documentData.docStatus = 'COMPLETED';
      if (this.docRenewalForm.get('otherCharges')?.value != null) {
        this.documentData.renewalCost = formData?.renewalCost ?? 0 + formData?.otherCharges;
      } else {
        this.documentData.renewalCost = formData?.renewalCost ?? 0;
      }
      this.showLoader = true;

      let filterData = this.allDocumentTitles.find(item => item?.id == formData?.docMasterId)

      const logDesc = filterData?.title + ' document for vehicle (' + this.selectedVehicle.numberPlate + ') updated.';


      console.log("this.documentData", this.documentData)
      console.log("this.documentData?.type", this.documentData?.type)
      console.log("logDesc", logDesc)

      this.convertMomentToDate(this.documentData)
      console.log("this.documentData", this.documentData);


      this.documentScheduleService
        .updateDocumentSchedule(
          this.documentData?.id,
          <DocumentSchedule>{ ...this.documentData, type: this.documentData?.type },
          // <DocumentSchedule>{ ...this.documentData, type: typeId?.id },
          logDesc
        )
        .then(success => {
          this.showLoader = false;
          if (success) {
            let documentName = this.docRenewalForm.controls['docMasterId'].value;
            let docType = this.docRenewalForm.controls['type'].value;
            console.log('documentName', documentName);
            console.log('docType', docType);

            const filterdocTitle = this.allDocumentTitles.find((x: any) => x.title == documentName);
            const filterdoctype = this.documentTypes.find((x: any) => x.value == docType)
            if (filterdocTitle) {
              this.docRenewalForm.patchValue({
                docMasterId: filterdocTitle?.id
              })
            }
            if (filterdocTitle) {
              this.docRenewalForm.patchValue({
                type: filterdoctype?.id,
              })
            }
            console.log('filterdocTitle', filterdocTitle);
            console.log('filterdoctype', filterdoctype);

            this.createDocumentRenewal()
          }
        })
        .catch(() => {
          this.showLoader = false;
        });
    }
  }


  async updateDocumentAndRenewalSchedule(formData: any) {
    this.showLoader = true;
    // this.docRenewalForm.controls['docMasterId'].setValue(this.docRenewalForm.get('title')?.value)
    let filterData = this.allDocumentTitles.find(item => item?.id == formData?.docMasterId)
    const logDesc = this.selectedVehicle?.numberPlate + ' vehicle ' + filterData?.title + ' document updated.'
    console.log("updateDocumentAndRenewalSchedule", this.data?.documentData?.id);
    this.convertMomentToDate(formData);
    console.log("...this.docRenewalForm.value", formData);
    // let data = {
    //   vehicleId: formData?.vehicleId ?? null,
    //   docMasterId: this.selectedDocument.id ?? null,
    //   // type: this.documentData.type ?? null,
    //   receiptNumber: formData.receiptNumber ?? null,
    //   receiptDate: formData.receiptDate ?? null,
    //   validityPeriodFromDate: formData.validityPeriodFromDate ?? null,
    //   validityPeriodToDate: formData.validityPeriodToDate ?? null,
    //   renewalCost: formData.renewalCost ?? null,
    //   otherCharges: formData.otherCharges ?? null,
    //   purchaseReceipt: formData.purchaseReceipt ?? null,
    //   others: formData.others ?? null,
    //   remarks: formData.remarks ?? null,
    // };
    // console.log("... data.....", data);

    // console.log("this.docRenewalForm.get('docMasterId')?.value", this.docRenewalForm.get('docMasterId')?.value);
    // await this.convertMomentToDate(formData)
    // await this.convertMomentToDate(formData)

    // const receiptDate = this.docRenewalForm.value.receiptDate
    // const validityPeriodFromDate = this.docRenewalForm.value.validityPeriodFromDate
    // const validityPeriodToDate = this.docRenewalForm.value.validityPeriodToDate


    // console.log("7777data", formData);

    this.documentService
      .updateDocumentRenewal(
        this.data.documentData.id, { id: this.data.documentData.id, ...formData },
        logDesc
      )
      .then(async (success: any) => {

        this.dialogRef.close();
        // const formValues = this.docRenewalForm.value
        console.log("formValues after update Doc Renewal", formData, this.documentData);

        // this.documentService.getDocumentScheduleByVehicleIdAndDocumentMasterId(formData?.vehicleId, this.selectedDocument.id).pipe(take(1)).subscribe(async (data) => {
        // Update the dataArray with new values
        // console.log("data in get document", data);
        // let documentData = data?.[0];


        let filterData = this.allDocumentTitles.find(item => item?.id == formData?.docMasterId)
        const logDesc = filterData?.title ?? null + ' document for vehicle (' + this.selectedVehicle.numberPlate + ') updated.';

        this.documentData.lastRenewed = formData.validityPeriodFromDate;
        this.documentData.nextRenewal = formData.validityPeriodToDate;

        await this.convertMomentToDate(this.documentData)

        try {
          let checkDocumentExists = await firstValueFrom(this.documentScheduleService.checkDocumentExists(formData?.vehicleId, formData?.docMasterId))
          console.log("checkDocumentExists", checkDocumentExists);
          let docScheduleData = checkDocumentExists?.[0] ?? null;
          docScheduleData['lastRenewed'] = formData.validityPeriodFromDate;
          docScheduleData['nextRenewal'] = formData.validityPeriodToDate;
          await this.convertMomentToDate(docScheduleData)

          // const checkUpdate = await this.documentService.updateDocumentScheduleByVehicleIdAndDocumentMasterId(formValueData.id, formValueData);
          const checkUpdate = await this.documentScheduleService.updateDocumentSchedule(docScheduleData?.['id'], docScheduleData as DocumentSchedule, logDesc);
          console.log("checkUpdate--", checkUpdate);

          // Assuming resetForm doesn't cause re-subscription
          this.resetForm();
        } catch (error) {
          console.error("Update failed", error);
        }

        // })
        this.showLoader = false;
      })
      .catch(() => {
        this.showLoader = false;
      });
  }


  // Update Document Renewal
  // updateDocumentRenewal() {
  //   console.log("updateDocumentRenewal", this.documentRenewalData);
  //   if (this.documentRenewalData != null) {
  //     this.showLoader = true;
  //     const logDesc = this.selectedVehicle.numberPlate + ' vehicle ' + this.docRenewalForm.get('title')?.value + ' document updated.'
  //     this.documentService
  //       .updateDocumentRenewal(
  //         this.documentRenewalData.id,
  //         <DocumentRenewalModel>{ ...this.docRenewalForm.value, type: this.docRenewalForm.get('type')?.value, docMasterId: this.docRenewalForm.get('docMasterId')?.value },
  //         logDesc
  //       )
  //       .then((success: any) => {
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

  // Format Receipt Date
  formatDates(doc: any) {
    if (doc!['receiptDate']) {
      doc!['receiptDate'] = doc!['receiptDate'].toDate();
    }
    if (doc!['validityPeriodFromDate']) {
      doc!['validityPeriodFromDate'] = doc!['validityPeriodFromDate'].toDate();
    }
    if (doc!['validityPeriodToDate']) {
      doc!['validityPeriodToDate'] = doc!['validityPeriodToDate'].toDate();
    }
  }

  // Reset Form
  resetForm() {
    this.docRenewalForm.reset();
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

  // Destroy Cleanup
  ngOnDestroy(): void {
    this.destroy$.next(true);
  }

  ngAfterViewInit() {
    this.docRenewalForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
    setTimeout(() => {
      this.cdref.detectChanges();

      // if (this.firstInput) {
      //   // this.firstInput.focus({ preventScroll: true });
      // }
    }, 200);


    console.log("this.allllll", this.allDocumentTitles);

  }
}
