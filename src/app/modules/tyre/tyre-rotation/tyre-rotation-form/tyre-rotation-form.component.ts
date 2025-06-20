import { Component, ElementRef, Inject, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { Editor, Toolbar } from 'ngx-editor';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { TyreRotationService } from '../tyre-rotation.service';
import { DocumentData } from '@angular/fire/firestore';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import {
  RoationTreadPosition,
  TyreRotation,
} from 'src/app/shared/interfaces/tyre/tyre-rotation';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { vehicleAxleConfiguration } from 'src/app/shared/interfaces/tyre/tyre-mount-unmount';
import { TyreMountUnmountService } from '../../tyre-mount-unmount/tyre-mount-unmount.service';
import { VehicleTypeMasterService } from 'src/app/modules/vehicle-type-master/vehicle-type-master.service';
import { AxleConfigurationRotationComponent } from '../axle-configuration-rotation/axle-configuration-rotation.component';
import { MatTableDataSource } from '@angular/material/table';

@Component({
  selector: 'app-tyre-rotation-form',
  templateUrl: './tyre-rotation-form.component.html',
  styleUrls: ['./tyre-rotation-form.component.scss'],
})
export class TyreRotationFormComponent {
  action: string;
  showLoader = false;
  tyreRotationForm: FormGroup;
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
  vehicleMaster: VehicleMaster[];
  today = new Date();
  filteredVehicle: VehicleMaster[];
  filteredTechnician: any[];
  draggedItem!: any;
  draggedItemTemp!: any;
  selectedVehicle: any;
  axleConfig: vehicleAxleConfiguration[];
  @ViewChild('filterValue1') filterValue1: any;
  tempVehicleList: any[] = [];

  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('autoInput2') autoInput2: ElementRef;
  @ViewChild(AxleConfigurationRotationComponent)
  axleConfigRotationComponent: AxleConfigurationRotationComponent;
  displayedColumns: string[] = [
    'tyreSN',
    'prevTreadPosition',
    'postTreadPosition',
    // 'remove',
  ];
  dataSource: MatTableDataSource<RoationTreadPosition>;
  updatedTreadPositionIds: string[] = [];
  configHistory: RoationTreadPosition[] = [];
  vehicleSelected = false;
  tyreEntry: any;
  vehicleMake: any;
  vehicleModel: any;
  selectedVehicleData: any;

  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<TyreRotationFormComponent>,
    public dialog: MatDialog,
    public tyreRotationService: TyreRotationService,
    private tyreMountUnmountservice: TyreMountUnmountService,
    public vtmService: VehicleTypeMasterService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {

    this.vtmService.vehicleMakes$.subscribe(data => {
      this.vehicleMake = data;
    })

    this.vtmService.vehicleModels$.subscribe(data => {
      this.vehicleModel = data;
    })
    this.action = 'create';
    this.hasChange = false;
    //Create form based on VehicleTypeMaster interface
    this.tyreRotationForm = this.fb.group({
      vehicle: [null, Validators.compose([Validators.required])],
      currentMileage: [null, Validators.compose([Validators.required])],
      //axleConfigBeforeRotation: [null, [Validators.required, Validators.min(0)]],
      rotationDate: [new Date(), Validators.compose([Validators.required])],
      //axleConfigAfterRotation: [null, Validators.compose([Validators.required])],
      rotationDetails: [null, Validators.compose([Validators.required])],
      technician: [null, Validators.compose([Validators.required])],
      labourCost: [null],
      notes: [null],
      // , Validators.compose([Validators.required])   
    });
  }

  ngOnInit(): void {
    this.editor = new Editor();
    if (this.data.action === 'edit') {
      this.action = 'edit';
      this.tyreRotationService
        .getTyreRotation(this.data.id)
        .then((tyreRotation: DocumentData | null) => {
          if (!tyreRotation) {
            this.toasterService.error('Tyre Rotation Entry not found');
          }
          this.formatDates(tyreRotation);
          this.selectedModel(tyreRotation!['vehicle'] as string);
          this.configHistory = (tyreRotation as any).rotationDetails
          this.dataSource = new MatTableDataSource(this.configHistory);
          this.tyreRotationForm.patchValue(tyreRotation as any);
          console.log("record", tyreRotation);

          const vehicle = this.vehicleMaster.find(
            (x: any) => x.id == tyreRotation!['vehicle']
          );
          console.log("vehicle", vehicle);

          this.selectedVehicle = vehicle
          this.tyreRotationForm.patchValue({ vehicle: vehicle?.numberPlate as string });
          this.tyreRotationForm.get('vehicle')?.disable();
          this.vehicleSelected = true;
          this.hasChange = false;
        });
    } else if (this.data.action === 'view') {
      this.action = 'view';
      this.tyreRotationService
        .getTyreRotation(this.data.id)
        .then((tyreRotation: DocumentData | null) => {
          if (!tyreRotation) {
            this.toasterService.error('Tyre Rotation Entry not found');
          }
          this.formatDates(tyreRotation);
          this.selectedModel(tyreRotation!['vehicle'] as string);
          this.configHistory = (tyreRotation as any).rotationDetails
          this.dataSource = new MatTableDataSource(this.configHistory);
          this.tyreRotationForm.patchValue(tyreRotation as any);
          console.log("record", tyreRotation);

          const vehicle = this.vehicleMaster.find(
            (x: any) => x.id == tyreRotation!['vehicle']
          );
          console.log("vehicle", vehicle);

          this.selectedVehicle = vehicle
          this.tyreRotationForm.patchValue({ vehicle: vehicle?.numberPlate as string });
          // this.tyreRotationForm.get('vehicle')?.disable();
          this.tyreRotationForm.disable();
          this.hasChange = false;
        });
    }

    this.vehicleMaster = this.data.vehicleMaster;
    this.tyreEntry = this.data.tyreEntry;
    // this.configHistory = cloneDeep(this.draggedItem);
    // // if(!!this.configHistory) {
    //   this.dataSource = new MatTableDataSource(
    //     this.configHistory.filter((x: any) => x.status == 'mount')
    //   );
    // // }
    //this.dataSource = new MatTableDataSource(this.axleConfig);
  }

  // make sure to destory the editor
  ngOnDestroy(): void {
    this.editor.destroy();
  }

  ngAfterViewInit() {
    this.tyreRotationForm.valueChanges.subscribe(value => {
      // this.hasChange = Object.keys(initialValue).some(key => this.form.value[key] !=
      //                   initialValue[key])
      this.hasChange = true;
    });
  }

  selectAllText(control: string) {
    if (control === 'autoInput1') { this.autoInput1.nativeElement.select(); this.filteredVehicle = this.vehicleMaster }
    else if (control === 'autoInput2') this.autoInput2.nativeElement.select();
  }

  onOptionSelected(
    event: MatAutocompleteSelectedEvent,
    controlName: string
  ): void {
    const tempValue = event.option.value;
    if (controlName === 'vehicle') {
      const vehicle = this.vehicleMaster.find(
        (x: any) => x.id == tempValue
      )?.numberPlate;
      this.tyreRotationForm.patchValue({ vehicle: vehicle });
      this.vehicleSelected = true;
      this.selectedModel(tempValue as string);
    }
  }

  formatDates(tyreRotation: any) {
    tyreRotation!['rotationDate'] = !!tyreRotation!['rotationDate']
      ? tyreRotation!['rotationDate'].toDate()
      : null;
  }

  public filterTyreVehicle(event: any) {
    const filterValue = event.target.value.toLowerCase();
    this.filteredVehicle = this.vehicleMaster.filter(option =>
      option.numberPlate.toLowerCase().includes(filterValue)
    );
  }

  public filterTechnician(event: any) {
    const filterValue = event.target.value.toLowerCase();
  }

  async selectedModel(id: string) {
    // fetch vehicleTypeMaster based on make and model
    const selectedVM = this.vehicleMaster.find((item: any) => item.id == id);
    console.log('vtmId', selectedVM);
    if (selectedVM) {
      // this.selectedVehicle = selectedVM;
      this.selectedVehicleData = selectedVM;
      this.vtmService
        .getVehicleTypeMaster(this.selectedVehicleData.vehicleTypeMaster)
        .then((vtm: DocumentData | null) => {
          this.selectedVehicleData = [this.selectedVehicleData, vtm];
          //console.log(this.selectedVehicle);
        });
      await this.getVehicleAxleConfiguration(selectedVM!.id);
    }
  }

  getVehicleAxleConfiguration(vehicleId: string) {
    this.tyreMountUnmountservice
      .getVehicleAxleConfiguration(vehicleId)
      .subscribe(data => {
        this.axleConfig = data as vehicleAxleConfiguration[];
        this.draggedItem = this.axleConfig;
        //this.configHistory = [];
        this.setAxleConfig(this.axleConfig);
      });
  }

  setAxleConfig(axleConfig: vehicleAxleConfiguration[]) {
    this.axleConfig = [];
    this.axleConfig.push(...axleConfig);
    //this.dataSource = new MatTableDataSource(this.axleConfig);
    console.log(axleConfig);
  }

  setRotationDataSource(config: any[]) {
    if (this.action == 'create') {
      this.configHistory = config.map(item => ({
        tyreId: item.tyreId,
        prevTreadPosition: this.configHistory.length
          ? (this.configHistory.find((i: any) => i.tyreId == item.tyreId)
            ?.prevTreadPosition as string)
          : `${item.axle} - ${item.position}`,
        postTreadPosition: this.configHistory.length
          && item.isPostRotation ? `${item.axle} - ${item.position}` : '',
      }));
    }
    this.tyreRotationForm.patchValue({ rotationDetails: this.configHistory });
    this.dataSource = new MatTableDataSource(this.configHistory);
  }

  setUpdatedItemId(id: string[]) {
    this.updatedTreadPositionIds.push(...id);
  }

  submittyreRotationForm() {
    this.showLoader = true;
    if (this.action === 'create') {
      this.createTyreRotation();
    } else if (this.action === 'edit') {
      this.updatetyreRotation();
    }
  }

  async createTyreRotation() {
    try {
      const payload: TyreRotation = this.tyreRotationForm.value;

      const vehicle = this.vehicleMaster.find(
        (x: any) => x.numberPlate == payload.vehicle
      );

      const vehicleNo = vehicle?.numberPlate as string
      // // Call saveAxleConfig and wait for it to complete
      payload.vehicle = vehicle!.id
      console.log("payload", payload);


      await this.updateAxleConfig();
      // Once saveAxleConfig is successful, call createTyreRotation
      const success = await this.tyreRotationService.createTyreRotation(
        <TyreRotation>payload, vehicleNo
      );
      // If createTyreRotation is successful, perform necessary actions
      if (success) {
        this.showLoader = false;
        this.resettyreRotationForm();
        this.dialogRef.close();
      }
    } catch (error) {
      // Handle any errors that may occur during the process
      console.error('Error:', error);
      this.showLoader = false;
    }
  }

  updateAxleConfig() {
    this.showLoader = true; // Assuming you have a loader to show while the API calls are being made
    let axleConfig: any = [];
    this.updatedTreadPositionIds.forEach((item: any) => {
      axleConfig.push(this.draggedItem.find((i: any) => i.id == item));
    });
    // Iterate over each element in axleConfig array
    for (let config of axleConfig) {
      // Assuming createVehicleTreadPosition returns a Promise
      this.tyreMountUnmountservice
        .updateVehicleAxleConfiguartion(config.id, <vehicleAxleConfiguration>config)
        .then((success: any) => {
          // API call success
          if (success) {
            // Update the form with the value
            console.log(success);
          }
        })
        .catch(() => {
          // Handle error if any
        })
        .finally(() => {
          // Hide loader once API call is completed
          this.showLoader = false;
        });
    }
  }

  async updatetyreRotation() {
    this.showLoader = true;
    try {
      const payload: TyreRotation = this.tyreRotationForm.value;
      payload.vehicle = this.selectedVehicle.id
      console.log("payload", payload);
      console.log("this.data", this.data);

      const vehicleNo = this.vehicleMaster.find(
        (x: any) => x.id == payload.vehicle
      )?.numberPlate as string;
      // payload.vehicle = this.vehicleMaster.find(
      //   (x: any) => x.numberPlate == payload.vehicle
      // )?.id as string;
      // Call saveAxleConfig and wait for it to complete
      await this.updateAxleConfig();
      // Once saveAxleConfig is successful, call createTyreRotation
      const success = await this.tyreRotationService.updateTyreRotation(
        this.data.id,
        <TyreRotation>payload, this.selectedVehicle.numberPlate

      );
      // If createTyreRotation is successful, perform necessary actions
      if (success) {
        this.showLoader = false;
        this.resettyreRotationForm();
        this.dialogRef.close();
      }
    } catch (error) {
      // Handle any errors that may occur during the process
      console.error('Error:', error);
      this.showLoader = false;
    }
  }

  resettyreRotationForm() {
    this.tyreRotationForm.reset();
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

  deleteRecord(element: vehicleAxleConfiguration) { }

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

  getValueById(id: string, type: string) {
    let value = "";
    if (type === 'tyreSN') {
      value = this.tyreEntry.find((x: any) => x.id === id)?.tyreId as string;
    }
    else if (type === 'vehicleMake') {
      value = this.vehicleMake.find((vehicleMake: any) => vehicleMake.id === id)?.value;
    }
    else if (type === 'vehicleModel') {
      value = this.vehicleModel.find((vehicleModel: any) => vehicleModel.id === id)?.value;
    }
    return value;

  }



  applyFilter(flag: string) {
    if (flag === 'filterValue1') {
      const filterText = (
        this.filterValue1.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();
      this.tempVehicleList = this.vehicleMaster.filter((x: any) => {
        return (
          x?.numberPlate?.trim().toLowerCase().includes(filterText) ||
          x?.make?.trim().toLowerCase().includes(filterText) ||
          x?.model?.trim().toLowerCase().includes(filterText) ||
          x?.yearOfManufacture?.toString().toLowerCase().includes(filterText)
        );
      });
    }
  }

  async onInputFocus(flag: string) {
    if (flag === 'filterValue1') {
      this.tempVehicleList = this.vehicleMaster;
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
    this.tyreRotationForm.patchValue({ vehicle: undefined });
    this.vehicleSelected = false;
    this.selectedModel('' as string);
  }

  selectVehicle(selectedVehicle: any) {
    this.selectedVehicle = selectedVehicle;
    const vehicle = this.vehicleMaster.find(
      (x: any) => x.id == selectedVehicle.id
    )?.numberPlate;
    this.tyreRotationForm.patchValue({ vehicle: vehicle });
    this.vehicleSelected = true;
    this.selectedModel(this.selectedVehicle.id as string);



  }
}
