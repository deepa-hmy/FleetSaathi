import { ChangeDetectorRef, Component, ElementRef, Inject, ViewChild } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { MAT_MOMENT_DATE_ADAPTER_OPTIONS, MomentDateAdapter } from '@angular/material-moment-adapter';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { ValidationService } from 'src/app/shared/services/validation.service';
import * as moment from 'moment';
import { RFIDService } from '../rfid.service';
import { firstValueFrom, forkJoin } from 'rxjs';
import { TyreEntryService } from '../../tyre-entry/tyre-entry.service';
import { documentId, where } from '@angular/fire/firestore';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';

export const MY_FORMATS = {
  parse: {
    dateInput: 'DD/MM/YYYY',
  },
  display: {
    dateInput: 'DD/MM/YYYY',
    monthYearLabel: 'MMM YYYY',
  },
};
@Component({
  selector: 'app-rfid-form',
  templateUrl: './rfid-form.component.html',
  styleUrls: ['./rfid-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class RFIDFormComponent {

  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('firstInput') firstInput: ElementRef;
  action: string;
  showLoader = false;
  rfIdForm: FormGroup;
  hasChange: boolean;
  today = new Date();
  tyreData: any = [];
  tempTyreData: any = [];
  updatedFormData: any = [];
  currentData: any = [];
  RFIDData: any = [];


  constructor(
    private fb: FormBuilder,
    private cdRef: ChangeDetectorRef,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<RFIDFormComponent>,
    public dialog: MatDialog,
    private validationService: ValidationService,
    private rfIdService: RFIDService,
    private tyreEntryService: TyreEntryService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {

    console.log("data", this.data);
    this.action = this.data.action;
    this.hasChange = false;

  }

  async ngOnInit() {
    this.initializeForm();
    await this.initializeData();

    const RFIDData: any = await firstValueFrom(this.rfIdService.getRFIDbyId(this.data.id)) ?? [];

    if (RFIDData.length > 0) {
      this.rfIdForm.patchValue(RFIDData[0] as any);
      const tyreId = this.tyreData.find((res: any) => res.id === RFIDData[0]?.tyreId)?.tyreId ?? ''
      this.rfIdForm.patchValue({ tyreId: tyreId });
      // //====== 
      // this.rfIdForm.patchValue({
      //   ...RFIDData[0],
      //   tyreId: this.tyreData.find(
      //     (t: any) => t.id === RFIDData[0]?.tyreId
      //   )?.tyreId || ''
      // });
      //=====
      this.currentData = this.rfIdForm.value;
      console.log("rfidValueCHECKING=====>", this.rfIdForm.value);
    }

    if (this.rfIdForm) {
      const supplierControl = this.rfIdForm.get('tyreId');

      if (supplierControl) {
        supplierControl.valueChanges.subscribe(value => {
          this.tempTyreData = this.filterOptions(this.tempTyreData || [], value, 'tyre');
        });
      }
    }
    if (this.data.action === 'view') {
      this.rfIdForm.disable();
    }
  }
  private initializeForm(): void {
    this.rfIdForm = this.fb.group({
      rfIdNo: [null, Validators.compose([Validators.required, this.customValidator.bind(this)])],
      tyreId: [''],
      createdDate: [new Date()],
      lastUpdatedDate: [new Date()],
      status: ['Active', Validators.compose([Validators.required])]
    });
  }

  initializeData() {
    forkJoin({
      tyreData: firstValueFrom(this.tyreEntryService.getAllTyreEntry()),
      RFIDData: firstValueFrom(this.rfIdService.getAllRFIDs()),
    }).subscribe({
      next: ({ tyreData, RFIDData }) => {
        this.tyreData = tyreData;
        console.log("TYREDATA=====>", tyreData)
        // this.tempTyreData = tyreData.filter((res: any) => res.status === 'Active' && res?.isRFIDAssign!==true ).sort((a: any, b: any) =>
        //   a.tyreId.localeCompare(b.tyreId) 
        // );
        //res.status==='Active||
        this.tempTyreData = tyreData
          .filter((res: any) =>
            ( res.tyreStatus === 'Active') && //res.status==='Active'
            res?.isRFIDAssign !== true
          )
          .sort((a: any, b: any) => a.tyreId?.localeCompare(b.tyreId));

        this.RFIDData = RFIDData;
        console.log("tyre DATA other======>", tyreData, "tempTyreData===<", this.tempTyreData)

      },
      error: (err) => console.error("Error in forkJoin", err),
    });
  }




  ngAfterViewInit() {
    if (this.data.action === 'create') {
      setTimeout(() => {

        this.firstInput?.nativeElement.focus({ preventScroll: true });
      }, 200);
    }
  }



  filterOptions(options: any[], value: string, control: string): any[] {
    const filterValue = value ? value?.toLowerCase() : null;

    if (value === null || value === '') {
      return options;
    }
    if (control === 'tyre') {
      return options.filter((option: { [x: string]: string; }) =>
        option['tyreId']?.toLowerCase()?.includes(filterValue!.toLowerCase())
      );
    }

    else return [];
  }


  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
  }

  onOptionSelected(event: any, type: string) {
    const tempValue = event.option.value;

  }

  onKeyPress(event: any) {
    const input = event.target;
    const value = input.value + event.key;
    const pattern = /^\d+(\.\d{0,2})?$/;
    if (!pattern.test(value)) {
      event.preventDefault();
    }
  }



  close(status?: string) {
    if (this.action != 'view' && this.hasChange === true) {
      //show confirmation dialog
      // const enterAnimationDuration = '225ms';
      // const exitAnimationDuration = '225ms';
      const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
        width: '350px',
        // enterAnimationDuration,
        // exitAnimationDuration,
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

  submitForm() {
    this.createUpdateRFID();


  }

  async createUpdateRFID() {
    try {
      this.showLoader = true;
      const formData = this.rfIdForm.value;
      const tyreId = this.rfIdForm.get('tyreId')?.value
      const Id = this.tyreData.find((res: any) => res.tyreId.toString().trim().toLowerCase() === tyreId.toString().trim().toLowerCase())?.id ?? null
      formData['tyreId'] = Id;
      formData['lastUpdatedDate'] = new Date();
      this.updatedFormData = this.createActivityLog(this.rfIdForm.value);
      let activityCompareData = {
        newactivityObjData: this.updatedFormData,
        currentactivityObjData: this.currentData
      }
      const success = await this.rfIdService.createUpdateRFID(
        this.action,
        formData,
        this.data.id,
        activityCompareData);
      if (success) {
        this.showLoader = false;
        this.resetForm();
        this.dialogRef.close();
      }
    } catch (error) {
      // Handle any errors that may occur during the process
      console.error('Error:', error);
      this.showLoader = false;
    }
  }


  createActivityLog(data: any) {
    return [data].map((activityData: any) => {
      const activity = { ...activityData };

      if (activity.tyreId) {
        activity.tyreId = this.tyreData.find((tyre: any) => tyre.id === activity.tyreId)?.tyreId ?? "";
      }
      else {
        activity.tyreId = "";
      }

      return activity;
    });
  };
  convertMomentToDate(obj: any) {
    for (const prop in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, prop)) {
        if (moment.isMoment(obj[prop])) {
          obj[prop] = obj[prop].toDate();
        } else if (typeof obj[prop] === 'object') {
          this.convertMomentToDate(obj[prop]);
        }
      }
    }
  }

  resetForm() {
    this.rfIdForm.reset();
  }

  async validateRFID() {
    const rfIdNo = this.rfIdForm.controls['rfIdNo']?.value?.toUpperCase()?.trim();
    if (rfIdNo) {

      let query = [where('rfIdNo', '==', rfIdNo), where('status', '==', 'Delete')]
      await this.validationService.validateAndRecover(
        'RFIDMaster',
        query,
        'status',
        this.rfIdForm.controls['rfIdNo'],
        RFIDFormComponent,
        this.data,
        this.dialogRef
      );
      if (this.data.action === 'create') {
        const queries = [where('rfIdNo', '==', rfIdNo)]
        const Isvalid = await this.validationService.checkDuplicationOnCreate(
          'RFIDMaster',
          'rfIdNo',
          this.rfIdForm.controls['rfIdNo'],
          queries
        );

      }
      if (this.data.action === 'edit') {
        const queries = [where('rfIdNo', '==', rfIdNo), where(documentId(), '!=', this.data?.id)]
        await this.validationService.checkDuplicationWhileUpdate(
          'RFIDMaster',
          'rfIdNo',
          this.rfIdForm.controls['rfIdNo'],
          queries
        );
      }
    }


  }

  openActivityLog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    DocId: string,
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
      DocId: DocId,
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

  customValidator(control: FormGroup): { [key: string]: boolean } | null {
    if (control.value?.trim() != undefined) {
      if (this.action === 'create') {
        // console.log(control.value);
        const rfIdNo = control.value?.trim();
        let isExist = this.RFIDData?.find((res: any) => res.rfIdNo === rfIdNo.toUpperCase());
        isExist = isExist ? [isExist] : []
        if (isExist.length > 0) {
          return { invalidRFID: true };
        }
      }
      else if (this.action === 'edit') {
        const rfIdNo = control.value?.trim();
        let currentrfIdNo = this.RFIDData?.find((res: any) => res.id === this.data.id)?.rfIdNo ?? '';
        if (currentrfIdNo != rfIdNo) {
          let isExist = this.RFIDData?.find((res: any) => res.rfIdNo === rfIdNo.toUpperCase());
          isExist = isExist ? [isExist] : []
          if (isExist.length > 0) {
            return { invalidRFID: true };
          }
        }
      }
    }
    return null; // No errors
  }

}

