import { Component, ElementRef, EventEmitter, Inject, Input, Output, ViewChild } from '@angular/core';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { MomentDateAdapter, MAT_MOMENT_DATE_ADAPTER_OPTIONS } from '@angular/material-moment-adapter';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { DateAdapter, MAT_DATE_LOCALE, MAT_DATE_FORMATS } from '@angular/material/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { MY_FORMATS } from 'src/app/modules/employee-master/employee-master.component';
import { EmployeeMasterService } from 'src/app/modules/employee-master/employee-master.service';
import { VehicleRegisterService } from 'src/app/modules/vehicle-register/vehicle-register.service';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { DocAllocationService } from 'src/app/shared/services/doc-allocation.service';
import { MaintenanceVehicleTrackerFormComponent } from '../../maintenance-vehicle-tracker-form/maintenance-vehicle-tracker-form.component';
import { VendorMasterService } from 'src/app/modules/vendor-master/vendor-master.service';
import { LocationMasterService } from 'src/app/modules/location-master/location-master.service';
import { forkJoin } from 'rxjs';
import { firstValueFrom } from 'rxjs';

import { MaintenanceVehicleTrackerService } from '../../maintenance-vehicle-tracker.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { VehicleIn, VehicleOut, VehicleTracker } from 'src/app/shared/interfaces/vehicleTracker';
import * as moment from 'moment';
import { VehicleServiceEntryFormComponent } from 'src/app/modules/vehicle-service-entry/vehicle-service-entry-form/vehicle-service-entry-form.component';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ValidationService } from 'src/app/shared/services/validation.service';

@Component({
  selector: 'app-vehicle-in-form',
  templateUrl: './vehicle-in-formm.component.html',
  styleUrls: ['./vehicle-in-formm.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class VehicleInFormComponent {
  @Input() inputData = '';
  @Input() modelData: DocumentData;
  @Output() formData = new EventEmitter<any>();
  @ViewChild('filterValue1') filterValue1: any;
  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('receivedBy') receivedBy: ElementRef;
  @ViewChild('assignedTo') assignedTo: ElementRef;
  @ViewChild('driverid') driverid: ElementRef;
  @ViewChild('returnDriverId') returnDriverId: ElementRef;
  showLoader: any;
  vehicleInForm: FormGroup;
  odometerReadingControl: FormControl = new FormControl();
  selectedVehicleData: any;
  action = 'create';
  paymentModeList: any[];
  tempVehicleList: any[] = [];
  vehicleList: any[] = [];
  selectedEntry: any;
  enableCreateButton = true;
  vendorData: any[] = []
  locationData: any[] = []
  hasChange: boolean;
  currentactivityObjData: any
  differenceOfReturnDate: any
  differenceOfOdometer: any
  odometerValue: any
  // "service4", "service3", "service2", "service1"
  workStatus = [{ value: "Completed" }, { value: "Partially completed" }, { value: "In-complete" }]
  allWorkStatus = [{ value: "Completed" }, { value: "Partially completed" }, { value: "In-complete" }]
  Employees: any[] = []
  allEmp: any[] = []
  // "Employee1", "Employee2", "Employee3", "Employee4"
  Drivers: any[] = []
  allDriver: any[] = []
  serviceCenters: any[];
  allServiceCenters: any[];
  originalData: VehicleOut[];
  AvailableVehicles: DocumentData[];
  currentRecord: any
  // "Driver1", "Driver2", "Driver3", "Driver4"
  constructor(
    private fb: FormBuilder,
    private docService: DocAllocationService,
    public vehicleMasterService: VehicleRegisterService,
    public empMasterService: EmployeeMasterService,
    public dialogRef: MatDialogRef<MaintenanceVehicleTrackerFormComponent>,
    public dialog: MatDialog,
    private backendService: BackendService,
    public vendorMasterService: VendorMasterService,
    private validationService: ValidationService,
    public locationMasterService: LocationMasterService,
    public maintenanceVehicleTrackerService: MaintenanceVehicleTrackerService,
    public toasterService: ToasterService,

    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.vehicleInForm = this.fb.group({
      selectedVehicle: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(50)]),
      ],
      // assignedTo: [
      //   null,
      //   Validators.compose([Validators.required, Validators.maxLength(50)]),
      // ],
      receivedBy: [
        null,
        Validators.compose([Validators.required]),
      ],

      // returnDateTime: [
      //   new Date(),
      //   Validators.compose([Validators.required, Validators.maxLength(50)]),
      // ],
      returnDate: [
        new Date(),
        Validators.compose([Validators.required]),
      ],
      // reason: [
      //   null,
      //   Validators.compose([Validators.required, Validators.maxLength(50)]),
      // ],
      // remarks: [
      //   null
      // ],
      // contactPersons: [
      //   null
      // ],
      // status: [
      //   "Available"
      // ],
      // type: [
      //   "vehicleIn"
      // ],
      // dropOffTime: [moment().format('HH:mm'), Validators.compose([Validators.required])],
      returnTime: [moment().format('HH:mm'), Validators.compose([Validators.required])],
      returnDriverId: [null],
      odometerReading: [null,],
      vehicleOutId: [null],
      refId: [null,],
      workStatus: ["Completed", Validators.compose([Validators.required])]
    })

    this.odometerReadingControl = this.vehicleInForm.controls['odometerReading'] as FormControl;
    // this.vehicleMasterService.getAllVehicleMaster().subscribe(data => {
    //   this.vehicleList = data;
    // });

    this.maintenanceVehicleTrackerService
      .getAllVehicleOut()
      .subscribe(data => {
        let allData = data.sort((a: any, b: any) => {
          const refIdA = a.refId || "";
          const refIdB = b.refId || "";
          return refIdB.localeCompare(refIdA);
        })
        console.log("allData reports", allData);
        this.originalData = allData as VehicleOut[];
        // this.dataSource.data = allData as VehicleTracker[];
        // console.log("this.dataSource.data", this.dataSource.data);

        // this.applyFilters();


      })


    // this.vehicleMasterService.getAllVehicleMaster().subscribe(vehicleData => {
    //   // const selectedVehicleIds = this.originalData.map(item => item.selectedVehicle);
    //   const selectedVehicleIds = this.originalData.filter(item => item.type==="vehicleOut");
    //   console.log("Selected Vehicle IDs", selectedVehicleIds);

    //   this.vehicleList = vehicleData;
    //   this.AvailableVehicles = vehicleData.filter(vehicle => selectedVehicleIds.includes(vehicle['id']));
    //   console.log("Available Vehicles", this.AvailableVehicles);
    // });

    this.vehicleMasterService.getAllVehicleMaster().subscribe(vehicleData => {
      // Filter originalData to get only the vehicleIds with type "vehicleOut"
      const selectedVehicleIds = this.originalData?.filter((item) => item.inRefId === null)
        .map(item => item.selectedVehicle); // Extract vehicleId

      console.log("Selected Vehicle IDs", selectedVehicleIds);

      // Set vehicleList and filter available vehicles
      this.vehicleList = vehicleData;
      this.AvailableVehicles = vehicleData?.filter(vehicle =>
        selectedVehicleIds?.includes(vehicle?.['id'])
      );

      console.log("Available Vehicles", this.AvailableVehicles);
    });

    this.empMasterService.getAllEmployeeMaster('Active', 'driver').subscribe(data => {
      this.Drivers = data;
      this.allDriver = data
      console.log("drivers", data);
    });

    this.vendorMasterService.getAllVendorMaster('Active', 'serviceCenter').subscribe(vendors => {
      this.vendorData = vendors;

      console.log("vendors", this.vendorData);
    });

    this.locationMasterService.getAllLocationMaster('Garage').subscribe(locations => {
      this.locationData = locations
      console.log("locations", this.locationData);
      // this.serviceCenters=this.vendorData.concat(this.locationData)
      this.serviceCenters = [...this.vendorData, ...this.locationData]
      this.allServiceCenters = this.serviceCenters
      console.log("serviceCenters", this.serviceCenters);
    })



    // forkJoin({
    //   vendors: this.vendorMasterService.getAllVendorMaster('serviceCenter'),
    //   locations: this.locationMasterService.getAllLocationMaster('Garage')
    // }).subscribe(res => {
    //   this.vendorData = [...res.vendors, ...res.locations]
    // })
    // console.log("odometerReadingControl", this.odometerReadingControl);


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
    this.currentRecord = undefined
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



  getValueById(element: any, type: string) {
    if (type === "emp") {
      const employee = this.Employees.find((emp) => emp.id == element?.assignedBy)
      return employee?.name || ""
    }
    if (type === "vendor") {
      const vendor = this.serviceCenters.find((item) => item.id == element?.assignedTo)
      return vendor?.locationName || vendor?.vendorName
    }
    if (type === "driver") {
      const driver = this.Drivers.find((item) => item.id == element.sentDriverId)
      return driver?.name || ""
    }
    if (type === "date") {
      if (element.sentDate && element.sentDate instanceof Timestamp) {

        // return `${this.formatDate(element.sentDate.toDate())} ${this.formatTime(element.sentTime)}`;
        return `${this.formatDate(element.sentDate.toDate())} ${element.sentTime}`;
      } else return '-'
      // return `${this.formatDate(element.sentDate)} ${element.sentTime}`
      // const options: Intl.DateTimeFormatOptions = {
      //   // weekday: 'long',
      //   year: 'numeric',
      //   month: 'numeric',
      //   day: 'numeric',
      //   hour: 'numeric',
      //   minute: 'numeric',
      //   hour12: true
      //   // timeZoneName: 'short' // Optional, remove if not needed
      // };
      // if (id instanceof Timestamp) {
      //   // return id
      //   // const timestamp = { seconds: 1735301543, nanoseconds: 190000000 };

      //   // Convert seconds to milliseconds and add nanoseconds converted to milliseconds
      //   // const milliseconds = id.seconds * 1000 + id.nanoseconds / 1e6;

      //   const date = id.toDate()
      //   // Create a Date object
      //   // return new Date(id).toLocaleString("es-UK", options);
      //   return date.toLocaleString("es-UK", options)
      // return id


      // }
      // return new Date(id).toLocaleString("es-UK", options)
      // return new Date(id).toLocaleString("es-UK", options)


    }
  }



  onDateTimeChange(event: any): void {
    console.log("event", event);

    const selectedDateTime = event.value; // Full datetime object

    if (selectedDateTime) {
      // const date = selectedDateTime.toISOString().split('T')[0]; // Extract date (YYYY-MM-DD)
      // const time = selectedDateTime.toTimeString().split(' ')[0]; // Extract time (HH:mm:ss)

      // console.log('Selected Date:', date);
      // console.log('Selected Time:', time);

      // const newDate = new Date(date);
      const newDate = new Date(selectedDateTime);
      newDate.setHours(0, 0, 0, 0)

      // Full timestamp in milliseconds
      const timestamp = newDate.getTime();

      const readableDate = new Date(timestamp)

      const date1 = this.currentRecord.expReturnDate.toDate().toString()

      this.differenceOfReturnDate = this.compareDatesJS(date1, readableDate.toString())
      console.log("differenceOfReturnDate", this.differenceOfReturnDate);

      // Update your form controls
      this.vehicleInForm.controls['returnDate'].setValue(readableDate); // Set timestamp
      // this.vehicleInForm.controls['returnTime'].setValue(time);     // Set time as string

      console.log('Form Value:', this.vehicleInForm.value);
    } else {
      console.error('Invalid date selected');
    }
  }

  async ngOnInit() {
    this.Employees = await firstValueFrom(this.empMasterService.getAllEmployeeMaster('Active', 'employee'))
      this.allEmp = JSON.parse(JSON.stringify(this.Employees));
      console.log("employees", this.Employees);

    const receivedByController = this.vehicleInForm.get('receivedBy');
    console.log("receivedBy", receivedByController)
    const driverControl = this.vehicleInForm.get('returnDriverId');
    // const assignedToController = this.vehicleInForm.get('assignedTo');
    const statusControl = this.vehicleInForm.get('workStatus');

    if (receivedByController) {
      receivedByController.valueChanges.subscribe((value) => {
        this.Employees = this.filterOptions(this.allEmp, value, 'name')
      })
    }
    if (driverControl) {
      driverControl.valueChanges.subscribe((value) => {
        this.Drivers = this.filterOptions(this.allDriver, value, 'name')
      })
    }
    // if (assignedToController) {
    //   assignedToController.valueChanges.subscribe((value) => {
    //     // const field = "locationName" || "vendorName";
    //     this.serviceCenters = this.filterOptions(this.allVendorData, value, 'vendorName', 'locationName')
    //   })
    // }
    if (statusControl) {
      statusControl.valueChanges.subscribe((value) => {
        this.workStatus = this.filterOptions(this.allWorkStatus, value, 'value')
      })
    }
    if (this.data.action === "create") {
      // this.selectVehicle(this.data.elemenet.selectedVehicle)
      // this.vehicleInForm.controls['selectedVehicle'].setValue(this.data.elemenet.selectedVehicle)
      this.maintenanceVehicleTrackerService.getVehicleOut(this.data.element.id)
        .then((item: DocumentData | null) => {
          if (!item) {
            this.toasterService.error("Vehicle tracker not found");
            return
          }
          const formData = this.formatDates(item)
          console.log("formData", formData);
          this.vehicleInForm.patchValue(formData as any)
          this.vehicleInForm.controls['odometerReading'].setValue(null);
          this.currentRecord = formData
          console.log("currentRecord", formData);


          this.vehicleMasterService
            .getAllVehicleMaster()
            .subscribe(async data => {
              if (data) {
                const list = (await data) as any[];
                this.selectedVehicleData = list.find(
                  (x: any) => x.id === item['selectedVehicle']
                );
              }
            });

          // let receivedBy = this.vehicleInForm.controls['receivedBy'].value
          // let assignedTo = this.vehicleInForm.controls['assignedTo'].value
          // let returnDriverId = this.vehicleInForm.controls['returnDriverId'].value

          // if (receivedBy) {
          //   let emp = this.Employees.filter(emp => emp.id == receivedBy)
          //   this.vehicleInForm.controls['receivedBy'].setValue(emp[0].name)
          // }
          // if (assignedTo) {
          //   let emp = this.serviceCenters.filter(emp => emp.id == assignedTo)
          //   this.vehicleInForm.controls['assignedTo'].setValue(emp[0].vendorName || emp[0].locationName)
          // }
          // if (returnDriverId) {
          //   let emp = this.Drivers.filter(emp => emp.id == returnDriverId)
          //   this.vehicleInForm.controls['returnDriverId'].setValue(emp[0].name)
          // }

        })
    }
    // forkJoin({
    //   vendors: this.vendorMasterService.getAllVendorMaster('serviceCenter'),
    //   locations: this.locationMasterService.getAllLocationMaster('Garage')
    // }).subscribe(result => {
    //   this.vendorData = [...result.vendors, ...result.locations];
    //   console.log("vendors", this.vendorData); // Combined data
    // });
    // console.log("this.data", this.data);

    if (this.data.action === 'edit') {
      this.currentactivityObjData = this.vehicleInForm.value
      this.action = 'edit';
      console.log("this.data", this.data);
      this.maintenanceVehicleTrackerService.getVehicleIn(this.data.id)
        .then((item: DocumentData | null) => {
          if (!item) {
            this.toasterService.error("Vehicle tracker not found");
            return
          }
          const formData = this.formatDates(item)
          console.log("formData", formData);
          this.vehicleInForm.patchValue(formData as any)
          console.log("this.Employees", this.allEmp);
          let receivedBy = this.allEmp.find(emp => emp?.id == formData?.receivedBy)
          console.log("receivedBy", receivedBy);
          this.vehicleInForm.controls['receivedBy'].setValue(receivedBy?.name)

          // this.vehicleInForm.patchValue({receivedBy})

          this.vehicleMasterService
            .getAllVehicleMaster()
            .subscribe(async data => {
              if (data) {
                const list = (await data) as any[];
                this.selectedVehicleData = list.find(
                  (x: any) => x.id === item['selectedVehicle']
                );
              }
            });

          // let receivedBy = this.vehicleInForm.controls['receivedBy'].value
          // let assignedTo = this.vehicleInForm.controls['assignedTo'].value
          let returnDriverId = this.vehicleInForm.controls['returnDriverId'].value

          // if (assignedTo) {
          //   let emp = this.serviceCenters.filter(emp => emp.id == assignedTo)
          //   this.vehicleInForm.controls['assignedTo'].setValue(emp[0].vendorName || emp[0].locationName)
          // }
          if (returnDriverId) {
            let emp = this.Drivers.filter(emp => emp.id == returnDriverId)
            this.vehicleInForm.controls['returnDriverId'].setValue(emp[0].name)
          }

        })
    } else if (this.data.action === 'view') {
      this.action = 'view';
      this.enableCreateButton = false;
      this.maintenanceVehicleTrackerService
        .getVehicleIn(this.data.id)
        .then((cm: DocumentData | null) => {
          if (!cm) {
            this.toasterService.error('Entry data not found');
            return;
          }
          const convertData = this.formatDates(cm);
          this.vehicleInForm.patchValue(convertData as any);
          this.backendService.getAllVehicleMasterOfLoggedInUser('Active')
            .subscribe(async data => {
              if (data) {
                const list = (await data) as any[];
                this.selectedVehicleData = list.find(
                  (x: any) => x.id === cm['selectedVehicle']
                );
              }
            });
          this.vehicleInForm.disable();
          this.hasChange = false;

          let receivedBy = this.vehicleInForm.controls['receivedBy'].value
          // let assignedTo = this.vehicleInForm.controls['assignedTo'].value
          let returnDriverId = this.vehicleInForm.controls['returnDriverId'].value

          if (receivedBy) {
            let emp = this.Employees.filter(emp => emp.id == receivedBy)
            this.vehicleInForm.controls['receivedBy'].setValue(emp[0].name)
          }
          // if (assignedTo) {
          //   let emp = this.serviceCenters.filter(emp => emp.id == assignedTo)
          //   this.vehicleInForm.controls['assignedTo'].setValue(emp[0].vendorName || emp[0].locationName)
          // }
          if (returnDriverId) {
            let emp = this.Drivers.filter(emp => emp.id == returnDriverId)
            this.vehicleInForm.controls['returnDriverId'].setValue(emp[0].name)
          }
        });
    }
  }

  filterOptions(options: any[], value: string, field: string): any[] {
    console.log("options", options, value, field)
    if (value === null) return options;
    const filterValue = value?.toLowerCase();
    // if (field2) {
    //   return options.filter(option =>
    //     option[field]?.toLowerCase()?.includes(filterValue) || option[field2]?.toLowerCase()?.includes(filterValue)
    //   );
    // }
    return options.filter(option =>
      option[field]?.toLowerCase()?.includes(filterValue)
    );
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

  isMoment(value: any): value is moment.Moment {
    return value instanceof moment;
  }

  compareDatesJS(date1: string, date2: string): string {
    const dateObj1 = new Date(date1);
    const dateObj2 = new Date(date2);

    if (!isNaN(dateObj1.getTime()) && !isNaN(dateObj2.getTime())) {
      const differenceInMilliseconds = dateObj2.getTime() - dateObj1.getTime();

      const differenceInDays = Math.floor(differenceInMilliseconds / (1000 * 60 * 60 * 24));

      if (differenceInDays > 0) {
        console.log(`Received ${differenceInDays} days later than the expected date.`);
        return `Received ${differenceInDays} days later than the expected date. `
      } else if (differenceInDays < 0) {
        console.log(`The second date is ${Math.abs(differenceInDays)} days earlier than the first date.`);
        return `Received ${Math.abs(differenceInDays)} days earlier than the expected date.`
      } else {
        console.log('Both dates are the same.');
        return 'Received on expected date.'
      }
    } else {
      console.error('Invalid date(s) provided.');
      return ''
    }
  }

  getOdometer(event: any) {
    console.log("odometerEvent", event);

    const reading1 = parseInt(event.target.value)
    const reading2 = parseInt(this.currentRecord.odometerReading)

    console.log("readings", reading1, reading2);



    if (reading1 !== null && reading1 !== undefined && typeof reading1 === 'number' && !isNaN(reading1) && typeof reading2 === 'number' && !isNaN(reading2)) {
      // Calculate the difference in odometer readings
      const difference = reading2 - reading1;

      // Determine if the second reading is higher, lower, or the same
      if (difference > 0) {
        console.log(`The second odometer reading is ${difference} kilometers higher than the first.`);
        // this.odometerValue = `The second odometer reading is ${difference} kilometers higher than the first.`
        this.odometerValue = `${difference} km is used while servicing`
      } else if (difference < 0) {
        console.log(`The second odometer reading is ${Math.abs(difference)} kilometers lower than the first (possibly an error or reset).`);
        this.odometerValue = `The receiving odometer should be less than or equal to the sending odometer`
      } else {
        console.log('Both odometer readings are the same.');
        this.odometerValue = `0 km is used while servicing`
      }
    } else {
      this.odometerValue = null
    }
    // this.odometerValue = this.currentRecord - event.target.value

    // this.odometerValue = event.target.value
    // console.log("value",event.target.value);

  }

  compareOdometerReadings(reading1: number, reading2: number): void {
    if (typeof reading1 === 'number' && !isNaN(reading1) && typeof reading2 === 'number' && !isNaN(reading2)) {
      const difference = reading2 - reading1;

      if (difference > 0) {
        console.log(`The second odometer reading is ${difference} kilometers higher than the first.`);
      } else if (difference < 0) {
        console.log(`The second odometer reading is ${Math.abs(difference)} kilometers lower than the first (possibly an error or reset).`);
      } else {
        console.log('Both odometer readings are the same.');
      }
    } else {
      console.error('Invalid odometer readings.');
    }
  }


  formatDates(cm: any) {
    const convertedData: any = { ...cm };
    console.log("cm", cm);

    // Convert Firestore Timestamps to Date objects
    // if (convertedData.dropOffDate instanceof Timestamp) {
    //   convertedData.dropOffDate = convertedData.dropOffDate.toDate();
    // }
    if (convertedData.returnDate instanceof Timestamp) {
      convertedData.returnDate = convertedData.returnDate.toDate();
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

  formatDate(date: any) {
    // if(date instanceof Timestamp){}
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();
    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;
    // console.log('date', date, d, day, month, year)
    return [day, month, year].join('/');
  }

  // private formatDate(date: Date): string {
  //   // Format date as 'yyyy-MM-dd' for input type date
  //   const year = date.getFullYear();
  //   const month = ('0' + (date.getMonth() + 1)).slice(-2); // Adding 1 because getMonth() returns 0-based index
  //   const day = ('0' + date.getDate()).slice(-2);
  //   return `${year}-${month}-${day}`;
  // }

  onOptionSelected(event: MatAutocompleteSelectedEvent): void {
    const tempValue = event.option.value;
    this.vehicleInForm.patchValue({ chargingStationValue: tempValue });
  }
  async selectVehicle(vehicle: any) {
    this.selectedVehicleData = vehicle
    this.maintenanceVehicleTrackerService.getCurrentRecord(this.selectedVehicleData.id).subscribe((data) => {
      console.log("this.selectedVehicleData", this.selectedVehicleData.id);
      this.currentRecord = data[0]
      console.log("this.currentRecord", this.currentRecord)
    })


    this.vehicleInForm.patchValue({ selectedVehicle: this.selectedVehicleData.id });
    console.log("this.selectedVehicleData", this.selectedVehicleData)
  }
  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
    if (control === 'receivedBy') this.receivedBy.nativeElement.select();
    if (control === 'assignedto') this.assignedTo.nativeElement.select();
    if (control === 'driverId') this.driverid.nativeElement.select();
    if (control === 'returnDriverId') this.returnDriverId.nativeElement.select();

  }
  async submitForm() {
    // this.currentRecord.status = "ideal"

    let newactivityObjData = this.vehicleInForm.value

    let receivedBy = this.Employees.filter(emp => emp.name === this.vehicleInForm.value.receivedBy)
    // let assignedTo = this.serviceCenters.filter(
    //   (item) =>
    //     item.vendorName === this.vehicleInForm.value.assignedTo ||
    //     item.locationName === this.vehicleInForm.value.assignedTo
    // );
    let returnDriverId = this.vehicleInForm.value.returnDriverId ?
      this.Drivers.filter(driver => driver.name === this.vehicleInForm.value.returnDriverId) : null

    this.Employees.filter(emp => emp.name === receivedBy)

    this.vehicleInForm.controls['receivedBy'].setValue(receivedBy[0].id)
    // this.vehicleInForm.controls['assignedTo'].setValue(assignedTo[0].id)
    if (returnDriverId) {
      this.vehicleInForm.controls['returnDriverId'].setValue(returnDriverId[0].id)
    }

    if (moment.isMoment(this.vehicleInForm.value.returnDate)) {
      this.vehicleInForm.value.returnDate = this.vehicleInForm?.value.returnDate?.toDate()
    }

    if (this.action === 'create') {
      // this.vehicleInForm.controls['refId'].setValue(this.currentRecord.refId)
      // this.vehicleInForm.controls['type'].setValue("vehicleIn")
      // this.vehicleInForm.controls['status'].setValue("Idle")
      // console.log("formData", this.vehicleInForm.value);

      this.create()
    } else if (this.action === 'edit') {
      this.update(newactivityObjData)
    }

  }

  addNewMaintenance() {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '80vw';
    dialogConfig.maxHeight = '80vh';
    dialogConfig.enterAnimationDuration = '200ms';
    dialogConfig.exitAnimationDuration = '100ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      vehicleId: this.selectVehicle,
      serviceItem: [
        {
          id: this.data?.id,
          // desc: this.issueType,
          module: 'vehicleIssueEntry',
          itemType: 'Open Issue',
          labour: 0,
          parts: 0,
          total: 0,
          labourDetails: [],
          partDetails: [],
          labourCostTaxValue: 0,
        },
      ],
      flag: 'createME',
    };
    const dialogRef = this.dialog.open(
      VehicleServiceEntryFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`Issue Tracker Dialog result: ${result}`);
      // this.fetchMaintenanceEntry(this.issueData?.selectedVehicle);
    });
  }
  update(newactivityObjData: any) {
    this.convertMomentToDate(this.vehicleInForm.value)
    this.convertMomentToDate(newactivityObjData)
    this.maintenanceVehicleTrackerService
      .updateVehicleIn(
        this.data.id,
        <VehicleIn>this.vehicleInForm.value,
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

  create() {
    console.log("this.vehicleInForm", this.vehicleInForm.value);
    console.log("this.currentRecord", this?.currentRecord?.id);
    const recordId = this.data.element ? this.data.element.id : this.currentRecord.id;
    let id = this.data?.element?.id ?? this?.currentRecord?.id ?? null;
    console.log("id12", id)

    this.vehicleInForm.controls['vehicleOutId'].setValue(id)
    // console.log("recordId", recordId);

    this.convertMomentToDate(this.vehicleInForm.value)
    this.maintenanceVehicleTrackerService
      .createVehicleIn(recordId, this.vehicleInForm.value)
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.resetForm();
          this.dialogRef.close();
        }
        // console.log("vehicleOut status updated");

      })
      .catch(() => {
        this.showLoader = false;
      });
    console.log("");

  }

  resetForm() {
    this.vehicleInForm.reset();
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
    this.vehicleInForm.valueChanges.subscribe(value => {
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
          this.vehicleInForm.patchValue({
            selectedVehicle: this.selectedVehicleData?.id,
          });

          this.vehicleInForm.patchValue({
            serviceList: this.data?.serviceItem,
          });
          // this.maintenanceVehicleTrackerService.changeServiceData(
          //   this.vehicleInForm.value.serviceList
          // );

          this.tempVehicleList = [];
          this.filterValue1.nativeElement.value = '';
          // this.cdRef.markForCheck();
        }
      });
    }
  }
  //   checkInvalidDepartment(value: any, data: any) {
  //     if (value) {
  //       const isInvalid = this.validationService.checkInvalidData(value, data);
  //       if (isInvalid) {
  //         return true;
  //       } else {
  //         return false;
  //       }
  //     } else {
  //       return false;
  //     }
  //   }
  // }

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