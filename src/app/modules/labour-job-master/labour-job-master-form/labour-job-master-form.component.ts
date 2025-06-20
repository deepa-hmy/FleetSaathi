import { ChangeDetectorRef, Component, ElementRef, Inject, ViewChild } from '@angular/core';
import { DocumentData, documentId, where } from '@angular/fire/firestore';
import { FormGroup, FormBuilder, Validators } from '@angular/forms';
import {
  MatDialogRef,
  MatDialog,
  MAT_DIALOG_DATA,
  MatDialogConfig,
} from '@angular/material/dialog';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { LocationMasterService } from '../../location-master/location-master.service';
import { LabourJobMasterService } from '../labour-job-master.service';
import { LabourJobMaster } from 'src/app/shared/interfaces/labour-job-master';
import { MatInput } from '@angular/material/input';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ValidationService } from 'src/app/shared/services/validation.service';

@Component({
  selector: 'app-labour-job-master-form',
  templateUrl: './labour-job-master-form.component.html',
  styleUrls: ['./labour-job-master-form.component.scss'],
})
export class LabourJobMasterFormComponent {
  // @ViewChild(MatInput, { static: false }) firstInput: MatInput;
  @ViewChild('firstInput') firstInput: ElementRef;

  action: string;
  showLoader = false;
  labourJobMasterForm: FormGroup;
  hasChange: boolean;
  enableCreateButton = true;
  isStateDisable = true;
  currentactivityObjData: any
  websitePattern =
    /^(http:\/\/www\.|https:\/\/www\.|http:\/\/|https:\/\/)?[a-zA-Z0-9]+([.-]?[a-zA-Z0-9]+)*\.[a-zA-Z]{2,5}(:[0-9]{1,5})?(\/.*)?$/;
  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<LabourJobMasterFormComponent>,
    public labourJobMasterService: LabourJobMasterService,
    public locationMasterService: LocationMasterService,
    public dialog: MatDialog,
    private validationService: ValidationService,
    private cdRef: ChangeDetectorRef,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.action = 'create';
    this.hasChange = false;
    //Create form based on labour job interface
    this.labourJobMasterForm = this.fb.group({
      taxPer: [0, Validators.compose([])],
      jobName: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(50)]),
      ],
      status: ['Active', Validators.compose([Validators.required])],
      description: [null, Validators.compose([Validators.maxLength(200)])],
      labourCost: [
        null,
        Validators.compose([Validators.maxLength(50)]),
      ],
      estimationTime: [
        null,
        Validators.compose([Validators.maxLength(50)]),
      ],
    });
  }

  ngOnInit(): void {
    if (this.data.action === 'edit') {
      this.action = 'edit';
      setTimeout(() => {
        this.currentactivityObjData = this.labourJobMasterForm.value
      }, 500);
      this.handlePatchData()
    } else if (this.data.action === 'view') {
      this.action = 'view';
      this.enableCreateButton = false;
      this.labourJobMasterForm.disable();
      // this.labourJobMasterService
      //   .getLabourJobMaster(this.data.id)
      //   .then((ljm: DocumentData | null) => {
      //     if (!ljm) {
      //       this.toasterService.error('Labour job data not found');
      //       return;
      //     }
      //     this.labourJobMasterForm.patchValue(ljm as any);
      //     this.labourJobMasterForm.controls['jobName'].setValue(this.labourJobMasterForm.controls['jobName']?.value.toUpperCase());
      //     if (this.labourJobMasterForm.value.resignDate !== null)
      //     this.hasChange = false;
      //   });
      this.handlePatchData()
    } else {
      this.action = 'create';
    }
  }

  handlePatchData() {
    this.labourJobMasterService
      .getLabourJobMaster(this.data.id)
      .then((ljm: DocumentData | null) => {
        if (!ljm) {
          this.toasterService.error('Labour job data not found');
          return;
        }
        this.labourJobMasterForm.patchValue(ljm as any);
        this.labourJobMasterForm.controls['jobName'].setValue(this.labourJobMasterForm.controls['jobName']?.value.toUpperCase());
        this.hasChange = false;
      });
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    if (this.firstInput) {
      if (this.data.action === 'create') {

        setTimeout(() => {
          this.firstInput?.nativeElement.focus({ preventScroll: true });
        }, 200);
      }
    }
    this.labourJobMasterForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
  }

  resetForm() {
    this.labourJobMasterForm.reset();
  }

  onKeyPress(event: any) {
    const input = event.target;
    const value = input.value + event.key;
    const pattern = /^\d+(\.\d{0,2})?$/;
    if (!pattern.test(value)) {
      event.preventDefault();
    }
  }

  onlyNumericInput(event: any): void {
    const inputElement = event.target;
    const inputValue = inputElement.value;
    const numericValue = inputValue.replace(/[^0-9.]/g, ''); // Remove non-numeric characters
    inputElement.value = numericValue;
  }

  onSelectCityChange(event: any) {
    if (typeof event === 'string') {
      this.locationMasterService.cityStateLists$.subscribe(
        async (result: any[]) => {
          if (result && result.length) {
            const obj: any = await result.find(
              (x: any) => event.toLowerCase() === x.city.toLowerCase()
            );
            this.labourJobMasterForm.patchValue({ state: obj.state });
          }
        },
        (err: any) => {
          console.log('err', err);
        }
      );
    }
  }

  close(status?: string) {
    if (this.action !== 'view' && this.hasChange === true) {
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

  submitForm() {
    let newactivityObjData = this.labourJobMasterForm.value
    this.labourJobMasterForm.controls['jobName'].setValue(this.labourJobMasterForm.controls['jobName']?.value.toUpperCase().trim())
    if (this.action === 'create') {
      this.create();
    } else if (this.action === 'edit') {
      this.update(newactivityObjData);
    }
  }

  create() {
    this.labourJobMasterService
      .createLabourJobMaster(<LabourJobMaster>this.labourJobMasterForm.value)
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

  update(newactivityObjData: any) {
    this.labourJobMasterService
      .updateLabourJobMaster(
        this.data.id,
        <LabourJobMaster>this.labourJobMasterForm.value, newactivityObjData, this.currentactivityObjData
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

  async validateLabourMaster() {
    const jobName = this.labourJobMasterForm.controls['jobName']?.value.toUpperCase().trim();
    if (jobName) {
      let query = [where('jobName', '==', jobName), where('status', '==', 'Delete')]
      await this.validationService.validateAndRecover(
        'labourJobMaster',
        query,
        'status',
        this.labourJobMasterForm.controls['jobName'],
        LabourJobMasterFormComponent,
        this.data,
        this.dialogRef
      );
      if (this.data.action === 'create') {
        const queries = [where('jobName', '==', jobName)]
        await this.validationService.checkDuplicationOnCreate(
          'labourJobMaster',
          'jobName',
          this.labourJobMasterForm.controls['jobName'],
          queries
        );;
      }
      if (this.data.action === 'edit') {
        const queries = [where('jobName', '==', jobName), where(documentId(), '!=', this.data?.id)]
        await this.validationService.checkDuplicationWhileUpdate(
          'labourJobMaster',
          'jobName',
          this.labourJobMasterForm.controls['jobName'],
          queries
        );
      }
    }
  }
}
