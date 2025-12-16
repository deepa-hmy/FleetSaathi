import { AfterViewInit, ChangeDetectorRef, Component, EventEmitter, Inject, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { ConfirmationDialogComponent } from '../confirmation-dialog/confirmation-dialog.component';
import { AddOptionService } from '../../services/add-option.service';
import { MatTableDataSource } from '@angular/material/table';
import { AutorazationService } from 'src/app/modules/authorization/autorazation.service';
import { MatSort, Sort } from '@angular/material/sort';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ColumnConfig } from '../../interfaces/column-config';
import { DocumentData } from '@angular/fire/firestore';
import { VehicleTypeMasterService } from 'src/app/modules/vehicle-type-master/vehicle-type-master.service';
import { elementAt } from 'rxjs';
import { BackendService } from '../../services/backend.service';

@Component({
  selector: 'app-add-option',
  templateUrl: './add-option.component.html',
  styleUrls: ['./add-option.component.scss']
})
export class AddOptionComponent implements AfterViewInit, OnInit {

  addOptionForm: FormGroup;
  hasChange: boolean;
  showLoader: boolean;
  dataSource = new MatTableDataSource;
  paginator: any;
  displayedColumns: string[] = ['value', 'action'];
  @ViewChild(MatSort) sort: MatSort
  originalData: any;
  optionId: string
  name: any;
  dailogResult: any;
  columnFilteringEnabled = false;

  constructor(@Inject(MAT_DIALOG_DATA) public data: any, public dialogRef: MatDialogRef<AddOptionComponent>, private fb: FormBuilder, public dialog: MatDialog, public addOptionService: AddOptionService, private vtmService: VehicleTypeMasterService, private cdr: ChangeDetectorRef, public backendService: BackendService) {
    // console.log("data", data);
    console.log('[AddOptionComponent] dialog data RECEIVED =', data);
    console.log('[AddOptionComponent] optionFaultId RECEIVED =', data?.optionFaultId);

    this.hasChange = false;
    //Create form based on VehicleTypeMaster interface  

    this.addOptionForm = this.fb.group({
      value: ["", [Validators.required]],
      liveData: [false,],
    });

    if (this.data?.changeControl) {
      this.updateFormControlName(this.data?.changeControl);
    }

  }

  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'value',
      header: 'Value',
      cell: (element: any) => `${element?.value ?? element?.faultType}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

  async ngOnInit(): Promise<void> {
    if (this.data.title == 'Edit') {
      this.addOptionService
        .getDataOfId(this.data.collection, this.data.id)
        .then((data: DocumentData | null) => {
          this.addOptionForm.patchValue(data as any);
        });
      this.hasChange = false;
    }
    if (this.data.title == 'Manage Body Type') {
      this.dataSource.paginator = this.paginator;
      this.dataSource.sort = this.sort;

      const requestData: any = {
        collection: this.data.collection,
      };
      const params: any = {
        collection: requestData.collection,
        ...Object.keys(this.data).reduce((acc: any, key: any) => {
          const normalizedKey = key?.toLowerCase();
          if ((normalizedKey.endsWith('id') || normalizedKey === 'type') && this.data[key]) {
            acc[key] = this.data[key]; // Add this key and its value to the accumulator
          }
          return acc;
        }, {})
      };

      if (this.data?.changeControl) {
        params['faultType'] = true;
      }

      (await this.addOptionService.getAllOptionData(params)).subscribe((data: any) => {
        console.log("data", data);
        this.originalData = data;
        this.dataSource.data = data;
        this.cdr.detectChanges();
      });
    }
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  async ngAfterViewInit() {
    this.addOptionForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
    if (this.data.showModal == 'showTable' || this.data.showModal == 'showAdd') {
      this.cdr.detectChanges();
      this.dataSource.paginator = this.paginator;
      this.dataSource.sort = this.sort;
      this.sort.sort({
        id: 'value',
        start: 'asc',
        disableClear: false
      });

      const requestData: any = {
        collection: this.data.collection,
      };
      const params: any = {
        collection: requestData.collection,
        ...Object.keys(this.data).reduce((acc: any, key: any) => {
          const normalizedKey = key?.toLowerCase();
          if ((normalizedKey.endsWith('id') || normalizedKey === 'type') && this.data[key]) {
            acc[key] = this.data[key]; // Add this key and its value to the accumulator
          }
          return acc;
        }, {})
      };
      if (this.data?.changeControl) {
        params['faultType'] = true;
      }
      (await this.addOptionService.getAllOptionData(params)).subscribe((data: any) => {
        console.log("data", data);
        this.originalData = data;
        this.dataSource.data = data;
        this.cdr.detectChanges();
      });


      // (await this.addOptionService.getAllOptionData(this.data.collection, this.data.vehicleCategoryId)).subscribe((data: any) => {
      //   this.cdr.detectChanges()
      //   this.originalData = data;
      //   this.dataSource.data = data;
      // });
    }
  }

  close() {
    // if (this.hasChange) {
    //   //show confirmation dialog
    //   const enterAnimationDuration = '225ms';
    //   const exitAnimationDuration = '225ms';
    //   const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
    //     width: '350px',
    //     enterAnimationDuration,
    //     exitAnimationDuration,
    //     data: {
    //       title: 'Are you sure?',
    //       message: 'Do you want to discard the changes?',
    //       confirmButtonText: 'Yes',
    //       cancelButtonText: 'No',
    //     },
    //   });
    //   consfirmDialogRef.afterClosed().subscribe(result => {
    //     console.log(`Dialog result: ${result}`);
    //     if (result) {
    //       this.dialogRef.close(status);
    //     }
    //   });
    // } else {
    // let data = {
    //   id: this.optionId,
    //   collectionName: this.data.collection
    // }
    // console.log("object data",data);
    let data = {
      value: this.name,
      collectionName: this.data.collection
    }
    console.log("object data", data);

    this.dialogRef.close(data);
    // this.dialogRef.close(this.dailogResult);
    // }
  }

  addDataToCollection() {
    // Construct the requestData object conditionally
    this.addOptionForm.controls?.['value']?.setValue(this.addOptionForm.controls['value']?.value.toUpperCase())
    this.addOptionForm.controls?.['faultType']?.setValue(this.addOptionForm.controls['faultType']?.value.toUpperCase())
    const requestData: any = {
      collection: this.data.collection,
      ...this.addOptionForm.value
    };

    // Prepare a parameters object to be sent to the service
    const params: any = {
      collection: requestData.collection,
      ...this.addOptionForm.value,
      // ...Object.keys(this.data).reduce((acc:any, key:any) => {
      //   if (key.endsWith('Id') && this.data[key]) {
      //     acc[key] = this.data[key];
      //   }
      ...Object.keys(this.data).reduce((acc: any, key: any) => {
        const normalizedKey = key?.toLowerCase();
        if ((normalizedKey.endsWith('id') || normalizedKey === 'type') && this.data[key]) {
          acc[key] = this.data[key]; // Add this key and its value to the accumulator
        }
        return acc;
      }, {})
    };

    console.log("params", params);


    // this.addOptionService
    //   .createNewOption(params)
    //   .then((success: any) => {
    //     this.showLoader = false;
    //     if (success) {
    //       this.cdr.detectChanges()
    //       let data = {
    //         value: this.addOptionForm.controls['value'].value,
    //         collectionName: this.data.collection
    //       }
    //       // this.dialogRef.close(data); //here after the add we close the data and set into dropdown
    //       this.name = this.addOptionForm.controls['value'].value;
    //       this.addOptionForm.controls['value'].reset();
    //       // this.resetauthRoleForm();
    //     }
    //   })
    //   .catch(() => {
    //     this.showLoader = false;
    //   });
    this.addOptionService
      .createNewOption(params)
      .then((success: boolean) => {
        this.showLoader = false;
        if (success) {
          const displayValue =
            this.addOptionForm.controls['value']?.value ??
            this.addOptionForm.controls['faultType']?.value ??
            null;

          this.dialogRef.close({
            value: displayValue,
            collectionName: this.data.collection
          });
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }
  updateDataToCollection() {
    this.addOptionForm.controls?.['value']?.setValue(this.addOptionForm.controls['value']?.value.toUpperCase())
    this.addOptionForm.controls?.['faultType']?.setValue(this.addOptionForm.controls['faultType']?.value.toUpperCase())
    console.log("this.addOptionForm.value update", this.addOptionForm.value);

    this.optionId = this.data.id;
    console.log("this.data", this.data);

    const requestData: any = {
      collection: this.data.collection,
      ...this.addOptionForm.value
    }
    // ...this.addOptionForm.value,
    const params: any = {
      collection: requestData.collection,
      // value: requestData?.value,

      ...(requestData?.value
        ? { value: requestData?.value }
        : { faultType: requestData?.faultType }),

      ...Object.keys(this.data).reduce((acc: any, key: any) => {
        const normalizedKey = key?.toLowerCase();
        if ((normalizedKey.endsWith('id') || normalizedKey === 'type') && this.data[key]) {
          acc[key] = this.data[key]; // Add this key and its value to the accumulator
        }
        return acc;
      }, {})
    };

    for (const key in this.data?.data) {
      if (
        this.data?.data.hasOwnProperty(key) &&  // Check if the key exists in the object
        key?.toLowerCase().endsWith('id') &&    // Check if the key ends with 'id' (case-insensitive)
        key.length > 2                          // Ensure key length is greater than 2 characters
      ) {
        // Add the key and its value to the params object
        params[key] = this.data?.data[key];
      }
    }

    params['id'] = this.optionId;
    console.log("params", params);
    this.addOptionService
      // .updateOption(this.data.collection, this.data.id, this.data.vehicleCategoryId, this.addOptionForm.value)
      .updateOption(params)
      .then((success: any) => {
        this.cdr.detectChanges();
        this.showLoader = false;
        if (this.data.collection == "vehicleCategories") {
        }
        let data = {
          id: this.data.id
        }
        this.dialogRef.close(data);
        // this.resetauthRoleForm();
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  deleteRecord(id: any) {
    this.addOptionService
      .deleteOption(this.data.collection, id)
      .then((success: any) => {
        this.cdr.detectChanges();
        this.showLoader = false;
        if (success) {
          this.resetauthRoleForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }


  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    element: any
  ): void {
    //open vehicly type master form dialog
    //if mobile then open router link instead of dialog
    console.log("element", element);

    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.width = '30vw';
    dialogConfig.height = '35vh';
    dialogConfig.maxWidth = '30vw';
    dialogConfig.maxHeight = '35vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      collection: this.data.collection,
      title: 'Edit',
      optionTitle: this.data.title,
      id: element.id,
      confirmButtonText: 'Update',
      cancelButtonText: 'Cancel',
      vehicleCategoryId: this.data?.vehicleCategoryId ? this?.data.vehicleCategoryId : ' ',
      type: this.data?.type ? this?.data.type : '',
      data: element
    };
    if (this?.data?.changeControl) {
      dialogConfig.data['changeControl'] = this?.data?.changeControl;
    }

    const dialogRef = this.dialog.open(
      AddOptionComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      this.dailogResult = result;
    });
  }

  openAddFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
  ): void {
    //open vehicly type master form dialog
    //if mobile then open router link instead of dialog

    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.width = '30vw';
    dialogConfig.height = '35vh';
    dialogConfig.maxWidth = '30vw';
    dialogConfig.maxHeight = '35vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      collection: this.data.collection,
      title: this.data.optionManageTitle,
      confirmButtonText: 'Add',
      cancelButtonText: 'Cancel',
      vehicleCategoryId: this.data?.vehicleCategoryId ? this?.data.vehicleCategoryId : ' ',
      type: this.data?.type ? this?.data.type : '',
      showModal: 'showAdd'
    };

    const dialogRef = this.dialog.open(
      AddOptionComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
    });
  }



  resetauthRoleForm() {
    this.addOptionForm.reset();
  }

  updateFormControlName(newControlName: string) {
    const currentControl = this.addOptionForm.get('value');
    const controlValue = currentControl?.value || '';
    const controlValidators = currentControl?.validator || null;

    this.addOptionForm.removeControl('value');

    this.addOptionForm.addControl(
      newControlName,
      this.fb.control(controlValue, controlValidators)
    );
  }

  ngOnDestroy() {
    // if (this.controlSubscription) {
    //   this.controlSubscription.unsubscribe();
    // }
    this.data = null;
  }

}
