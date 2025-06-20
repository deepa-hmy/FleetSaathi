import { Component, ElementRef, Inject, ViewChild } from '@angular/core';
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
import { ServiceCategoryMasterService } from '../service-category-master.service';
import { ServiceCategoryMaster } from 'src/app/shared/interfaces/service-category-master';
import { MatInput } from '@angular/material/input';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ValidationService } from 'src/app/shared/services/validation.service';

@Component({
  selector: 'app-service-category-master-form',
  templateUrl: './service-category-master-form.component.html',
  styleUrls: ['./service-category-master-form.component.scss'],
})
export class ServiceCategoryMasterFormComponent {
  action: string;
  showLoader = false;
  categoryMasterForm: FormGroup;
  hasChange: boolean;
  enableCreateButton = true;
  currentactivityObjData: any
  @ViewChild('firstInput') firstInput: ElementRef;
  @ViewChild('faults') faults: ElementRef;
  @ViewChild('service') service: ElementRef;
  @ViewChild('inspection') inspection: ElementRef;
  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<ServiceCategoryMasterFormComponent>,
    public categoryMasterService: ServiceCategoryMasterService,
    private validationService: ValidationService,
    public dialog: MatDialog,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.action = 'create';
    this.hasChange = false;
    //Create form based on category category interface
    this.categoryMasterForm = this.fb.group({
      categoryName: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(50)]),
      ],
      description: [null, Validators.compose([Validators.maxLength(200)])],
      status: ['Active', Validators.compose([Validators.required])],
      faults: [false],
      service: [false],
      inspection: [false],
    });
  }

  ngOnInit(): void {
    if (this.data.action === 'edit') {
      this.action = 'edit';
      setTimeout(() => {
        this.currentactivityObjData = this.categoryMasterForm.value
      }, 500);
      this.handlePatchData()
    } else if (this.data.action === 'view') {
      this.action = 'view';
      this.enableCreateButton = false;
      if (this.categoryMasterForm.value.resignDate !== null)
        this.categoryMasterForm.disable();
      // this.categoryMasterService
      //   .getCategoryMaster(this.data.id)
      //   .then((scm: DocumentData | null) => {
      //     if (!scm) {
      //       this.toasterService.error('Category data not found');
      //       return;
      //     }
      //     this.categoryMasterForm.patchValue(scm as any);
      //     this.categoryMasterForm.controls['categoryName'].
      //       setValue(this.categoryMasterForm.controls['categoryName']?.value?.toUpperCase())
      //     this.hasChange = false;
      //     if (this.faults) {
      //       this.faults.nativeElement.checked = scm['faults'];
      //     }
      //     if (this.service) {
      //       this.service.nativeElement.checked = scm['service'];
      //     }
      //     if (this.inspection) {
      //       this.inspection.nativeElement.checked = scm['inspection'];
      //     }
      //   });
      this.handlePatchData()
    } else {
      this.action = 'create';
    }
  }

  handlePatchData() {
    this.categoryMasterService
      .getCategoryMaster(this.data.id)
      .then((scm: DocumentData | null) => {
        console.log("scm", scm);

        if (!scm) {
          this.toasterService.error('Category data not found');
          return;
        }
        this.categoryMasterForm.patchValue(scm as any);
        this.categoryMasterForm.controls['categoryName'].setValue(this.categoryMasterForm.controls['categoryName']?.value?.toUpperCase())

        this.hasChange = false;
        if (this.faults) {
          this.faults.nativeElement.checked = scm['faults'];
        }
        if (this.service) {
          this.service.nativeElement.checked = scm['service'];
        }
        if (this.inspection) {
          this.inspection.nativeElement.checked = scm['inspection'];
        }
      });
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    if (this.data.action === 'create') {

      setTimeout(() => {
        this.firstInput?.nativeElement.focus({ preventScroll: true });
      }, 200);
    }
    this.categoryMasterForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
  }

  resetForm() {
    this.categoryMasterForm.reset();
  }

  close(status?: string) {
    if (this.action != 'view' && this.hasChange === true) {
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
    console.log("testing123", this.data);
    let newactivityObjData = this.categoryMasterForm.value
    this.categoryMasterForm.controls['categoryName'].setValue(this.categoryMasterForm.controls['categoryName']?.value?.toUpperCase().trim())
    this.categoryMasterForm.value['faults'] = this.faults.nativeElement.checked;
    this.categoryMasterForm.value['service'] = this.service.nativeElement.checked;
    this.categoryMasterForm.value['inspection'] = this.inspection.nativeElement.checked;
    if (this.action === 'create') {
      this.create();
    } else if (this.action === 'edit') {
      this.update(newactivityObjData);
    }
  }

  create() {
    console.log("this.category.form", this.categoryMasterForm.value);

    this.categoryMasterService
      .createCategoryMaster(
        <ServiceCategoryMaster>this.categoryMasterForm.value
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

  update(newactivityObjData: any) {
    console.log("testingzzz", newactivityObjData);

    this.categoryMasterService
      .updateCategoryMaster(
        this.data.id,
        <ServiceCategoryMaster>this.categoryMasterForm.value, newactivityObjData, this.currentactivityObjData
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


  async validateMaintenanceCatMaster() {
    const categoryName = this.categoryMasterForm.controls['categoryName']?.value.toUpperCase().trim();
    if (categoryName) {
      let query = [where('categoryName', '==', categoryName), where('status', '==', 'Delete')]
      await this.validationService.validateAndRecover(
        'serviceCategoryMaster',
        query,
        'status',
        this.categoryMasterForm.controls['categoryName'],
        ServiceCategoryMasterFormComponent,
        this.data,
        this.dialogRef
      );
      if (this.data.action === 'create') {
        const queries = [where('categoryName', '==', categoryName)]
        await this.validationService.checkDuplicationOnCreate(
          'serviceCategoryMaster',
          'categoryName',
          this.categoryMasterForm.controls['categoryName'],
          queries
        );;
      }
      if (this.data.action === 'edit') {
        const queries = [where('categoryName', '==', categoryName), where(documentId(), '!=', this.data?.id)]
        await this.validationService.checkDuplicationWhileUpdate(
          'serviceCategoryMaster',
          'categoryName',
          this.categoryMasterForm.controls['categoryName'],
          queries
        );
      }
    }
  }

}
