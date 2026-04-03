import { Component, ElementRef, EventEmitter, Inject, Input, Output, ViewChild } from '@angular/core';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { MomentDateAdapter, MAT_MOMENT_DATE_ADAPTER_OPTIONS } from '@angular/material-moment-adapter';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { DateAdapter, MAT_DATE_LOCALE, MAT_DATE_FORMATS } from '@angular/material/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import * as moment from 'moment';
import { MY_FORMATS } from 'src/app/modules/employee-master/employee-master.component';
import { EmployeeMasterService } from 'src/app/modules/employee-master/employee-master.service';
import { VehicleRegisterService } from 'src/app/modules/vehicle-register/vehicle-register.service';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { DocAllocationService } from 'src/app/shared/services/doc-allocation.service';
import { MaintenanceVehicleTrackerFormComponent } from '../../maintenance-vehicle-tracker-form/maintenance-vehicle-tracker-form.component';
import { VendorMasterService } from 'src/app/modules/vendor-master/vendor-master.service';
import { LocationMasterService } from 'src/app/modules/location-master/location-master.service';
import { firstValueFrom, forkJoin } from 'rxjs';

import { MaintenanceVehicleTrackerService } from '../../maintenance-vehicle-tracker.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { VehicleOut, VehicleTracker } from 'src/app/shared/interfaces/vehicleTracker';
import { MatDatepickerInputEvent } from '@angular/material/datepicker';
import { NgxMatDatepickerInputEvent } from '@angular-material-components/datetime-picker/lib/datepicker-input-base';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ValidationService } from 'src/app/shared/services/validation.service';

@Component({
  selector: 'app-vehicle-out-form',
  templateUrl: './vehicle-out-form.component.html',
  styleUrls: ['./vehicle-out-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class VehicleOutFormComponent {
  @Input() inputData = '';
   @Input() moduleType: string;
  @Input() modelData: DocumentData;
  @Output() formData = new EventEmitter<any>();
  @ViewChild('filterValue1') filterValue1: any;
  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('assignedBy') assignedBy: ElementRef;
  @ViewChild('assignedTo') assignedTo: ElementRef;
  @ViewChild('driverid') driverid: ElementRef;
  showLoader: any;
  vehicleOutForm: FormGroup;
  odometerReadingControl: FormControl = new FormControl();
  selectedVehicleData: any;
  action = 'create';
  paymentModeList: any[];
  tempVehicleList: any[] = [];
  vehicleList: any[] = [];
  selectedEntry: any;
  enableCreateButton = true;
  vendorData: any[] = []
  allVendorData: any[] = []
  locationData: any[] = []
  hasChange: boolean;
  currentactivityObjData: any
  // "service4", "service3", "service2", "service1"
  Reasons = [
    { value: "Scheduled Maintenance" },
    { value: "Unscheduled Maintenance" },
    { value: "Breakdown repairs" },
    { value: "others" }
  ]
  allReasons = [
    { value: "Scheduled Maintenance" },
    { value: "Unscheduled Maintenance" },
    { value: "Breakdown repairs" },
    { value: "others" }
  ]
  Employees: any[] = []
  // "Employee1", "Employee2", "Employee3", "Employee4"
  Drivers: any[] = []
  allEmp: any[] = []
  allDriver: any[] = []
  serviceCenters: any[];
  originalData: VehicleOut[];
  AvailableVehicles: DocumentData[];
  // "Driver1", "Driver2", "Driver3", "Driver4"
  constructor(
    private fb: FormBuilder,
    private docService: DocAllocationService,
    public vehicleMasterService: VehicleRegisterService,
    public empMasterService: EmployeeMasterService,
    public dialogRef: MatDialogRef<MaintenanceVehicleTrackerFormComponent>,
    public dialog: MatDialog,
    public vendorMasterService: VendorMasterService,
    private backendService: BackendService,
    public locationMasterService: LocationMasterService,
    private validationService: ValidationService,
    public maintenanceVehicleTrackerService: MaintenanceVehicleTrackerService,
    public toasterService: ToasterService,

    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.vehicleOutForm = this.fb.group({
      selectedVehicle: [
        null,
        Validators.compose([Validators.required]),
      ],
      assignedTo: [
        null,
        Validators.compose([Validators.required]),
      ],
      assignedBy: [
        null,
        Validators.compose([Validators.required]),
      ],
      sentDate: [
        new Date(),
        Validators.compose([Validators.required]),
      ],
      expReturnDate: [
        null, Validators.compose([Validators.required])
      ],
      reason: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(50)]),
      ],
      remarks: [
        null
      ],
      contactPersons: [
        null
      ],
      inRefId: [null],
      sentTime: [moment().format('HH:mm'), Validators.compose([Validators.required])],
      // expReturnTime: [null],
      sentDriverId: [null],
      odometerReading: [null,],
      refId: [null,]
    })

    this.odometerReadingControl = this.vehicleOutForm.controls['odometerReading'] as FormControl;
    // this.vehicleMasterService.getAllVehicleMaster().subscribe(data => {
    //   this.vehicleList = data;
    // });

    // this.maintenanceVehicleTrackerService
    //   .getAllVehicleOut()
    //   .subscribe(data => {
    //     let allData = data.sort((a: any, b: any) => {
    //       const refIdA = a.refId || "";
    //       const refIdB = b.refId || "";
    //       return refIdB.localeCompare(refIdA);
    //     })
    //     console.log("allData reports", allData);
    //     this.originalData = allData as VehicleOut[];
    //     // this.dataSource.data = allData as VehicleTracker[];
    //     // console.log("this.dataSource.data", this.dataSource.data);

    //     // this.applyFilters();


    //   })



    // // this.vehicleMasterService.getAllVehicleMaster().subscribe(vehicleData => {
    // //   const selectedVehicleIds = this.originalData.map(item => item.selectedVehicle);
    // //   console.log("Selected Vehicle IDs", selectedVehicleIds);

    // //   this.vehicleList = vehicleData;
    // //   this.AvailableVehicles = vehicleData.filter(vehicle => !selectedVehicleIds.includes(vehicle['id']));
    // //   console.log("Available Vehicles", this.AvailableVehicles);
    // // });

    this.backendService.getAllVehicleMasterOfLoggedInUser('Active').subscribe(vehicleData => {
      console.log("vehicleData", vehicleData);

      // Filter originalData to get only the vehicleIds with type "vehicleOut"
      const selectedVehicleIds = this.originalData?.filter(item => item.inRefId === null)
        .map(item => item.selectedVehicle); // Extract vehicleId

      console.log("Selected Vehicle IDs", selectedVehicleIds);

      // Set vehicleList and filter available vehicles
      this.vehicleList = vehicleData;
      this.AvailableVehicles = vehicleData.filter(vehicle =>
        !selectedVehicleIds?.includes(vehicle['id']) && vehicle['vehicleStatus']?.toLowerCase()?.trim() == "idle"
      );

      console.log("Available Vehicles", this.AvailableVehicles);
    });


    // this.empMasterService.getAllEmployeeMaster('Active', 'employee').subscribe(data => {
    //   this.Employees = data;
    //   this.allEmp = data
    //   console.log("employees", data);
    // });

    // this.empMasterService.getAllEmployeeMaster('Active', 'driver').subscribe(data => {
    //   this.Drivers = data;
    //   this.allDriver = data
    //   console.log("drivers", data);
    // });

    // // this.empMasterService.getAllEmployeeMaster('Active').subscribe(data => {
    // //   this.allEmpMaster = data;
    // //   console.log("drivers", data);
    // // });



    // this.vendorMasterService.getAllVendorMaster('Active', 'serviceCenter').subscribe(vendors => {
    //   this.vendorData = vendors;
    //   // this.allVendorData = vendors
    //   console.log("vendors", this.vendorData);
    // });

    // this.locationMasterService.getAllLocationMaster('Garage').subscribe(locations => {
    //   this.locationData = locations
    //   console.log("locations", this.locationData);
    //   // this.serviceCenters=this.vendorData.concat(this.locationData)
    //   this.serviceCenters = [...this.vendorData, ...this.locationData]
    //   this.allVendorData = this.serviceCenters
    //   console.log("serviceCenters", this.serviceCenters);
    // })



    // forkJoin({
    //   vendors: this.vendorMasterService.getAllVendorMaster('serviceCenter'),
    //   locations: this.locationMasterService.getAllLocationMaster('Garage')
    // }).subscribe(res => {
    //   this.vendorData = [...res.vendors, ...res.locations]
    // })
    // console.log("odometerReadingControl", this.odometerReadingControl);


  }

  // onDateTimeChange(event: any): void {
  //   console.log("event", event);

  //   const selectedDateTime = event.value; // Full datetime object
  //   const date = selectedDateTime?.toISOString().split('T')[0]; // Extract date (YYYY-MM-DD)
  //   const time = selectedDateTime?.toTimeString().split(' ')[0]; // Extract time (HH:mm:ss)

  //   console.log('Selected Date:', date); // Store separately if needed
  //   console.log('Selected Time:', time);

  //   // If you need to store timestamps
  //   const timestamp = date?.getTime(); // Full datetime timestamp
  //   this.vehicleOutForm.controls['dropOffDate'].setValue(timestamp)
  //   this.vehicleOutForm.controls['dropOffTime'].setValue(time)
  //   console.log('Timestamp:', this.vehicleOutForm.value);
  // }

  onDateTimeChange(event: any): void {

    const selectedDateTime = event.value; // Full datetime object
    console.log("event", selectedDateTime);

    if (selectedDateTime) {
      const date = selectedDateTime.toISOString().split('T')[0]; // Extract date (YYYY-MM-DD)
      const time = selectedDateTime.toTimeString().split(' ')[0]; // Extract time (HH:mm:ss)

      console.log('Selected Date:', date);
      console.log('Selected Time:', time);

      const newDate = new Date(date);
      newDate.setHours(0, 0, 0, 0)

      // Full timestamp in milliseconds
      const timestamp = newDate.getTime();

      const readableDate = new Date(timestamp)

      // Update your form controls
      // this.vehicleOutForm.controls['dropOffDate'].setValue(readableDate); // Set timestamp
      // this.vehicleOutForm.controls['dropOffTime'].setValue(time);     // Set time as string

      console.log('Form Value:', this.vehicleOutForm.value);
    } else {
      console.error('Invalid date selected');
    }
  }


  getBgColor(option: any) {
    if (option.locationType) {
      return "text-soft-primary"
    }
    return "text-soft-info"
  }

  async onInputFocus(flag: string) {
    if (flag === 'filterValue1') {
      this.tempVehicleList = this.vehicleList;
    }
  }

  deSelectVehicle(element: any) {
    this.selectedVehicleData = undefined;
  }

  close(status?: string) {
    if (this.action != 'view') {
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
          // this.vehicleServiceEntryService.changeServiceData([]);
          this.dialogRef.close(status);
        }
      });
    } else {
      // this.vehicleServiceEntryService.changeServiceData([]);
      this.dialogRef.close(status);
    }
  }

  onInputBlur(flag: string) {
    if (this.filterValue1?.nativeElement) {

      if (flag === 'filterValue1') {
        this.filterValue1.nativeElement.value = '';
      }
    }
  }

  ngOnInit(): void {
    this.initializeData()
    // forkJoin({
    //   vendors: this.vendorMasterService.getAllVendorMaster('serviceCenter'),
    //   locations: this.locationMasterService.getAllLocationMaster('Garage')
    // }).subscribe(result => {
    //   this.vendorData = [...result.vendors, ...result.locations];
    //   console.log("vendors", this.vendorData); // Combined data
    // });
    // console.log("this.data", this.data);

    console.log("this.data in edit", this.data);
    console.log("this.action in edit", this.action);

    const assignedByController = this.vehicleOutForm.get('assignedBy');
    const driverControl = this.vehicleOutForm.get('sentDriverId');
    const assignedToController = this.vehicleOutForm.get('assignedTo');
    const reasonControl = this.vehicleOutForm.get('reason');

    if (assignedByController) {
      assignedByController.valueChanges.subscribe((value) => {
        this.Employees = this.filterOptions(this.allEmp, value, 'name')
      })
    }
    if (driverControl) {
      driverControl.valueChanges.subscribe((value) => {
        this.Drivers = this.filterOptions(this.allDriver, value, 'name')
      })
    }
    if (assignedToController) {
      assignedToController.valueChanges.subscribe((value) => {
        // const field = "locationName" || "vendorName";
        this.serviceCenters = this.filterOptions(this.allVendorData, value, 'vendorName', 'locationName')
      })
    }
    if (reasonControl) {
      reasonControl.valueChanges.subscribe((value) => {
        this.Reasons = this.filterOptions(this.allReasons, value, 'value')
      })
    }
  }


  initializeData() {
    forkJoin({
      vehicleData: firstValueFrom(this.backendService.getAllVehicleMasterOfLoggedInUser('Active')),
      Employees: firstValueFrom(this.empMasterService.getAllEmployeeMaster('Active', 'employee')),
      Drivers: firstValueFrom(this.empMasterService.getAllEmployeeMaster('Active', 'driver')),
      vendorData: firstValueFrom(this.vendorMasterService.getAllVendorMaster('Active', 'serviceCenter')),
      locationData: firstValueFrom(this.locationMasterService.getAllLocationMaster('Garage')),
      vehicleOut: firstValueFrom(this.maintenanceVehicleTrackerService.getAllVehicleOut()),
      // suppliers: this.vendorMasterService.getServiceCenterVendorMaster('tyres', 'Active'),
      // tyreRetreadOut: firstValueFrom(this.tyreRetreadingService.getAllTyreRetreadingOut("unreturned"))
    }).subscribe(
      (res) => {
        console.log("res123", res);

        this.originalData = res.vehicleOut as VehicleOut[]
        const selectedVehicleIds = res.vehicleOut?.filter(item => item['inRefId'] === null)
          .map(item => item['selectedVehicle']);

        // this.vehicleList = res.vehicleData;
        console.log("selectedVehicleIds", selectedVehicleIds);
        // if (selectedVehicleIds.length <= 0) {
        //   this.AvailableVehicles = res.vehicleData
        // } else {
        //   this.AvailableVehicles = res.vehicleData.filter(vehicle =>
        //     !selectedVehicleIds?.includes(vehicle['id']) && vehicle['vehicleStatus'] !== "onTrip"
        //   );
        // }

        // this.AvailableVehicles = res.vehicleData

        // console.log("Available Vehicles", this.AvailableVehicles);

        this.Employees = res.Employees;
        this.allEmp = res.Employees
        this.Drivers = res.Drivers;
        this.allDriver = res.Drivers
        this.locationData = res.locationData

        this.serviceCenters = [...res.vendorData, ...res.locationData]
        this.allVendorData = [...res.vendorData, ...res.locationData]

        console.log("serviceCenters", this.serviceCenters);

        if (this.data.action === 'edit') {
          setTimeout(() => {
            this.currentactivityObjData = this.vehicleOutForm.value
          }, 500);
          this.action = 'edit';
          console.log("this.data", this.data);
          // this.maintenanceVehicleTrackerService.getVehicleOut(this.data.id)
          //   .then((item: DocumentData | null) => {
          //     if (!item) {
          //       this.toasterService.error("Vehicle tracker not found");
          //       return
          //     }
          //     console.log('item852', item);

          //     const formData = this.formatDates(item)
          //     console.log("formData", formData);
          //     this.vehicleOutForm.patchValue(formData as any)

          //     this.vehicleMasterService
          //       .getAllVehicleMaster()
          //       .subscribe(async data => {
          //         if (data) {
          //           const list = (await data) as any[];
          //           this.selectedVehicleData = list.find(
          //             (x: any) => x.id === item['selectedVehicle']
          //           );
          //         }
          //       });

          //     let assignedBy = this.vehicleOutForm.controls['assignedBy'].value
          //     let assignedTo = this.vehicleOutForm.controls['assignedTo'].value
          //     let driverId = this.vehicleOutForm.controls['sentDriverId']?.value
          //     let sentDate = this.vehicleOutForm.controls['sentDate']?.value

          //     if (assignedBy) {
          //       let emp = this.Employees.filter(emp => emp.id == assignedBy)
          //       this.vehicleOutForm.controls['assignedBy'].setValue(emp[0].name)
          //     }
          //     if (assignedTo) {
          //       let emp = this.serviceCenters.filter(emp => emp.id == assignedTo)
          //       this.vehicleOutForm.controls['assignedTo'].setValue(emp[0].vendorName || emp[0].locationName)
          //     }
          //     if (driverId) {
          //       let emp = this.Drivers.filter(emp => emp.id == driverId)
          //       this.vehicleOutForm.controls['sentDriverId'].setValue(emp[0].name)
          //     }


          //   })

          this.handlePatchData()
        } else if (this.data.action === 'view') {
          this.action = 'view';
          this.enableCreateButton = false;
          this.vehicleOutForm.disable();
          this.handlePatchData()

        }

      })
  }

  handlePatchData() {
    this.maintenanceVehicleTrackerService
      .getVehicleOut(this.data.id)
      .then((cm: DocumentData | null) => {
        if (!cm) {
          this.toasterService.error('Driver data not found');
          return;
        }
        const convertData = this.formatDates(cm);
        this.vehicleOutForm.patchValue(convertData as any);
        this.vehicleMasterService
          .getAllVehicleMaster()
          .subscribe(async data => {
            if (data) {
              const list = data as any[];
              this.selectedVehicleData = list.find(
                (x: any) => x.id === cm['selectedVehicle']
              );
              this.vehicleList.push(this.selectedVehicleData);
              this.AvailableVehicles.push(this.selectedVehicleData);
            }
          });
        this.hasChange = false;

        let assignedBy = this.vehicleOutForm.controls['assignedBy'].value
        let assignedTo = this.vehicleOutForm.controls['assignedTo'].value
        let driverId = this.vehicleOutForm.controls['sentDriverId'].value

        if (assignedBy) {
          let emp = this.allEmp.filter(emp => emp.id == assignedBy)
          this.vehicleOutForm.controls['assignedBy'].setValue(emp[0]?.name)
        }
        if (assignedTo) {
          // let provider = this.allVendorData.filter(emp => emp.id == assignedTo)
          let provider = this.allVendorData.find((x) => x.id === assignedTo)
          this.vehicleOutForm.controls['assignedTo'].setValue(provider?.vendorName || provider?.locationName)
          console.log("provider", provider);
        }
        if (driverId) {
          let driver = this.allDriver.filter(emp => emp.id == driverId)
          this.vehicleOutForm.controls['sentDriverId'].setValue(driver[0]?.name)
        }

        console.log("assignedBy", assignedBy, "assignedTo", assignedTo, "driverId", driverId);

      });
  }
  filterOptions(options: any[], value: string, field: string, field2?: string): any[] {
    if (value === null) return options;
    const filterValue = value?.toLowerCase();
    if (field2) {
      return options.filter(option =>
        option[field]?.toLowerCase()?.includes(filterValue) || option[field2]?.toLowerCase()?.includes(filterValue)
      );
    }
    return options.filter(option =>
      option[field]?.toLowerCase()?.includes(filterValue)
    );
  }
  formatDates(cm: any) {
    const convertedData: any = { ...cm };
    console.log("cm", cm);

    // Convert Firestore Timestamps to Date objects
    if (convertedData.sentDate instanceof Timestamp) {
      convertedData.sentDate = convertedData.sentDate.toDate();
    }
    if (convertedData.expReturnDate instanceof Timestamp) {
      convertedData.expReturnDate = convertedData.expReturnDate.toDate();
    }
    // if (convertedData.validTill instanceof Timestamp) {
    //   convertedData.validTill = convertedData.validTill.toDate();
    // }
    // if (convertedData.issueDate instanceof Timestamp) {
    //   convertedData.issueDate = convertedData.issueDate.toDate();
    // }

    // // Format Date objects to 'dd/mm/yyyy' format
    // if (convertedData.birthDate instanceof Date) {
    //   convertedData.birthDate = this.formatDate(convertedData.birthDate);
    // }
    // if (convertedData.joinDate instanceof Date) {
    //   convertedData.joinDate = this.formatDate(convertedData.joinDate);
    // }
    // if (convertedData.validTill instanceof Date) {
    //   convertedData.validTill = this.formatDate(convertedData.validTill);
    // }
    // if (convertedData.issueDate instanceof Date) {
    //   convertedData.issueDate = this.formatDate(convertedData.issueDate);
    // }

    return convertedData;

  }

  private formatDate(date: Date): string {
    // Format date as 'yyyy-MM-dd' for input type date
    const year = date.getFullYear();
    const month = ('0' + (date.getMonth() + 1)).slice(-2); // Adding 1 because getMonth() returns 0-based index
    const day = ('0' + date.getDate()).slice(-2);
    return `${year}-${month}-${day}`;
  }

  onOptionSelected(event: MatAutocompleteSelectedEvent): void {
    const tempValue = event.option.value;
    this.vehicleOutForm.patchValue({ chargingStationValue: tempValue });
  }
  selectVehicle(vehicle: any) {
    this.selectedVehicleData = vehicle;
    this.vehicleOutForm.patchValue({ selectedVehicle: this.selectedVehicleData.id });
    console.log("this.selectedVehicleData", this.selectedVehicleData)
  }

  onDateChange(event: MatDatepickerInputEvent<Date>) {
    console.log('vehicleOutForm.get', this.vehicleOutForm.get('expReturnDate')?.value);
    if (this.vehicleOutForm.get!('expReturnDate')?.value) {
      this.vehicleOutForm.get!('expReturnDate')?.setValue(event.value)
    }
    // console.log('Date changed:', event.value);
    // if(moment.isMoment(event?.value)){
    //   event.value = event.value.toDate();
    // }
    // let returnDate = event.value;
    // if(returnDate){


    // }

  }


  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
    if (control === 'assignedby') this.assignedBy.nativeElement.select();
    if (control === 'assignedto') this.assignedTo.nativeElement.select();
    if (control === 'driverId') this.driverid.nativeElement.select();

  }
  async submitForm() {
    // const data = await this.docService.docAllocation(
    //   'MaintenanceEntry',
    //   this.vehicleOutForm.controls['dropOffDate'].value
    // );

    let newactivityObjData = this.vehicleOutForm.value


    let assignedBy = this.allEmp.filter(emp => emp.name === this.vehicleOutForm.value.assignedBy)
    let assignedTo = this.allVendorData.filter(
      (item) =>
        item.vendorName === this.vehicleOutForm.value.assignedTo ||
        item.locationName === this.vehicleOutForm.value.assignedTo
    );
    let driverId = this.vehicleOutForm.value.sentDriverId ?
      this.allDriver.filter(driver => driver.name === this.vehicleOutForm.value.sentDriverId) : null

    this.Employees.filter(emp => emp.name === assignedBy)

    this.vehicleOutForm.controls['assignedBy'].setValue(assignedBy[0]?.id)
    this.vehicleOutForm.controls['assignedTo'].setValue(assignedTo[0]?.id)
    if (driverId) {
      this.vehicleOutForm.controls['sentDriverId'].setValue(driverId[0]?.id)
    }
    if (this.action === 'create') {
      this.create()
    } else if (this.action === 'edit') {
      console.log("formData", this.vehicleOutForm.value)
      this.update(newactivityObjData)
    }
    // if (
    //   this.vehicleOutForm.value.dropOffDate && this.vehicleOutForm.value.dropOffDate instanceof Timestamp) {
    //   this.vehicleOutForm.value.dropOffDate = this.vehicleOutForm?.value.dropOffDate?.toDate()
    // }
    // if (moment.isMoment(this.vehicleOutForm.value.expReturnDate)) {
    //   console.log("this.vehicleOutForm.value.expReturnDate", this.vehicleOutForm.value.expReturnDate);

    //   this.vehicleOutForm.value.expReturnDate = this.vehicleOutForm?.value.expReturnDate?.toDate()
    // }



  }
  async update(newactivityObjData: any) {
    console.log("this.currentactivityObjData", this.currentactivityObjData, "newactivityObjData", newactivityObjData)
    // if (this.currentactivityObjData?.selectedVehicle && (this.currentactivityObjData?.selectedVehicle !== newactivityObjData)) {
    //   let updateData = { 'vehicleStatus': 'Idle' };

    //   // return this.vehicleMasterService.updateVehicleMaster(formData.selectedVehicle, vehicleMaster_updated, vehicleMaster_old, vehicleMaster_updated)
    //   await this.backendService.updateSpecificKeyDocument('vehicleMaster', this.currentactivityObjData?.selectedVehicle, updateData)
    // }

    this.convertMomentToDate(this.vehicleOutForm.value)
    this.convertMomentToDate(newactivityObjData)
    this.maintenanceVehicleTrackerService
      .updateVehicleOut(
        this.data.id,
        <VehicleOut>this.vehicleOutForm.value,
        newactivityObjData,
        this.currentactivityObjData
      )
      .then(async success => {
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

  create() {
    this.convertMomentToDate(this.vehicleOutForm.value)
    console.log("this.vehicleOutForm", this.vehicleOutForm.value);
    this.maintenanceVehicleTrackerService
      .createVehicleOut(this.vehicleOutForm.value)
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

  resetForm() {
    this.vehicleOutForm.reset();
  }

  isMoment(value: any): value is moment.Moment {
    return value instanceof moment;
  }

  convertMomentToDate(obj: any) {
    if (obj === null || obj === undefined) {
      return;
    }

    for (const prop in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, prop)) {
        const value = obj[prop];
        if (this.isMoment(value)) {
          obj[prop] = value.toDate();
        } else if (typeof value === 'object') {
          this.convertMomentToDate(value);
        }
      }
    }
  }

  onFilterApplied(flag: string) {
    if (flag === 'filterValue1') {
      const filterText = (
        this.filterValue1.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();
      this.tempVehicleList = this.vehicleList.filter(
        (x: any) =>
          (x.yearOfManufacture &&
            x.yearOfManufacture
              .toString()
              .trim()
              .toLowerCase()
              .includes(filterText)) ||
          x.make.trim().toLowerCase().includes(filterText) ||
          x.model.trim().toLowerCase().includes(filterText) ||
          x.numberPlate.trim().toLowerCase().includes(filterText) ||
          x.vehicleTypeMaster.trim().toLowerCase().includes(filterText)
      );
    }
  }

  async ngAfterViewInit() {
    // if (this.action !== 'view' && this.action !== 'edit')
    //   setTimeout(() => {
    //     this.firstInput.focus({ preventScroll: true });
    //   }, 200);
    this.vehicleOutForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
    const data1 = await this.locationMasterService.getGarageLocationMaster(
      'Garage'
    );
    const data2 = await this.vendorMasterService.getServiceCenterVendorMaster(
      'serviceCenter'
    );
    const tempArray = [...data1, ...data2];
    // this.serviceData = tempArray.sort((a: any, b: any) =>
    //   (a.locationName || a.vendorName)
    //     .toUpperCase()
    //     .localeCompare((b.locationName || b.vendorName).toUpperCase())
    // );
    if (this.data && this.data.flag && this.data.flag === 'createME') {
      // console.log('calling ?', this.data, this.serviceData);

      this.vehicleMasterService.getAllVehicleMaster().subscribe(async data => {
        if (data) {
          const list = (await data) as any[];
          this.selectedVehicleData = list.find(
            (x: any) => x.id === this.data?.vehicleId
          );
          this.vehicleOutForm.patchValue({
            selectedVehicle: this.selectedVehicleData?.id,
          });

          this.vehicleOutForm.patchValue({
            serviceList: this.data?.serviceItem,
          });
          // this.maintenanceVehicleTrackerService.changeServiceData(
          //   this.vehicleOutForm.value.serviceList
          // );

          this.tempVehicleList = [];
          this.filterValue1.nativeElement.value = '';
          // this.cdRef.markForCheck();
        }
      });
    }
  }
  checkInvalidDepartment(value: any, data: any) {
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
}
