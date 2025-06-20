import { Component, ElementRef, Inject, ViewChild } from '@angular/core';
import { DocumentData, documentId, where } from '@angular/fire/firestore';
import { FormGroup, FormBuilder, Validators } from '@angular/forms';
import {
  MatDialogRef,
  MatDialog,
  MAT_DIALOG_DATA,
} from '@angular/material/dialog';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { ServiceCategoryMasterService } from '../../service-category-master/service-category-master.service';
import { InspectionItemMasterService } from '../inspection-item-master.service';
import { MatInput } from '@angular/material/input';
import { InspectionItemMaster } from 'src/app/shared/interfaces/inspection-item-master';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { forkJoin, firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-inspection-item-master-form',
  templateUrl: './inspection-item-master-form.component.html',
  styleUrls: ['./inspection-item-master-form.component.scss'],
})
export class InspectionItemMasterFormComponent {
  // @ViewChild(MatInput, { static: false }) firstInput: MatInput;
  @ViewChild('firstInput') firstInput: ElementRef;
  action: string;
  showLoader = false;
  itemMasterForm: FormGroup;
  hasChange: boolean;
  enableCreateButton = true;
  categoryData: any;
  AllCategoryData: any;
  currentactivityObjData: any
  // options: any[] = [];
  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<InspectionItemMasterFormComponent>,
    public categoryMasterService: ServiceCategoryMasterService,
    public itemMasterService: InspectionItemMasterService,
    private validationService: ValidationService,
    public dialog: MatDialog,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.action = 'create';
    this.hasChange = false;
    //Create form based on service item interface
    this.itemMasterForm = this.fb.group({
      itemName: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(50)]),
      ],
      category: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(50)]),
      ],
      description: [null],
      instruction: [null],
      onPassPhoto: [false],
      onPassComment: [false],
      onFailPhoto: [false],
      onFailComment: [false],
      status: ['Active', Validators.compose([Validators.required])],
    });
  }

  filterOptions(options: any[], value: string, control: string): any[] {
    if (value === null) return options;
    const filterValue = value.toLowerCase();
    if (control === 'category')
      return options.filter(option =>
        option['categoryName'].toLowerCase().includes(filterValue)
      );
    else return [];
  }

  ngOnInit(): void {
    this.initializeData()
    if (this.itemMasterForm) {
      const cityControl = this.itemMasterForm.get('category');
      // const locationTypeControl = this.itemMasterForm.get('locationType');
      if (cityControl) {
        cityControl.valueChanges.subscribe(city => {
          // this.categoryMasterService.getAllCategoryMaster("Active").subscribe(data => {
          this.categoryData = this.filterOptions(this.AllCategoryData, city, 'category');
          // });
        });
      }
    }


  }

  initializeData() {
    forkJoin({
      categoryData: firstValueFrom(this.categoryMasterService.getAllCategoryMaster("Active")),
      // vehicleList: firstValueFrom(this.backendService.getAllVehicleMasterOfLoggedInUser("Active")),
      // fuelStationList: this.vendorMasterService.getServiceCenterVendorMaster('fuel', 'Active'),
      // petroCards: firstValueFrom(this.petroCardService.getAllPetroCard("Active")),
      // vehicleTypeMasterData: firstValueFrom(this.vtmService.getAllVehicleTypeMaster())
    }).subscribe((res) => {
      console.log("res123", res)

      this.categoryData = res.categoryData
      this.AllCategoryData = res.categoryData

      if (this.data.action === 'edit') {
        setTimeout(() => {
          this.currentactivityObjData = this.itemMasterForm.value
        }, 500);
        this.action = 'edit';
        this.handlePatchData()
      } else if (this.data.action === 'view') {
        this.action = 'view';
        this.enableCreateButton = false;
        if (this.itemMasterForm.value.resignDate !== null)
          this.itemMasterForm.disable();
        // this.itemMasterService
        //   .getItemMaster(this.data.id)
        //   .then((scm: DocumentData | null) => {
        //     if (!scm) {
        //       this.toasterService.error('Item data not found');
        //       return;
        //     }
        //     this.itemMasterForm.patchValue(scm as any);
        //     let catId = this.itemMasterForm.controls['category'].value
        //     let catValue = this.categoryData.find((item: any) => item.id === catId)


        //     this.itemMasterForm.controls['category'].setValue(catValue.categoryName)
        //     this.hasChange = false;
        //   });
        this.handlePatchData()
      } else {
        this.action = 'create';

      }
    })
  }

  handlePatchData() {
    this.itemMasterService
      .getItemMaster(this.data.id)
      .then((scm: DocumentData | null) => {
        if (!scm) {
          this.toasterService.error('Item data not found');
          return;
        }
        this.itemMasterForm.patchValue(scm as any);
        let catId = this.itemMasterForm.controls['category'].value
        let catValue = this.AllCategoryData.find((item: any) => item.id === catId)


        this.itemMasterForm.controls['category'].setValue(catValue.categoryName)
        this.hasChange = false;
      });
  }
  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    if (this.data.action === 'create') {
      setTimeout(() => {
        this.firstInput.nativeElement.focus({ preventScroll: true });
      }, 200);
    }
    this.itemMasterForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
    // this.categoryMasterService.getAllCategoryMaster("Active").subscribe(data => {
    //   this.categoryData = data;
    // });
  }

  resetForm() {
    this.itemMasterForm.reset();
  }

  onKeyPress(event: any) {
    const input = event.target;
    const value = input.value + event.key;
    const pattern = /^\d+(\.\d{0,2})?$/;
    if (!pattern.test(value)) {
      event.preventDefault();
    }
  }

  addToList(event: any, control: any) {
    if (this.itemMasterForm && this.itemMasterForm.get(control)) {
      this.itemMasterForm.get(control)?.setValue(event.checked);
    }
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
  onOptionSelected(
    event: MatAutocompleteSelectedEvent,
    controlName: string
  ): void {
    const tempValue = event.option.value;
    // if (controlName === 'city') {
    //   this.itemMasterForm.patchValue({ city: tempValue });
    //   const obj: any = this.categoryData.find(
    //     (x: any) => tempValue.toLowerCase() === x.city.toLowerCase()
    //   );
    //   this.itemMasterForm.patchValue({ state: obj.state });
    // } else {
    //   this.itemMasterForm.patchValue({ locationType: tempValue });
    // }
  }
  submitForm() {
    let newactivityObjData = this.itemMasterForm.value
    this.itemMasterForm.controls['itemName'].setValue(this.itemMasterForm.controls['itemName'].value.toUpperCase().trim())

    console.log("formData", this.itemMasterForm.value);

    if (this.action === 'create') {
      this.create();
    } else if (this.action === 'edit') {
      this.update(newactivityObjData);
    }
  }

  async create() {

    // const noDuplicateItemName = await this.validationService.checkDuplication(
    //   'inspectionItemMaster',
    //   'itemName',
    //   this.itemMasterForm.controls['itemName'].value
    // )

    // if (noDuplicateItemName) {

    let catId = this.itemMasterForm.controls['category'].value
    let catValue = this.categoryData.find((item: any) => item.categoryName === catId)


    this.itemMasterForm.controls['category'].setValue(catValue.id)
    this.itemMasterService
      .createItemMaster(<InspectionItemMaster>this.itemMasterForm.value)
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

    // if (newactivityObjData.itemName == this.currentactivityObjData.itemName) {
    //   this.updateData(newactivityObjData)
    // }

    // else {
    //   const noDuplicateItemName = await this.validationService.checkDuplication(
    //     'inspectionItemMaster',
    //     'itemName',
    //     this.itemMasterForm.controls['itemName'].value
    //   )

    //   if (noDuplicateItemName) {
    let catId = this.itemMasterForm.controls['category'].value
    let catValue = this.categoryData.find((item: any) => item.categoryName === catId)


    this.itemMasterForm.controls['category'].setValue(catValue.id)
    this.itemMasterService
      .updateItemMaster(
        this.data.id,
        <InspectionItemMaster>this.itemMasterForm.value,
        newactivityObjData, this.currentactivityObjData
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
      })
    //   }
    // }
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

  async validateInsepctionItemMaster() {
    const itemName = this.itemMasterForm.controls['itemName']?.value.toUpperCase().trim();
    let query = [where('itemName', '==', itemName), where('status', '==', 'Delete')]
    await this.validationService.validateAndRecover(
      'inspectionItemMaster',
      query,
      'status',
      this.itemMasterForm.controls['itemName'],
      InspectionItemMasterFormComponent,
      this.data,
      this.dialogRef
    );
    if (this.data.action === 'create') {
      const queries = [where('itemName', '==', itemName)]
      await this.validationService.checkDuplicationOnCreate(
        'inspectionItemMaster',
        'itemName',
        this.itemMasterForm.controls['itemName'],
        queries
      );;
    }
    if (this.data.action === 'edit') {
      const queries = [where('itemName', '==', itemName), where(documentId(), '!=', this.data?.id)]
      await this.validationService.checkDuplicationWhileUpdate(
        'inspectionItemMaster',
        'itemName',
        this.itemMasterForm.controls['itemName'],
        queries
      );
    }
  }
}
