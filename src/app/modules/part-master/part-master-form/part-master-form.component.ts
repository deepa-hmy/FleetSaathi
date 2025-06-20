import { Component, ElementRef, HostListener, Inject, ViewChild } from '@angular/core';
import { DocumentData, documentId, where } from '@angular/fire/firestore';
import { FormGroup, FormBuilder, Validators, FormControl } from '@angular/forms';
import {
  MatDialogRef,
  MatDialog,
  MAT_DIALOG_DATA,
  MatDialogConfig,
} from '@angular/material/dialog';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { LocationMasterService } from '../../location-master/location-master.service';
import { PartMasterService } from '../part-master.service';
import { MatCheckboxChange } from '@angular/material/checkbox';
import { MatSelectChange } from '@angular/material/select';
import { PartMaterialMaster } from 'src/app/shared/interfaces/part-master';
import { MatInput } from '@angular/material/input';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { forkJoin, firstValueFrom } from 'rxjs';


@Component({
  selector: 'app-part-master-form',
  templateUrl: './part-master-form.component.html',
  styleUrls: ['./part-master-form.component.scss'],
})
export class PartMasterFormComponent {
  @HostListener('keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
    }
  }
  action: string;
  showLoader = false;
  partMasterForm: FormGroup;
  hasChange: boolean;
  enableCreateButton = true;
  isStateDisable = true;
  displayWarrantyFields = false;
  displayMinStock = false;
  unitsOfMeasurement: any = [];
  allUOMs: any = [];
  currentactivityObjData: any
  uomcontrol: FormControl;
  @ViewChild('firstInput') firstInput: ElementRef;
  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<PartMasterFormComponent>,
    public partMasterService: PartMasterService,
    public locationMasterService: LocationMasterService,
    public dialog: MatDialog,
    public validationService: ValidationService,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {

    // this.partMasterService.unitsOfMeasurement$.subscribe(data => {
    //   this.unitsOfMeasurement = data;
    // })

    this.action = 'create';
    this.hasChange = false;
    //Create form based on part/material master interface
    this.partMasterForm = this.fb.group({
      partName: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(50)]),
      ],
      partNo: [
        null,
        Validators.compose([Validators.maxLength(50)]),
      ],
      status: ['Active', Validators.compose([Validators.required])],

      manufacturerName: [
        null,
        Validators.compose([Validators.maxLength(50)]),
      ],
      modelNo: [
        null,
        Validators.compose([Validators.maxLength(50)]),
      ],
      description: [null, Validators.compose([Validators.maxLength(200)])],
      uomId: ['PCS', Validators.compose([Validators.required])],
      upc: [null, Validators.compose([])],
      hsnCode: [null, Validators.compose([])],
      gstPercentage: [null, Validators.compose([])],
      stockMaintain: [false, Validators.compose([])],
      minStock: [null, Validators.compose([])],
      warranty: [false, Validators.compose([])],
      warrantyType: [null, Validators.compose([])],
      warrantyPeriod: [null, Validators.compose([])],
      warrantyPeriodType: [null, Validators.compose([])],
      warrantyKms: [null, Validators.compose([])],
      partImg: [null, Validators.compose([Validators.required])],
    });
    this.uomcontrol = this.partMasterForm.get('uomId') as FormControl;
  }

  ngOnInit(): void {

    this.initializeData()
    if (this.partMasterForm) {
      const uomcontrol = this.partMasterForm.get('uomId');
      if (uomcontrol) {
        uomcontrol.valueChanges.subscribe(value => {
          // this.partMasterService.unitsOfMeasurement$.subscribe(data => {
          this.unitsOfMeasurement = this.filterOptions(this.allUOMs, value, 'uomcontrol');
          // });
        });
      }
    }


  }



  filterOptions(options: any[], value: string, control: string): any[] {
    if (value === null) return options;
    const filterValue = value?.toLowerCase();
    if (control === 'uomcontrol')
      return options.filter(option =>
        option['value']?.toLowerCase()?.includes(filterValue)
      );
    else return [];
  }

  initializeData() {

    forkJoin({
      UOM: firstValueFrom(this.partMasterService.unitsOfMeasurement$),
    }).subscribe(({ UOM }) => {

      console.log("res123", UOM)

      this.unitsOfMeasurement = UOM
      this.allUOMs = UOM


      if (this.data.action === 'edit') {
        setTimeout(() => {
          this.currentactivityObjData = this.partMasterForm.value
        }, 500);
        this.action = 'edit';
        this.handlePatchData()
      } else if (this.data.action === 'view') {
        this.action = 'view';
        this.enableCreateButton = false;
        this.partMasterForm.disable();
        this.handlePatchData()
      } else {
        this.action = 'create';
      }
    })
  }


  handlePatchData() {
    this.partMasterService
      .getPartMaterialMaster(this.data.id)
      .then((ljm: DocumentData | null) => {
        if (!ljm) {
          this.toasterService.error('Part/Material master data not found');
          return;
        }
        this.partMasterForm.patchValue(ljm as any);
        this.partMasterForm.controls['partName'].setValue(ljm['partName']?.toUpperCase());
        this.hasChange = false;
        let uomValue = this.partMasterForm.controls['uomId'].value;

        if (uomValue) {
          // this.partMasterService.unitsOfMeasurement$.subscribe(data => {
          let uomData = this.allUOMs.filter((item: any) => item['id'] === uomValue);
          const uomId = uomData[0]?.['value'];
          console.log("uomId", uomId);
          this.partMasterForm.controls['uomId'].setValue(uomId); // Use setValue to update
          // })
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
    this.partMasterForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
  }

  resetForm() {
    this.partMasterForm.reset();
  }

  getCropImage(event: any) {
    this.partMasterForm.patchValue({ partImg: event });
  }

  isWarrantyChange(event: MatCheckboxChange) {
    if (event.checked) {
      this.displayWarrantyFields = true;
      this.partMasterForm.patchValue({ warrantyType: 'inPeriod' });
      this.partMasterForm.patchValue({ warrantyPeriod: 0 });
      this.partMasterForm.patchValue({ warrantyPeriodType: 'days' });
    } else {
      this.displayWarrantyFields = false;
      this.partMasterForm.patchValue({ warrantyType: null });
    }
  }

  isWarrantyTypeChange(event: any) {
    console.log('event in mat-select', event, event.target.value);
    if (event.value == 'inKm') {
      this.partMasterForm.patchValue({ warrantyPeriod: null });
      this.partMasterForm.patchValue({ warrantyPeriodType: null });
      this.partMasterForm.patchValue({ warrantyKms: 0 });
    } else {
      this.partMasterForm.patchValue({ warrantyPeriod: 0 });
      this.partMasterForm.patchValue({ warrantyPeriodType: 'days' });
      this.partMasterForm.patchValue({ warrantyKms: null });
    }
  }

  isMaintainStockChange(event: MatCheckboxChange) {
    if (event.checked) {
      this.displayMinStock = true;
      this.partMasterForm.patchValue({ minStock: 0 });
    } else {
      this.displayMinStock = false;
      this.partMasterForm.patchValue({ minStock: null });
    }
  }

  onKeyPress(event: any) {
    const input = event.target;
    const value = input.value + event.key;
    const pattern = /^\d+(\.\d{0,2})?$/;
    if (!pattern.test(value)) {
      event.preventDefault();
    }
  }

  forThreeDecimalPoint(event: any) {
    const input = event.target;
    const value = input.value + event.key;
    const pattern = /^\d+(\.\d{0,3})?$/;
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
    let newactivityObjData = this.partMasterForm.value
    this.partMasterForm.controls['partName']?.setValue(this.partMasterForm.controls['partName']?.value.toUpperCase().trim())

    if (this.action === 'create') {
      this.create();
    } else if (this.action === 'edit') {
      this.update(newactivityObjData);
    }
  }

  async create() {

    // const NoDuplicatePartName = await this.validationService.checkDuplication(
    //   'partMaterialMaster',
    //   'partName',
    //   this.partMasterForm.controls['partName'].value
    // )
    // // if (this.partMasterForm.controls['partNo'].value) {
    // const NoDuplicatePartNo = this.partMasterForm.controls['partNo'].value !== null ? await this.validationService.checkDuplication(
    //   'partMaterialMaster',
    //   'partNo',
    //   this.partMasterForm?.controls['partNo']?.value
    // ) : true
    // // }
    // // if (this.partMasterForm.controls['upc'].value !== null) {

    // const NoDuplicatePartUpc =
    //   this.partMasterForm.controls['upc'].value !== null ? await this.validationService.checkDuplication(
    //     'partMaterialMaster',
    //     'upc',
    //     this.partMasterForm.controls['upc'].value
    //   ) : true
    // // }

    // if (NoDuplicatePartName && NoDuplicatePartNo && NoDuplicatePartUpc) {
    let uomValue = this.partMasterForm.controls['uomId'].value;

    if (uomValue) {
      let uomData = this.unitsOfMeasurement.filter((item: { [x: string]: any; }) => item['value'] === uomValue);
      const uomId = uomData[0]?.['id'];
      console.log("uomId", uomId);
      this.partMasterForm.controls['uomId'].setValue(uomId); // Use setValue to update
    }

    this.partMasterService
      .createPartMaster(<PartMaterialMaster>this.partMasterForm.value)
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
    // }

  }

  async update(newactivityObjData: any) {
    // if (newactivityObjData.partName === this.currentactivityObjData.partName &&
    //   newactivityObjData.partNo === this.currentactivityObjData.partNo &&
    //   newactivityObjData.upc === this.currentactivityObjData.upc
    // ) {

    //   this.updatePart(newactivityObjData)
    // }

    // else {
    // const NoDuplicatePartName = await this.validationService.checkDuplicationOnUpdate(
    //   'partMaterialMaster',
    //   'partName',
    //   this.partMasterForm.controls['partName'].value.toUpperCase(),
    //   this.data.id
    // )
    // // if (this.partMasterForm.controls['partNo'].value) {
    // const NoDuplicatePartNo = this.partMasterForm.controls['partNo'].value !== null ? await this.validationService.checkDuplicationOnUpdate(
    //   'partMaterialMaster',
    //   'partNo',
    //   this.partMasterForm.controls['partNo'].value,
    //   this.data.id
    // ) : true
    // // }
    // // if (this.partMasterForm.controls['upc'].value !== null) {

    // const NoDuplicatePartUpc =
    //   this.partMasterForm.controls['upc'].value ? await this.validationService.checkDuplicationOnUpdate(
    //     'partMaterialMaster',
    //     'upc',
    //     this.partMasterForm.controls['upc'].value,
    //     this.data.id
    //   ) : true
    // // }
    // console.log("NoDuplicatePartName,NoDuplicatePartNo,NoDuplicatePartUpc",
    //   NoDuplicatePartName, NoDuplicatePartNo, NoDuplicatePartUpc);
    // if (NoDuplicatePartName && NoDuplicatePartNo && NoDuplicatePartUpc) {
    // alert(`${NoDuplicatePartName} + ${NoDuplicatePartNo} + ${NoDuplicatePartUpc}`)
    // this.updatePart(newactivityObjData)
    // }
    // }
    let uomValue = this.partMasterForm.controls['uomId'].value;

    if (uomValue) {
      let uomData = this.unitsOfMeasurement.filter((item: { [x: string]: any; }) => item['value'] === uomValue);
      const uomId = uomData[0]?.['id'];
      console.log("uomId", uomId);
      this.partMasterForm.controls['uomId'].setValue(uomId); // Use setValue to update
    }
    this.partMasterService
      .updatePartMaterialMaster(
        this.data.id,
        <PartMaterialMaster>this.partMasterForm.value,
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

  checkInvalidDepartment(value: any, data: any) {
    // let value = this.employeeForm.controls['department'].value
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

  async onOptionSelected(event: any, controlName: string) {
    const tempValue = event.option.value;
    console.log("tempValue", tempValue);

    if (controlName === 'uom') {
      // this.partMasterForm.controls['uom'].setValue(null)
      // this.vtmService.vehicleTypeMaster$.subscribe(data => {
      //   console.log("filterOptions",data);
      //   this.makeList = this.filterOptions(data, tempValue, 'make');
      //   // console.log("filter citycontrol1",this.options);
      // });
      // console.log("inside make", this.makeList);
      // this.vtmService.vehicleMakes$.subscribe(async data => {
      let filterMakeListData = this.unitsOfMeasurement.filter((item: any) => item.id === tempValue)
      console.log("filterMakeListData", filterMakeListData);
      this.partMasterForm.controls['uomId'].setValue(filterMakeListData[0]?.value)
      // })
      // await this.vtmService.vehicleModels(tempValue)
      // this.vtmService.vehicleModels$.subscribe(data => {
      //   this.modelData = data;
      //   this.copyModels = this.modelData;
      //   console.log("vehicleModel", this.modelData);
      // })
      // this.selectedMake(tempValue)
    }

    // if (controlName === 'model') {
    //   this.vehicleForm.controls['vehicleTypeMasterCategory'].setValue(null)
    //   console.log("this.modelData", this.modelData);
    //   this.selectedModelToVehicleTypeMasterCategory(tempValue)
    //   let data = this.modelData.filter(item => item.id === tempValue)
    //   console.log("modelData", data);
    //   this.vehicleForm.controls['modelListId'].setValue(data[0]?.value)
    // }

    // if (controlName === 'vehicleLocation') {
    //   let filterLocationData = this.locationMaster.filter(item => item.id == tempValue)
    //   console.log("filterLocationData", filterLocationData);
    //   this.vehicleForm.controls['locationId'].patchValue(filterLocationData[0]?.locationName)
    // }

  }


  async validatePartMaster() {
    const partName = this.partMasterForm.controls['partName']?.value.toUpperCase().trim();
    const partNo = this.partMasterForm.controls['partNo']?.value;
    const partNum = typeof partNo === 'string' ? partNo.toUpperCase().trim() : partNo;
    const upc = this.partMasterForm.controls['upc']?.value;
    const partUpc = typeof upc === 'string' ? upc.toUpperCase().trim() : upc;
    if (partName && partNo && partUpc) {
      let query = [where('partName', '==', partName), where('partNo', '==', partNum), where('upc', '==', partUpc), where('status', '==', 'Delete')]
      await this.validationService.validateAndRecover(
        'partMaterialMaster',
        query,
        'status',
        this.partMasterForm.controls['partName'],
        PartMasterFormComponent,
        this.data,
        this.dialogRef
      );
      if (this.data.action === 'create') {
        const queries = [where('partName', '==', partName), where('partNo', '==', partNum), where('upc', '==', partUpc)]
        await this.validationService.checkDuplicationOnCreate(
          'partMaterialMaster',
          'partName',
          this.partMasterForm.controls['upc'],
          queries
        );;
      }
      if (this.data.action === 'edit') {
        const queries = [where('partName', '==', partName), where('partNo', '==', partNum), where('upc', '==', partUpc), where(documentId(), '!=', this.data?.id)]
        await this.validationService.checkDuplicationWhileUpdate(
          'partMaterialMaster',
          'partName',
          this.partMasterForm.controls['upc'],
          queries
        );
      }
    }
  }
}
