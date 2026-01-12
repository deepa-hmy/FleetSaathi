import { Component, ElementRef, Inject, ViewChild } from '@angular/core';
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
import { ServiceCategoryMasterService } from '../../service-category-master/service-category-master.service';
import { ServiceItemMasterService } from '../service-item-master.service';
import { ServiceItemMaster } from 'src/app/shared/interfaces/service-item-master';
import { MatInput } from '@angular/material/input';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { E } from '@angular/cdk/keycodes';
import { forkJoin, firstValueFrom } from 'rxjs';


@Component({
  selector: 'app-service-item-master-form',
  templateUrl: './service-item-master-form.component.html',
  styleUrls: ['./service-item-master-form.component.scss'],
})
export class ServiceItemMasterFormComponent {
  @ViewChild('firstInput') firstInput: ElementRef;
  action: string;
  showLoader = false;
  itemMasterForm: FormGroup;
  hasChange: boolean;
  enableCreateButton = true;
  categoryData: any;
  AllCategoryData: any;
  categorycontrol: FormControl;
  currentactivityObjData: any
  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<ServiceItemMasterFormComponent>,
    public categoryMasterService: ServiceCategoryMasterService,
    public itemMasterService: ServiceItemMasterService,
    public dialog: MatDialog,
    public validationService: ValidationService,
    private backendService: BackendService,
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
      status: ['Active', Validators.compose([Validators.required])],
      categoryId: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(50)]),
      ],
      description: [null, Validators.compose([Validators.maxLength(200)])],
      timeInterval: [0, Validators.compose([])],
      intervalType: ['days', Validators.compose([])],
      kmInterval: [0, Validators.compose([])],
    });
    this.categorycontrol = this.itemMasterForm.get('categoryId') as FormControl;

    // this.categoryMasterService.getAllCategoryMaster('Active').subscribe(data => {
    //   this.categoryData = data;
    // });
  }

  ngOnInit(): void {
    this.initializeData()

    if (this.itemMasterForm) {
      const categoryControl = this.itemMasterForm.get('categoryId');
      if (categoryControl) {
        // categoryControl.valueChanges.subscribe(value => {
        //   // this.categoryMasterService.serviceCategoryMaster$.subscribe(data => {
        //   this.categoryData = this.filterOptions(this.AllCategoryData, value, 'category');
        //   // });
        // });
        categoryControl.valueChanges.subscribe(value => {
          // 🔐 If value is ID (after selection), do NOT filter
          if (typeof value !== 'string') {
            this.categoryData = this.AllCategoryData;
            return;
          }

          this.categoryData = this.filterOptions(this.AllCategoryData, value, 'category');
        });

      }
    }

  }

  initializeData() {
    forkJoin({
      AllCat: firstValueFrom(this.categoryMasterService.serviceCategoryMaster$),
      categoryData: firstValueFrom(this.categoryMasterService.getAllCategoryMaster('Active')),
    }).subscribe((res) => {
      console.log("res123", res)

      this.categoryData = res.categoryData
      this.AllCategoryData = res.AllCat


      if (this.data.action === 'edit') {
        this.action = 'edit';
        this.handlePatchData()
      } else if (this.data.action === 'view') {
        this.action = 'view';
        this.enableCreateButton = false;
        // this.itemMasterService
        //   .getItemMaster(this.data.id)
        //   .then((scm: DocumentData | null) => {
        //     if (!scm) {
        //       this.toasterService.error('Item data not found');
        //       return;
        //     }
        //     this.itemMasterForm.patchValue(scm as any);
        //     this.itemMasterForm.controls['itemName'].setValue(this.itemMasterForm.controls['itemName']?.value.toUpperCase())
        //     let categoryValue = this.itemMasterForm.controls['categoryId'].value;

        //     if (categoryValue) {
        //       this.categoryMasterService.serviceCategoryMaster$.subscribe(data => {
        //         let categoryData = data.filter((item: any) => item['id'] === categoryValue);
        //         const categoryId = categoryData[0]?.['categoryName'];
        //         console.log("categoryId", categoryId);
        //         this.itemMasterForm.controls['categoryId'].setValue(categoryId); // Use setValue to update
        //       });
        //     }
        //     if (this.itemMasterForm.value.resignDate !== null)
        //     this.hasChange = false;
        //   });
        this.itemMasterForm.disable();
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
        this.itemMasterForm.controls['itemName'].setValue(this.itemMasterForm.controls['itemName']?.value.toUpperCase())
        this.hasChange = false;
        // let categoryValue = this.itemMasterForm.controls['categoryId'].value;

        // if (categoryValue) {
        //   // this.categoryMasterService.serviceCategoryMaster$.subscribe(data => {
        //   let categoryData = this.AllCategoryData.filter((item: any) => item['id'] === categoryValue);
        //   const categoryId = categoryData[0]?.['categoryName'];
        //   console.log("categoryId", categoryId);
        //   this.itemMasterForm.controls['categoryId'].setValue(categoryId); // Use setValue to update
        // });
        // }
        setTimeout(() => {
          this.currentactivityObjData = this.itemMasterForm.value
        }, 500);
      });
  }
  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    if (this.data.action == 'create') {

      setTimeout(() => {
        this.firstInput?.nativeElement.focus({ preventScroll: true });
      }, 200);
    }
    this.itemMasterForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
  }

  filterOptions(options: any[], value: any, control: string): any[] {
    if (!value || typeof value !== 'string') return options;

    const filterValue = value.toLowerCase();

    if (control === 'category') {
      return options.filter(option =>
        option.categoryName?.toLowerCase().includes(filterValue)
      );
    }
    return options;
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

  // async submitForm() {
  //   this.itemMasterForm.controls['itemName']?.setValue(this.itemMasterForm.controls['itemName']?.value.toLowerCase())
  //   let itemName = this.itemMasterForm.controls['itemName']?.value;
  //   if (this.action === 'create') {
  //     const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
  //       'serviceItemMaster',
  //       'itemName',
  //       itemName
  //     );
  //     if (nameExists) {
  //       this.toasterService.showToasterWithAction(
  //         'Service Item Creation Failed: Duplicate Service Item Name',
  //         'Ok'
  //       );
  //       return false;
  //     }
  //     else{
  //       return true;
  //     }
  //   } 

  //   let categoryValue = this.itemMasterForm.controls['categoryId'].value;

  //   if (categoryValue) {
  //     // this.employeeMasterService.employeeDepartment$.subscribe(data => {
  //     let categoryData = this.categoryData.filter((item:any) => item['categoryName'] === categoryValue);
  //     const categoryId = categoryData[0]?.['id'];
  //     console.log("categoryId", categoryId);
  //     this.itemMasterForm.controls['categoryId'].setValue(categoryId); // Use setValue to update
  //     // });
  //   }


  //   if (this.action === 'create') {
  //     this.create();
  //   } 
  //   else if (this.action === 'edit') {
  //     this.update();
  //   }
  // }

  async submitForm(): Promise<boolean> {
    let newactivityObjData = this.itemMasterForm.value
    this.itemMasterForm.controls['itemName']?.setValue(this.itemMasterForm.controls['itemName']?.value?.toUpperCase()?.trim());

    if (this.action === 'create') {
      try {
        // const categoryValue = this.itemMasterForm.controls['categoryId'].value;
        // if (categoryValue) {
        //   const categoryData = this.categoryData.filter((item: any) => item['categoryName'] === categoryValue);
        //   const categoryId = categoryData[0]?.['id'];

        //   if (categoryId) {
        //     console.log('categoryId', categoryId);
        //     this.itemMasterForm.controls['categoryId'].setValue(categoryId); // Update categoryId field
        //   }
        //   await this.create();
        //   return true;
        // }
        // categoryId already ID hai
        await this.create();

      } catch (error) {
        console.error('Error during item creation:', error);
        this.toasterService.showToasterWithAction(
          'Error while checking for duplicate name or creating item.',
          'Ok'
        );
        return false;
      }
    }

    if (this.action === 'edit') {

      try {
        this.update(newactivityObjData);
        return true;

      } catch (error) {
        console.error('Error during item update:', error);
        this.toasterService.showToasterWithAction(
          'Error while updating the service item.',
          'Ok'
        );
        return false;
      }
    }

    return false;
  }


  create() {
    console.log("this.itemMasterForm.value", this.itemMasterForm.value);
    this.itemMasterService
      .createItemMaster(<ServiceItemMaster>this.itemMasterForm.value)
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

  update(newactivityObjectData: any) {
    console.log("newactivityObjectData", newactivityObjectData);
    console.log("currentactivityObjData", this.currentactivityObjData);

    // const categoryValue = this.itemMasterForm.controls['categoryId'].value;
    // if (categoryValue) {
    //   const categoryData = this.categoryData.filter((item: any) => item['categoryName'] === categoryValue);
    //   const categoryId = categoryData[0]?.['id'];

    //   if (categoryId) {
    //     console.log('categoryId', categoryId);
    //     this.itemMasterForm.controls['categoryId'].setValue(categoryId); // Update categoryId field
    //   }
    // }

    this.itemMasterService
      .updateItemMaster(
        this.data.id,
        <ServiceItemMaster>this.itemMasterForm.value,
        newactivityObjectData, this.currentactivityObjData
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

  onOptionSelectedLocation(event: any): void {
    // this.employeeForm.get(controlName)!.setValue(event);
    // const tempValue = event.option.value;
    // console.log("tempValue", tempValue);
    // let filterData = this.categoryData.filter((item: { id: any; }) => item.id == tempValue)
    // this.itemMasterForm.controls['categoryId'].setValue(filterData[0]?.categoryName)
    const categoryId = event.option.value;
    this.itemMasterForm.controls['categoryId'].setValue(categoryId);

  }
  displayCategory = (categoryId: string): string => {
    if (!categoryId || !this.AllCategoryData) return '';
    return (
      this.AllCategoryData.find((c: any) => c.id === categoryId)
        ?.categoryName ?? ''
    );
  };

  checkInvalidDepartment(value: any, data: any) {
    if (!value || !data) return false;

    // value is categoryId now
    const exists = data.some((item: any) => item.id === value);
    return !exists;
  }


  async validateItemMaster() {
    const itemName = this.itemMasterForm.controls['itemName']?.value?.toUpperCase()?.trim();
    if (itemName) {
      let query = [where('itemName', '==', itemName), where('status', '==', 'Delete')]
      await this.validationService.validateAndRecover(
        'serviceItemMaster',
        query,
        'status',
        this.itemMasterForm.controls['itemName'],
        ServiceItemMasterFormComponent,
        this.data,
        this.dialogRef
      );
      if (this.data.action === 'create') {
        const queries = [where('itemName', '==', itemName)]
        await this.validationService.checkDuplicationOnCreate(
          'serviceItemMaster',
          'itemName',
          this.itemMasterForm.controls['itemName'],
          queries
        );;
      }
      if (this.data.action === 'edit') {
        const queries = [where('itemName', '==', itemName), where(documentId(), '!=', this.data?.id)]
        await this.validationService.checkDuplicationWhileUpdate(
          'serviceItemMaster',
          'itemName',
          this.itemMasterForm.controls['itemName'],
          queries
        );
      }
    }
  }


}
