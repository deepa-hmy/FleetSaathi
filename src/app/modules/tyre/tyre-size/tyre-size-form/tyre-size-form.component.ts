import { Component, ElementRef, Inject, SimpleChanges, ViewChild } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  Validators,
} from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { Editor, Toolbar } from 'ngx-editor';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { TyreSizeService } from '../tyre-size.service';
import { TyreSize } from 'src/app/shared/interfaces/tyre/tyre-size';
import { DocumentData, documentId, where } from '@angular/fire/firestore';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ValidationService } from 'src/app/shared/services/validation.service';

@Component({
  selector: 'app-tyre-size-form',
  templateUrl: './tyre-size-form.component.html',
  styleUrls: ['./tyre-size-form.component.scss'],
})
export class TyreSizeFormComponent {
  action: string;
  showLoader = false;
  tyreSizeForm: FormGroup;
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
  duplicateSizeCode = false;
  tyreConstructionTypes = [
    { value: 'radial', viewValue: 'Radial' },
    { value: 'bias', viewValue: 'Bias' },
  ].sort((a, b) => a.viewValue.localeCompare(b.viewValue));

  @ViewChild('firstInput') firstInput: ElementRef;


  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<TyreSizeFormComponent>,
    public dialog: MatDialog,
    private validationService: ValidationService,
    public tyreService: TyreSizeService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.action = 'create';
    this.hasChange = false;
    //Create form based on VehicleTypeMaster interface
    this.tyreSizeForm = this.fb.group({
      sizeCode: ['', Validators.compose([Validators.required])],
      tyreWidth: ['', Validators.compose([Validators.required])],
      aspectRatio: ['', [Validators.required, Validators.min(0)]],
      tyreConstruction: ['', Validators.compose([Validators.required])],
      tyreDiameter: ['', Validators.compose([Validators.required])],
      status: ['Active', Validators.compose([Validators.required])],
      loadIndex: [
        '',
        Validators.compose([Validators.required, Validators.maxLength(2)]),
      ],
      speedRating: [
        '',
        Validators.compose([Validators.required, Validators.maxLength(1)]),
      ],
    });
  }

  ngOnInit(): void {

    // const sizeCode = this.tyreSizeForm.controls['sizeCode'].value

    // if (sizeCode) {
    //   sizeCode.changes.subscribe((v: any) => {
    //     console.log("sizeCode changed", v);
    //   })
    // }


    this.editor = new Editor();
    if (this.data.action === 'edit') {
      this.action = 'edit';
      this.handlePatchData()
    } else if (this.data.action === 'view') {
      this.action = 'view';
      this.tyreSizeForm.disable();
      this.handlePatchData()
    }
  }

  handlePatchData() {
    this.tyreService
      .getTyreSize(this.data.id)
      .then((tyreSize: DocumentData | null) => {
        if (!tyreSize) {
          this.toasterService.error('Vehicle Type Master not found');
        }
        this.tyreSizeForm.patchValue(tyreSize as any);
        this.hasChange = false;
      });
  }
  // make sure to destory the editor
  ngOnDestroy(): void {
    this.editor.destroy();
  }

  ngAfterViewInit() {
    if (this.data.action === 'create') {

      setTimeout(() => {
        this.firstInput?.nativeElement.focus({ preventScroll: true });
      }, 200);
    }

    this.tyreSizeForm.valueChanges.subscribe(value => {
      // this.hasChange = Object.keys(initialValue).some(key => this.form.value[key] !=
      //                   initialValue[key])
      this.hasChange = true;
    });
  }

  submittyreSizeForm() {
    this.showLoader = true;
    if (this.action === 'create') {
      this.createtyreSizeForm();
    } else if (this.action === 'edit') {
      this.updatetyreSizeForm();
    }
  }

  createtyreSizeForm() {
    this.tyreService
      .createTyreSize(<TyreSize>this.tyreSizeForm.value)
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.resettyreSizeForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  updatetyreSizeForm() {
    // this.showLoader = true;
    this.tyreService
      .updateTyreSize(this.data.id, <TyreSize>this.tyreSizeForm.value)
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.resettyreSizeForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  resettyreSizeForm() {
    this.tyreSizeForm.reset();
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

  setSizeCode() {

    const tyreConstructionType =
      this.tyreSizeForm.controls['tyreConstruction'].value == 'radial'
        ? 'R'
        : this.tyreSizeForm.controls['tyreConstruction'].value == 'bias'
          ? 'B'
          : '';
    console.log("tyreConstruction", this.tyreSizeForm.controls['tyreConstruction'].value);
    const sizecode = `${this.tyreSizeForm.controls['tyreWidth'].value}/${this.tyreSizeForm.controls['aspectRatio'].value
      } ${tyreConstructionType}${this.tyreSizeForm.controls['tyreDiameter'].value
      } ${this.tyreSizeForm.controls['loadIndex'].value
      }${this.tyreSizeForm.controls['speedRating'].value.toUpperCase()}`;
    this.duplicateSizeCode = this.data?.gridData?.find(
      (record: any) => record.sizeCode == sizecode
    )
      ? true
      : false;
    this.tyreSizeForm.controls['sizeCode'].setValue(sizecode);

    // this.validateSizeCode()
  }

  // validateSizeCode() {
  //   console.log("validateSizeCode()", this.tyreSizeForm.controls['sizeCode'].value)
  // }

  // async validateSizeCode() {
  //   const sizeCode = this.tyreSizeForm.controls['sizeCode']?.value.toUpperCase().trim();

  //   console.log("sizeCode", sizeCode);


  //   // Check for duplication with 'status'
  //   const checkForOverWriteVehicle = await this.validationService.checkDuplication(
  //     'tyreSize',
  //     'sizeCode',
  //     sizeCode,
  //     'status'
  //   );

  //   console.log("checkForOverWriteVehicle", checkForOverWriteVehicle);
  //   if (Array.isArray(checkForOverWriteVehicle) && checkForOverWriteVehicle?.length > 0) {
  //     let documentId = checkForOverWriteVehicle[0]?.['id'];
  //     const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
  //       width: '350px',
  //       enterAnimationDuration: '225ms',
  //       exitAnimationDuration: '225ms',
  //       data: {
  //         title: 'Are you sure?',
  //         message: 'This Fast tag Id already exists in the deleted records. Do you want to Recover it?',
  //         confirmButtonText: 'Yes',
  //         cancelButtonText: 'No',
  //       },
  //     });

  //     const dialogResult = await dialogRef.afterClosed().toPromise(); // Wait for dialog result

  //     if (dialogResult) {
  //       this.dialogRef.close();
  //       console.log("this.data dailog", this.data);
  //       const dialogConfig = new MatDialogConfig();
  //       dialogConfig.width = '90vw';
  //       dialogConfig.height = '85vh';
  //       dialogConfig.maxWidth = '85vw';
  //       dialogConfig.maxHeight = '90vh';
  //       dialogConfig.enterAnimationDuration = '225ms';
  //       dialogConfig.exitAnimationDuration = '225ms';
  //       dialogConfig.disableClose = true;
  //       dialogConfig.data = {
  //         action: 'edit',
  //         id: checkForOverWriteVehicle[0]?.['id'],
  //         canDelete: this.data?.canDelete
  //       };

  //       const dialogRef = this.dialog.open(TyreSizeFormComponent, dialogConfig);
  //       dialogRef.afterClosed().subscribe(result => {
  //         console.log(`VehicleMasterForm Dialog result: ${result}`);
  //       });
  //       return false;
  //     } else {
  //       return await this.validationService.checkDuplication(
  //         'tyreSize',
  //         'sizeCode',
  //         sizeCode
  //       );
  //     }
  //   }

  //   // Second duplication check (different logic)
  //   return await this.validationService.checkDuplication(
  //     'tyreSize',
  //     'sizeCode',
  //     sizeCode
  //   );
  // }

  async validateSizeCode() {
    const sizeCode = this.tyreSizeForm.controls['sizeCode']?.value.toUpperCase().trim();
    let query = [where('sizeCode', '==', sizeCode), where('status', '==', 'Delete')]
    await this.validationService.validateAndRecover(
      'tyreSize',
      query,
      'status',
      this.tyreSizeForm.controls['sizeCode'].value,
      TyreSizeFormComponent,
      this.data,
      this.dialogRef
    );
    if (this.data.action === 'create') {
      const queries = [where('sizeCode', '==', sizeCode)]
      await this.validationService.checkDuplicationOnCreate(
        'tyreSize',
        'sizeCode',
        this.tyreSizeForm.controls['speedRating'],
        queries
      );;
    }
    if (this.data.action === 'edit') {
      const queries = [where('sizeCode', '==', sizeCode),
      where(documentId(), '!=', this.data?.id)]
      await this.validationService.checkDuplicationWhileUpdate(
        'tyreSize',
        'sizeCode',
        this.tyreSizeForm.controls['speedRating'],
        queries
      );
    }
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
}
