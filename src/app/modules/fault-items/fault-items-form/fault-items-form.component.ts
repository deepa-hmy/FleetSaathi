import { ChangeDetectorRef, Component, ElementRef, Inject, ViewChild } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { FaultItemsService } from '../fault-items.service';
import { FaultItemMaster } from 'src/app/shared/interfaces/fault-item';
import { DocumentData, documentId, where } from '@angular/fire/firestore';
import { firstValueFrom, forkJoin, of, switchMap } from 'rxjs';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { aY } from '@fullcalendar/core/internal-common';

@Component({
  selector: 'app-fault-items-form',
  templateUrl: './fault-items-form.component.html',
  styleUrls: ['./fault-items-form.component.scss']
})
export class FaultItemsFormComponent {

  @ViewChild('firstInput') firstInput: ElementRef;
  @ViewChild('autoInput1') autoInput1: ElementRef;

  action: string;
  showLoader = false;
  faultMasterForm: FormGroup;
  hasChange: boolean;
  categoryData: any;
  AllCategoryData: any;
  faultData: any = [];
  faultCopyData: any = [];
  categorycontrol: FormControl;
  currentactivityObjData: any
  // faultTypecontrol: FormControl;
  categoryId: string;
  // AllCategoryId: string;
  faultTypesData: DocumentData[];
  aLLFaultTypesData: DocumentData[];
  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<FaultItemsFormComponent>,
    public faultItemsService: FaultItemsService,
    public dialog: MatDialog,
    private cdr: ChangeDetectorRef,
    private validationService: ValidationService,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    console.log("data", this.data);

    this.action = 'create';
    this.hasChange = false;
    //Create form based on service item interface
    this.faultMasterForm = this.fb.group({
      faultType: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(50)]),
      ],
      categoryId: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(50)]),
      ],
      description: [null, Validators.compose([Validators.maxLength(200)])],
      status: ['Active', Validators.compose([Validators.required])],

    });
    this.categorycontrol = this.faultMasterForm.get('categoryId') as FormControl;
    // this.faultTypecontrol = this.faultMasterForm.get('faultTypeId') as FormControl;

    // this.faultItemsService.getAllCategoryMaster('Active').subscribe(async data => {
    //   this.categoryData = data;
    //   console.log("getAllCategoryMaster", this.categoryData);
    // });

    // this.faultItemsService.getAllFaultsTypes().subscribe(res => {
    //   this.faultTypesData = res;
    //   console.log("faultTypesData", this.faultTypesData);

    // })

  }

  ngOnInit(): void {

    this.initializeData()
    if (this.faultMasterForm) {
      const categoryControl = this.faultMasterForm.get('categoryId');
      // const faultTypeControl = this.faultMasterForm.get('faultTypeId');
      if (categoryControl) {
        categoryControl.valueChanges.subscribe(value => {
          this.faultItemsService.category$.subscribe(data => {
            this.categoryData = this.filterOptions(data, value, 'category');
          });
        });
      }
      // if (faultTypeControl) {
      //   faultTypeControl.valueChanges.subscribe(value => {
      //     // this.faultItemsService.faultTypes$.subscribe(data => {
      //       this.faultData = this.filterOptions(this.faultCopyData, value, 'faultType');
      //     // });
      //   });
      // }
    }

  }

  initializeData() {
    forkJoin({
      faultTypesData: firstValueFrom(this.faultItemsService.getAllFaultsTypes()),
      categoryData: firstValueFrom(this.faultItemsService.getAllCategoryMaster('Active')),
      // vehicleList: firstValueFrom(this.backendService.getAllVehicleMasterOfLoggedInUser("Active")),
      // fuelStationList: this.vendorMasterService.getServiceCenterVendorMaster('fuel', 'Active'),
      // petroCards: firstValueFrom(this.petroCardService.getAllPetroCard("Active")),
      // vehicleTypeMasterData: firstValueFrom(this.vtmService.getAllVehicleTypeMaster())
    }).subscribe((res) => {
      console.log("res123", res)

      this.categoryData = res.categoryData
      this.AllCategoryData = res.categoryData
      this.faultTypesData = res.faultTypesData;
      this.aLLFaultTypesData = res.faultTypesData;



      if (this.data.action === 'edit') {
        setTimeout(() => {
          this.currentactivityObjData = this.faultMasterForm.value
        }, 500);
        this.action = 'edit';

        this.handlePatchData()
      }

      if (this.data.action === 'view') {
        this.action = 'view';
        // this.faultItemsService
        //   .getFaultItemsById(this.data.id)
        //   .subscribe((scm: DocumentData | any) => {
        //     if (!scm) {
        //       this.toasterService.error('Location not found');
        //       return;
        //     }
        //     this.faultMasterForm.patchValue(scm[0] as any);
        //     // this.faultMasterForm.controls['categoryId'].setValue(scm[0]?.['categoryId']?.toUpperCase())
        //     this.categoryId = scm[0]?.categoryId;
        //     console.log("scm[0]?.category", scm[0]?.categoryId);

        //     // this.faultData = this.faultTypesData.filter(data=>data['optionFaultId'] == this.categoryId)
        //     // console.log("this.faultData ",this.faultData);
        //     // this.faultMasterForm.controls['faultTypeId'].setValue(this.faultData[0]?.value);

        //     let categoryValue = this.faultMasterForm.controls['categoryId'].value;
        //     if (categoryValue) {
        //       // this.faultItemsService.category$.subscribe(data => {
        //       let categoryData = this.AllCategoryData.filter((item: any) => item['id'] === categoryValue);
        //       const categoryId = categoryData[0]?.['categoryName'];
        //       console.log("categoryId", categoryId);
        //       this.faultMasterForm.controls['categoryId'].setValue(categoryId); // Use setValue to update
        //       // });
        //     }
        //     // this.loadFaultTypes(scm[0]?.category);
        //   });
        this.handlePatchData()

        this.faultMasterForm.disable();

      }
    })
  }

  handlePatchData() {
    this.faultItemsService
      .getFaultItemsById(this.data.id)
      .subscribe((scm: DocumentData | any) => {
        if (!scm) {
          this.toasterService.error('Location not found');
          return;
        }
        console.log("scm", scm);

        let patchValueData = scm[0];
        this.faultMasterForm.patchValue(patchValueData);
        // this.faultMasterForm.controls['categoryId'].setValue(patchValueData['categoryId']?.toUpperCase())
        // this.faultMasterForm.patchValue(scm[0] as any);
        this.categoryId = scm[0]?.categoryId;
        console.log("scm[0]?.category", scm[0]?.categoryId);
        // this.faultItemsService.faultTypesData$.subscribe(async data => {
        //   this.faultData = await data.filter((item:any) => item['optionFaultId'] === this.categoryId);
        //   this.faultCopyData = this.faultData
        //   console.log("faultsData",this.faultData);            
        //   const categoryId = this.faultData[0]?.['value'];
        //   console.log("categoryId", categoryId);
        //   this.faultMasterForm.controls['faultTypeId'].setValue(categoryId); // Use setValue to update
        // })

        // let faultData = this.faultTypesData.filter(data=>data['optionFaultId'] === this.categoryId)
        // console.log("this.faultData ",this.faultData);
        // this.faultMasterForm.controls['faultType'].setValue(faultData[0]?.['value']);

        let categoryValue = this.faultMasterForm.controls['categoryId'].value;

        if (categoryValue) {
          // this.faultItemsService.category$.subscribe(data => {
          let categoryData = this.AllCategoryData.filter((item: any) => item['id'] === categoryValue);
          const categoryId = categoryData[0]?.['categoryName'];
          console.log("categoryId", categoryId);
          this.faultMasterForm.controls['categoryId'].setValue(categoryId); // Use setValue to update
          // });
        }
        // this.faultItemsService.getAllFaultsTypes().subscribe(res=>{           
        //   let faultData = res.filter(data=>data['optionFaultId'] === this.categoryId)
        //   const faultId = this.faultData[0]?.['categoryName'];
        //   console.log("this.faultData ",this.faultData);
        //   this.faultMasterForm.controls['faultType'].setValue(this.faultData[0]?.value);
        // })

        // this.loadFaultTypes(scm[0]?.category);
        // this.faultItemsService.getFaultsTypesByID(scm[0]?.category).subscribe(res => {
        //   this.faultData = res;
        //   if (this.faultData && this.faultData.length > 0) {
        //     console.log("this.faultData", this.faultData);
        //     // this.faultMasterForm.controls['faultType'].setValue(this.faultData[0]?.id);
        //     console.log("patchValueData",patchValueData);

        //     this.faultMasterForm.patchValue(patchValueData);


        //   }
        // });
      });
  }
  ngAfterViewInit() {
    if (this.data.action === 'create') {
      setTimeout(() => {

        this.autoInput1?.nativeElement.focus({ preventScroll: true });
      }, 200);
    }
  }


  filterOptions(options: any[], value: string, control: string): any[] {
    if (control == 'faultType' && value === null) {
      return this.faultData;
    }
    if (control == 'category' && value === null) {
      return options;
    }
    const filterValue = value?.toLowerCase();
    if (control === 'category')
      return options?.filter(option =>
        option['categoryName']?.toLowerCase()?.includes(filterValue)
      );
    else if (control === 'faultType')
      return options?.filter(option =>
        option['value']?.toLowerCase()?.includes(filterValue)
      );
    else return [];
  }


  OpenActivityLog(arg0: string, arg1: string, arg2: string, arg3: string) {

  }
  close() {
    this.dialogRef.close()
  }

  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
  }

  onOptionSelected(event: MatAutocompleteSelectedEvent): void {
    const tempValue = event.option.value;
    this.categoryId = tempValue;
    if (tempValue) {
      this.faultItemsService.getFaultsTypesByID(tempValue).subscribe(async res => {
        console.log("getFaultsTypesByID", res);
        this.faultData = await res;
        this.faultCopyData = this.faultData;
      })

      let filterData = this.categoryData.filter((item: any) => item.id == tempValue)
      console.log("filterData", filterData, filterData[0]?.categoryName);
      this.faultMasterForm.controls['categoryId'].setValue(filterData[0]?.categoryName?.toUpperCase());
    }
    // this.faultItemsService.category$
  }

  submitForm() {
    let newactivityObjData = this.faultMasterForm.value
    let categoryValue = this.faultMasterForm.controls['categoryId'].value;
    let faultTypeValue = this.faultMasterForm.controls['faultType'].setValue(this.faultMasterForm.controls['faultType'].value.toUpperCase().trim());
    console.log("categoryValue", categoryValue);
    console.log("faultTypeValue", faultTypeValue);

    if (categoryValue) {
      console.log("categoryData", this.categoryData);
      let categoryData = this.categoryData.filter((item: any) => item['categoryName'] == categoryValue.toUpperCase());
      const categoryId = categoryData[0]?.['id'];
      console.log("categoryId", categoryId);
      this.faultMasterForm.controls['categoryId'].setValue(categoryId); // Use setValue to update
    }
    // if (faultTypeValue) {
    //   console.log("faultData", this.faultData);

    //   // let faultTypeData = this.faultData.filter((item:any) => item['value'] === faultTypeValue);
    //   // const faultTypeId = faultTypeData[0]?.['id'];
    //   // console.log("faultTypeId", faultTypeId);
    //   // this.faultMasterForm.controls['faultTypeId'].setValue(faultTypeValue); // Use setValue to update
    // }
    if (this.action === 'create') {
      this.create();
    } else if (this.action === 'edit') {
      this.update(newactivityObjData);
    }
  }

  create() {
    console.log("this.faultMasterForm.value", this.faultMasterForm.value);
    this.faultItemsService
      .createaFaultItemMaster(<FaultItemMaster>this.faultMasterForm.value)
      .then((success: any) => {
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
    this.faultMasterForm.reset()
  }

  update(newactivityObjData: any) {
    this.faultItemsService
      .updateFaultItemMaster(
        this.data.id,
        <FaultItemMaster>this.faultMasterForm.value,
        newactivityObjData,
        this.currentactivityObjData
      )
      .then((success: any) => {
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

  checkInvalidCategory(value: any, data: any) {
    // let value = this.vtmForm.controls['category'].value
    // console.log("value",value);
    // console.log("data",data);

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
  async validateFaultMaster() {
    const faultType = this.faultMasterForm.controls['faultType']?.value.toUpperCase().trim();
    if (faultType) {

      let query = [where('faultType', '==', faultType), where('status', '==', 'Delete')]
      await this.validationService.validateAndRecover(
        'faultItems',
        query,
        'status',
        this.faultMasterForm.controls['faultType'],
        FaultItemsFormComponent,
        this.data,
        this.dialogRef
      );
      if (this.data.action === 'create') {
        const queries = [where('faultType', '==', faultType)]
        await this.validationService.checkDuplicationOnCreate(
          'faultItems',
          'faultType',
          this.faultMasterForm.controls['faultType'],
          queries
        );;
      }
      if (this.data.action === 'edit') {
        const queries = [where('faultType', '==', faultType), where(documentId(), '!=', this.data?.id)]
        await this.validationService.checkDuplicationWhileUpdate(
          'faultItems',
          'faultType',
          this.faultMasterForm.controls['faultType'],
          queries
        );
      }
    }
  }

}
