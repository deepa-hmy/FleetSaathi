import { ChangeDetectorRef, Component, ElementRef, Inject, Input, OnChanges, OnInit, SimpleChanges, ViewChild } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { Editor } from 'ngx-editor';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { TripScheduleService } from '../trip-schedule.service';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { CargoDataModel, ExpenseFields, PassengerDataModel, TripSchedule, LatitudeLongtitudeLiteral } from 'src/app/shared/interfaces/trip-schedule';
import { firstValueFrom, from, map, Observable, switchMap } from 'rxjs';
import { EmployeeMasterService } from 'src/app/modules/employee-master/employee-master.service';
import { VehicleRegisterService } from 'src/app/modules/vehicle-register/vehicle-register.service';
import { HttpClient } from '@angular/common/http';
import { MatListItemAvatar } from '@angular/material/list';
import { AbstractControl, ValidatorFn } from '@angular/forms';
import { guid } from '@fullcalendar/core/internal';
import { TripStatus } from '../trip-schedule.component';
import { LocationMasterModule } from 'src/app/modules/location-master/location-master.module';
import * as moment from 'moment';
import { AddPassengerFormComponent } from '../add-passenger-form/add-passenger-form.component';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { FrequencyType, ModuleIcon, ModuleNames } from 'src/app/shared/interfaces/notification-master';
import { MatTableDataSource } from '@angular/material/table';
import { AddCargoFormComponent } from '../add-cargo-form/add-cargo-form.component';
import { AddExpenseCategoryComponent } from '../add-expense-category/add-expense-category.component';
import { TripSelectionDialogComponent } from '../trip-selection-dialog/trip-selection-dialog.component';
import { VmsMapComponent } from '../../vms-map/vms-map.component';
import { RouteSelectionDialogComponent } from '../route-selection-dialog/route-selection-dialog.component';
import { ReportsService } from 'src/app/modules/report/report.service';
import { ScheduleService } from 'src/app/shared/services/schedule.service';
import { MatSelectChange } from '@angular/material/select';
import { AnyCatcher } from 'rxjs/internal/AnyCatcher';
import { user } from '@angular/fire/auth';
import { FuelEntryFormComponent } from 'src/app/modules/fuel-entry/fuel-entry-form/fuel-entry-form.component';
import { VehicleTypeMasterService } from 'src/app/modules/vehicle-type-master/vehicle-type-master.service';
import { FuelEntryService } from 'src/app/modules/fuel-entry/fuel-entry.service';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { MatCalendarCellClassFunction, MatDatepicker, MatDatepickerInputEvent } from '@angular/material/datepicker';
import { DatePipe } from '@angular/common';
import { NotificationService } from 'src/app/shared/components/notification/notification.service';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { MatCheckboxChange } from '@angular/material/checkbox';

export function tenDigitValidator(): ValidatorFn {
  return (control: AbstractControl): { [key: string]: any } | null => {
    const isValid = /^\d{10}$/.test(control.value); // Regular expression to match 10 digits
    return isValid ? null : { 'invalidTenDigits': true };
  };
}
@Component({
  selector: 'app-trip-schedule-form',
  templateUrl: './trip-schedule-form.component.html',
  styleUrls: ['./trip-schedule-form.component.scss']
})
export class TripScheduleFormComponent implements OnInit {
  action: string;
  @ViewChild(VmsMapComponent) vmsMapComponent!: VmsMapComponent;
  fieldSets: any[] = [{ id: 1, name: '' }]; // Initial field set
  days: string[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  months: string[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15',
    '16', '17', '18', '19', '20', '21', '22', '23', '24', '25',
    '26', '27', '28', '29', '30', '31'];
  // map: any;
  loadData: string[] = ['Loading', 'Unloading'];
  detailTypes: string[] = ['Passenger', 'Cargo '];
  // startTime: Date;
  @ViewChild('filterValue1') filterValue1: any;
  // endTime: Date;
  today = new Date();
  showLoader = false;
  tripScheduleForm: FormGroup;
  // cargoDetailForm: FormGroup;
  // editor: Editor;
  // html: '';
  fiftyYearsAgo = new Date();
  hasChange: boolean;
  tripFrequency = ["Weekly", "Monthly"]
  // display: google.maps.LatLngLiteral;
  // public markers: any[];
  isDisabled: boolean = true; // Set this value based on your condition
  // markerOptions: google.maps.MarkerOptions = {
  //   draggable: false,
  //   label: {
  //     text: '\ue530', // codepoint from https://fonts.google.com/icons
  //     fontFamily: 'Material Icons',
  //     color: '#ffffff',
  //     fontSize: '18px',
  //   },
  //   title: 'User Location',
  // };
  @ViewChild('contentToPrint', { static: false }) contentToPrint: ElementRef;

  // zoom = 5;
  // origin: google.maps.LatLngLiteral;
  // destination: google.maps.LatLngLiteral;
  // center: google.maps.LatLngLiteral ={ lat : 23.0225,
  // lng : 72.5714 }// Default center
  // mapOptions: google.maps.MapOptions = {
  // zoom: 10,
  // center: this.center
  // }
  panelOpenState = true;
  selectedVehicle: any;
  tempEmpList: any = [];
  tempDriverList: any = [];
  copyDriverList: any = [];
  tempVehicleList: any = [];
  vehicleList: any = [];
  allVehicle: any = [];
  vtmData: any = [];
  categoryName: string = '';
  // options: google.maps.MapOptions = {
  //   mapTypeId: 'hybrid',
  //   zoomControl: false,
  //   scrollwheel: false,
  //   disableDoubleClickZoom: true,
  //   maxZoom: 15,
  //   minZoom: 8,
  // };
  // markerPositions: google.maps.LatLngLiteral[] = [];
  isPassenger: boolean = false;
  isCargo: boolean;
  isCargoEdit: boolean = false;
  // passengerDetails:any  =[];
  // cargoDetails: any = [];
  totalCargoCharges: any;
  totalPassengerCharges: any;
  isDropdownClosed: boolean;
  apiLoaded: Observable<boolean>;
  predictions: any[];
  editedItem: any = null;
  originalItem: any = null;
  changesMade: boolean = false;
  isEdit: boolean = false;
  editedRowIndex: any;
  editedCargoRowIndex: any;

  passengerForm: FormGroup;
  cargoForm: FormGroup;
  // passengerDetails: PassengerDetails[] = [];
  // cargoDetails: CargoDetails[] = [];
  expenseFields: ExpenseFields[] = [];
  expenseForm: FormGroup;
  routeForm: FormGroup;
  passengerInfo: PassengerDataModel[] = [];
  cargoInfo: CargoDataModel[] = [];
  selectedVehicleTypeMaster: any;
  odometerRequiredLabel: boolean = false;
  // = 'Mi3uwIffHCvCnD0iJQTt'
  @Input() tripScheduleId: string;
  expenseCategories: any[] = [];
  allCategories: any[] = [];
  vehicleCategories: any[] = [];

  // tripScheduleInfo: TripSchedule = {
  //   id: '',
  //   tripId: 0,
  //   title: '',
  //   driverId: '',
  //   startDate: Timestamp.now(),
  //   endDate: Timestamp.now(),
  //   notes: '',
  //   vehicleId: null,
  //   status: TripStatus.Scheduled,
  //   expenseFields: [],
  //   cargoDetails: [],
  //   passengerDetails: [],
  //   scheduleInformation: {
  //     frequencyType: FrequencyType.Hourly,
  //     dayFrequency: [],
  //     dateFrequency: [],
  //     monthlyFrequency: [],
  //     preTipReminder: false,
  //     arrivalReminder: false,
  //   },
  //   routeInfo: {
  //     origin: undefined,
  //     destination: undefined,
  //     stops: [],
  //   }
  // };
  passengerDetailDataSource = new MatTableDataSource<PassengerDataModel>();
  cargoDetailDataSource = new MatTableDataSource<CargoDataModel>();
  isDataLoaded: boolean = false;
  options: any[] = [];
  click: boolean = false;
  scheduleUsers: any[] = [];
  allTripData: any[] = [];
  isNew: boolean = false;
  scheduleData: any;
  fuelType: any;
  fuelEntryId: any;
  tripType: any;
  isFuelEntryDone: boolean = false;
  vehicleMake: any;
  vehicleModel: any;
  pageTitle: any;
  selectedVehicleId: any;
  filterVehicles: any = [];
  odometerReadingControl: FormControl;
  otherExpense: FormControl;
  AvailableVehicles: DocumentData[];
  startTripOdometerTitle: string;
  endTripOdometerTitle: string;
  tripStartOdometerReading: FormControl;
  tripEndOdometerReading: FormControl;
  accessCode:any=null;
  deviceId:any=null;
  accessCodeId:any=null;
  showGenerateAccessCode:boolean=false;
  isGeneratedAccessCode:boolean=false;
  @ViewChild('firstInput') firstInput: ElementRef;
  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<TripScheduleFormComponent>,
    public dialog: MatDialog,
    @Inject(MAT_DIALOG_DATA) public data: any,
    public tsService: TripScheduleService,
    public empMasterService: EmployeeMasterService,
    public vehicleMasterService: VehicleRegisterService,
    public httpClient: HttpClient,
    public reportService: ReportsService,
    private scheduleService: ScheduleService,
    private backendService: BackendService,
    private vtmService: VehicleTypeMasterService,
    public cd: ChangeDetectorRef,
    private validationService: ValidationService,
    private fuelEntryService: FuelEntryService,
    public vehicleService: VehicleRegisterService,
    private datePipe: DatePipe,
    public notificationService: NotificationService,) {

    console.log("this.data inject", this.data);

    this.routeForm = this.fb.group({
      origin: '',
      destination: '',
      stops: this.fb.array([]),
      distance: 0,
      duration: 0
    });

    this.passengerForm = this.fb.group({
      passenegerName: ['', Validators.required],
      pickUpLocation: ['', Validators.required],
      dropOffLocation: ['', Validators.required],
      contactNo: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      emailId: ['', [Validators.email]],
      charges: [0, Validators.required]
    });

    this.cargoForm = this.fb.group({
      consignorName: ['', Validators.required],
      consignorContactNo: ['', [Validators.pattern(/^\d{10}$/)]],
      consigneeName: ['', Validators.required],
      consigneeContactNo: ['', [Validators.pattern(/^\d{10}$/)]],
      cargoDescription: ['', Validators.required],
      weight: [0, Validators.required],
      cargoPickUpLocation: ['', Validators.required],
      cargoDropOffLocation: ['', Validators.required],
      cargoCharges: [0, Validators.required]
    });

    this.expenseForm = this.fb.group({
      fieldLabel: ['', Validators.required],
      fieldValue: ['', Validators.required]
    });

    this.otherExpense = this.expenseForm.get('fieldLabel') as FormControl

    //Create form based on TripSchedule interface
    this.tripScheduleForm = this.fb.group({
      id: [''],
      tripId: [''],
      title: [null, Validators.required],
      driverId: [null, Validators.required],
      startDate: [new Date(), Validators.required],
      endDate: [new Date(), Validators.required],
      startTime: [null, Validators.required],
      endTime: ['9:00', Validators.required],
      notes: [null],
      vehicleId: [null, Validators.required],
      odometerReading: [null],
      tripStartOdometerReading: [null],
      tripEndOdometerReading: [null],
      status: [TripStatus.Scheduled, Validators.required],
      cargoDetails: this.fb.array([]), // Initialized as empty array
      passengerDetails: this.fb.array([]), // Initialized as empty array
      scheduleInformation: this.fb.group({
        frequencyType: [null],
        dayFrequency: this.fb.array([]),
        dateFrequency: this.fb.array([]),
        monthlyFrequency: this.fb.array([]),
        preTipReminder: [false],
        arrivalReminder: [false],
        // scheduleUsers: []
      }),
      // Set current time in startTime
      // const now = new Date();
      // const currentTime = now.toTimeString().slice(0, 5); // "HH:mm"

      // // Only set for ADD mode (not edit)
      // if (this.action === 'create') {
      //   this.tripScheduleForm.patchValue({
      //     startTime: currentTime
      //   });
      // }

      detailTypes: ['Passenger'],
      expenseFieldDetails: this.fb.array(
        this.expenseFields.map(expenseField =>

          this.fb.group({
            fieldLabel: [expenseField.label, Validators.required],
            fieldValue: [expenseField.value, Validators.required]
          })
        )
      ),

      fixedExpense: this.fb.group({
        fuelCost: [],
        tollCharge: [],
        driverSalary: [],
      }),
      expectedEarning: [0,],
      totalTripExpense: [0,],
      routeDetails: this.routeForm,
      isTripStart: [false],
      tripType: ['tripPlanned'],
      fuelEntryId: null,
      tripPlannedId: null,
      pauseDate: null,

      pauseTime: null,
      resumeDate: null,
      resumeTime: null,
      remarks:'',
      endReason:'',
      pauseReason:'',  
      accessCode:null,
      isGeneratedAccessCode:[false],
      accessCodeId:null
    

    }, { validator: this.dateLessThan('startDate', 'startTime', 'endDate', 'endTime') });
    //set validation as per trip type 
    this.setEndDateValidation();

    // this.tsService.getTripFrequency().then((data) => (
    //   this.tripFrequency = data
    //   console.log("");

    // ))

    // this.tsService.getAllFinancialCategories().subscribe((data) => {
    //   this.tsService.getTripSchedulById(this.data.tripScheduleData.tripId).subscribe((trip) => {
    //     this.expenseCategories = this.allCategories.filter(
    //       (category: any) => !trip ? ['expenseFieldDetails'].some((field: any) => field.fieldLabel === category.value));
    //   })
    //   // this.expenseCategories = data
    //   this.allCategories = data
    // })

    // this.action = 'create';
    this.hasChange = false;
    // this.apiLoaded = httpClient
    // .jsonp(
    //   'https://maps.googleapis.com/maps/api/js?key=AIzaSyCJY1L404z8vX5BJIPggRtIZSn4Y4QhJtA',
    //   'callback'
    // )
    // .pipe(
    //   map(() => true),
    //   catchError(() => of(false))
    // );
  }
  // searchPlaces(input: any) {
  //   const apiUrl = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${input}&key=AIzaSyCJY1L404z8vX5BJIPggRtIZSn4Y4QhJtA`;

  //   this.httpClient.get<any>(apiUrl).subscribe(data => {
  //   this.predictions = data.predictions;
  //   });
  // }

  // setOriginValue(event:any){
  // }
  async ngOnInit(): Promise<void> {

    this.fuelType = await firstValueFrom(this.vtmService.getFuelTypes())

    this.vehicleMake = await firstValueFrom(this.vtmService.vehicleMakes())

    this.vehicleModel = await firstValueFrom(this.vtmService.vehicleModels())

    this.vtmData = await firstValueFrom(this.vtmService.getAllVehicleTypeMaster())

    this.vehicleCategories = await firstValueFrom(this.vtmService.getVehicleCategories())

    this.tsService.getAllFinancialCategories().subscribe(async (data: any) => {
      this.allCategories = data;
      if (this.data.action === 'create') {
        this.expenseCategories = this?.allCategories;
      } else {
        this.tsService.getTripSchedulById(this.data.tripScheduleData.tripId).subscribe((trip: any) => {
          if (trip && trip?.['expenseFieldDetails']) {
            this.expenseCategories = this.allCategories?.filter(
              (category: any) =>
                !trip?.['expenseFieldDetails']?.some((field: any) => field?.fieldLabel === category?.value)
            );
          } else {
            // If `trip` or `trip.expenseFieldDetails` is undefined, assign all categories
            this.expenseCategories = [...this.allCategories];
          }
        })
      }
    })


    this.action = this.data.action;
    // Auto set current time for both Plan Trip & Actual Trip when creating
    if (this.action === 'create') {
      const now = new Date();
      const currentTime = now.toTimeString().slice(0, 5); // HH:mm

      this.tripScheduleForm.patchValue({
        startTime: currentTime
      });
    }
    console.log('this.action', this.action);
    this.pageTitle = this.data.pageTitle;
    //At the Edit Time tripAcheduleData check and trip type also
    if (this.data.tripScheduleData != null) {
      this.tripType = this.data.tripScheduleData.tripType;
    }
    else {
      //Actual Trip Add
      if (this.pageTitle === 'Add Trip') {
        this.tripType = 'tripActual';
      }
      else {
        //Plan Trip Add
        this.tripType = 'tripPlanned';
      }
    }


    this.reportService
      .getAllDocument('users')
      .subscribe((data: any) => {
        setTimeout(() => {
          this.options = data;
          this.scheduleService.getScheduleInformation().subscribe(scheduleInfo => {
            let scheduleData = [];
            scheduleData = scheduleInfo
            if (this.data?.tripScheduleData?.tripId) {
              let users: any = scheduleData.find(x => x['refId'] == this.data.tripScheduleData.tripId)
              this.scheduleData = users;
              if (this.scheduleData != null) {
                this.isNew = true;
              } else { this.isNew = false; }
              if (users) {
                this.scheduleUsers = users['usersId'].filter((id: any) =>
                  this.options.some(option => option.id === id)
                );
              }
            }
          });
        }, 100);
      });

    this.tripStartOdometerReading = this.tripScheduleForm.controls['tripStartOdometerReading'] as FormControl;
    this.tripEndOdometerReading = this.tripScheduleForm.controls['tripEndOdometerReading'] as FormControl;
    this.odometerReadingControl = this.tripScheduleForm.controls['odometerReading'] as FormControl;
    //Add trip means Adding actual Trip End Date and Time must be empty
    if (this.pageTitle === 'Add Trip') {
      this.tripScheduleForm.patchValue({ endDate: null });
      // this.tripScheduleForm.get('startDate')?.disable()
    }


    // this.generateTripId('tripPlanned'); // Move into else part
    // this.tripScheduleForm = this.fb.group({
    //   tripId: [''],
    //   title: [''],
    //   vehicleId: [''],
    //   driverId: [''],
    //   startDate: [''],
    //   endDate: [''],
    //   startTime: [''],
    //   endTime: [''],
    //   notes: [''],
    //   detailTypes: [''],
    //   cargoDetails: this.fb.array([]),
    //   passengerDetails: this.fb.array([]),
    //   scheduleInformation: this.fb.group({
    //     frequencyType: [''],
    //     dayFrequency: this.fb.array([]),
    //     dateFrequency: this.fb.array([]),
    //     monthlyFrequency: this.fb.array([]),
    //     preTipReminder: [''],
    //     arrivalReminder: ['']
    //   }),
    //   expenseFieldDetails: this.fb.array([]),
    //   routeDetails: this.fb.group({
    //     origin: [''],
    //     destination: [''],
    //     stops: this.fb.array([]),
    //     distance: [''],
    //     duration: ['']
    //   })
    // });

    this.tempEmpList = await firstValueFrom(this.empMasterService.getAllEmployeeMaster())
    this.tempDriverList = this.tempEmpList.filter((x: any) => {
      return x['type'] === 'driver' && x['status'] === 'Active';
    });
    // comment the driver logic to filter the driver who are already of trip. 
    // this.tempDriverList = this.tempDriverList.filter((emp: any) => {
    //   return !this.data?.ongoingTrip?.some((x: any) => String(x.driverId) === String(emp.id));
    // })
    this.copyDriverList = JSON.parse(JSON.stringify(this.tempDriverList));
    console.log("copyDriverList", this.copyDriverList);


    // this.vehicleMasterService.getAllVehicleMaster().subscribe(async data => {
    let vehicleList = await firstValueFrom(this.backendService.getAllVehicleMasterOfLoggedInUser("Active"));
    this.allVehicle = vehicleList;
    this.vehicleList = vehicleList?.filter(x => x?.['vehicleStatus']?.toLowerCase()?.trim() == 'idle')
    this.AvailableVehicles = this.vehicleList.filter((v: any) => v['vehicleStatus'] !== "onTrip" && v['vehicleStatus'] !== "In-service")
    console.log("this.AvailableVehicles", this.AvailableVehicles);
    console.log("this.AllVehicles", this.vehicleList);

    const dayFrequencyArray = this.dayFrequency;
    // Example of pushing a new form control to dayFrequency FormArray
    this.dayFrequency.push(this.fb.control(4));

    if (this.data.action === 'edit' || this.data.action === 'view') {
      this.action = 'edit';

      //access code 
      this.tripScheduleForm.controls['isGeneratedAccessCode'].setValue(this.data?.tripScheduleData?.isGeneratedAccessCode ??false);
      this.isGeneratedAccessCode=true;
      let accessCodeData:any= await this.empMasterService.getAccessCodeByTripId(this.data?.tripScheduleData?.tripId);
         //assign access code
      if(accessCodeData){        
        this.tripScheduleForm.controls['accessCode'].setValue(accessCodeData?.accessCode??null);
        this.accessCode=accessCodeData?.accessCode??null  
        this.deviceId  =accessCodeData?.deviceId;
        this.tripScheduleForm.controls['accessCodeId'].setValue(accessCodeData?.id??null);
        this.showGenerateAccessCode=true; 
      }else{
        this.deviceId=null;
        this.tripScheduleForm.controls['accessCode'].setValue(null);  
        this.accessCode  =null;
        this.tripScheduleForm.controls['accessCodeId'].setValue(null); 
        this.showGenerateAccessCode=false; 
      } 

      let addVehicle = this.allVehicle.find((x: any) => x.id == this.data?.tripScheduleData?.vehicleId)
      this.AvailableVehicles.push(addVehicle)
      this.vehicleList.push(addVehicle)
      await this.selectVehicle(addVehicle);//added for select vehicle related Data.
    

      let addEmployee = this.tempEmpList.find((x: any) => x.id == this.data?.tripScheduleData?.driverId)
      console.log("addEmployee", addEmployee)
      this.tempDriverList.push(addEmployee)
      this.copyDriverList.push(addEmployee)
      this.tripScheduleForm.controls['driverId'].setValue(addEmployee.name)
      const stopsArray = this.routeDetails
        .get('stops') as FormArray;

      // Clear the existing stops
      while (stopsArray.length) {
        stopsArray.removeAt(0);
      }

      console.log("tripScheduleData edit Mode", this.data.tripScheduleData);

      this.tsService.getTripSchedulById(this.data.tripScheduleData.tripId).subscribe((tripScheduleInfo) => {
        if (tripScheduleInfo) {
          this.expenseCategories = this.allCategories.filter(
            category => !tripScheduleInfo['expenseFieldDetails'].some((field: any) => field.fieldLabel === category.value)
          );
          console.log("this.tsService.getTripSchedulById", tripScheduleInfo);

          let tripScheduleData: TripSchedule = <TripSchedule>tripScheduleInfo;
          this.tripScheduleForm.get('routeDetails')!.patchValue({
            origin: tripScheduleData.routeDetails.origin,
            destination: tripScheduleData.routeDetails.destination,
            // stops: tripScheduleData.routeDetails.stops,
            distance: tripScheduleData.routeDetails.distance,
            duration: tripScheduleData.routeDetails.duration
          });
          tripScheduleData.routeDetails.stops.forEach(stop => {
            stopsArray.push(new FormControl(stop));
          });
          let startDate = tripScheduleInfo?.['startDate'];
          let endDate = tripScheduleInfo?.['endDate'];
          this.selectedVehicle = this.vehicleList.find((x: { id: any; }) => x.id == tripScheduleData.vehicleId)
          this.tripScheduleForm.patchValue({
            id: this.data.tripScheduleData.tripId,
            tripId: tripScheduleData.tripId,
            title: tripScheduleData.title,
            vehicleId: tripScheduleData.vehicleId,
            odometerReading: tripScheduleData.odometerReading ?? '',
            tripStartOdometerReading: tripScheduleData.tripStartOdometerReading ?? '',
            tripEndOdometerReading: tripScheduleData.tripEndOdometerReading ?? '',
            driverId: tripScheduleData.driverId,
            status: tripScheduleData.status,
            // startDate: (tripScheduleData.startDate as any).toDate(),
            startDate: new Date(startDate?.seconds * 1000 + (startDate?.nanoseconds / 1000000)),
            endDate: endDate != null ? new Date(endDate?.seconds * 1000 + (endDate?.nanoseconds / 1000000)) : null,
            // endDate: (tripScheduleData.endDate as any).toDate(),
            startTime: tripScheduleData.startTime ?? null,
            // endTime: tripScheduleData.endTime ?? null,
            endTime: tripScheduleData.endTime ?? null,
            notes: tripScheduleData.notes,
            detailTypes: tripScheduleData.cargoDetails.length > 0 ? 'Cargo' : 'Passenger',
            totalTripExpense: tripScheduleData.totalTripExpense,
            expectedEarning: tripScheduleData.expectedEarning,
            fuelEntryId: tripScheduleData.fuelEntryId ?? null,
            tripType: tripScheduleData.tripType,
            isTripStart: tripScheduleData.isTripStart,
            tripPlannedId: tripScheduleData.tripPlannedId ?? null,
            pauseDate: tripScheduleData.pauseDate ?? null,
            pauseTime: tripScheduleData.pauseTime ?? null,
            resumeDate: tripScheduleData.resumeDate ?? null,
            resumeTime: tripScheduleData.resumeTime ?? null,


          });

          const driver = this.tempEmpList?.find((x: any) => x.id === tripScheduleData?.driverId)
          this.tripScheduleForm.controls['driverId'].setValue(driver?.name)


          this.setFormArray('cargoDetails', tripScheduleData.cargoDetails, this.createCargoFormGroup.bind(this));
          this.setFormArray('passengerDetails', tripScheduleData.passengerDetails, this.createPassengerFormGroup.bind(this));
          this.setFormArray('dayFrequency', tripScheduleData.scheduleInformation.dayFrequency, item => this.fb.control(item));

          this.setFormArray('dateFrequency', tripScheduleData.scheduleInformation.dateFrequency, item => this.fb.control(item));
          this.setFormArray('monthlyFrequency', tripScheduleData.scheduleInformation.monthlyFrequency, item => this.fb.control(item));
          this.setFormArray('expenseFieldDetails', tripScheduleData.expenseFieldDetails, this.createExpenseFieldFormGroup.bind(this));




          this.tripScheduleForm.get('scheduleInformation')?.patchValue({
            frequencyType: tripScheduleData.scheduleInformation.frequencyType,
            preTipReminder: tripScheduleData.scheduleInformation.preTipReminder,
            arrivalReminder: tripScheduleData.scheduleInformation.arrivalReminder
          });
          this.tripScheduleForm.get('fixedExpense')!.patchValue({
            fuelCost: tripScheduleData.fixedExpense?.fuelCost,
            tollCharge: tripScheduleData.fixedExpense?.tollCharge,
            driverSalary: tripScheduleData.fixedExpense?.driverSalary,
          });
          this.calculateTotalCargoCharges();
          this.calculateTotalPassengerCharges();
          this.isDataLoaded = true;
          this.fuelEntryId = tripScheduleData.fuelEntryId;
          if (tripScheduleData.fuelEntryId) {
            this.isFuelEntryDone = true;
          }

          //this.cd.detectChanges();
          this.cargoDetailDataSource.data = this.tripScheduleForm.value.cargoDetails
          console.log("cargoDetailDataSource", this.cargoDetailDataSource.data);
          this.passengerDetailDataSource.data = this.tripScheduleForm.value.passengerDetails
          console.log("passengerDetailDataSource", this.passengerDetailDataSource.data);
          this.startTripOdometerTitle = 'Start Odometer (Kms)';
          this.endTripOdometerTitle = 'End Odometer (Kms)';
          this.sortData();
          this.sortCargoData();
          //show odometer when trip Type is actual in edit mode
          if (this.tripType === 'tripActual') {
            this.selectedVehicleId = this.tripScheduleForm.value.vehicleId;
          }
        }
      });  
    }
    // else if (this.data.action === 'view') {
    //   const stopsArray = this.routeDetails.get('stops') as FormArray;
    //   // Clear the existing stops
    //   while (stopsArray.length) {
    //     stopsArray.removeAt(0);
    //   }
    //   this.tsService.getTripSchedulById(this.data.tripScheduleData.tripId).subscribe((tripScheduleInfo) => {
    //     if (tripScheduleInfo) {
    //       let tripScheduleData: TripSchedule = <TripSchedule>tripScheduleInfo;
    //       this.tripScheduleForm.get('routeDetails')!.patchValue({
    //         origin: tripScheduleData.routeDetails.origin,
    //         destination: tripScheduleData.routeDetails.destination,
    //         // stops: tripScheduleData.routeDetails.stops,
    //         distance: tripScheduleData.routeDetails.distance,
    //         duration: tripScheduleData.routeDetails.duration
    //       });
    //       tripScheduleData.routeDetails.stops.forEach(stop => {
    //         stopsArray.push(new FormControl(stop));
    //       });
    //       this.selectedVehicle = this.vehicleList.find((x: { id: any; }) => x.id == tripScheduleData.vehicleId)
    //       this.tripScheduleForm.patchValue({
    //         id: this.data.tripScheduleData.tripId,
    //         tripId: tripScheduleData.tripId,
    //         title: tripScheduleData.title,
    //         vehicleId: tripScheduleData.vehicleId,
    //         driverId: tripScheduleData.driverId,
    //         startDate: (tripScheduleData.startDate as any).toDate(),
    //         endDate: (tripScheduleData.endDate as any).toDate(),
    //         startTime: moment((tripScheduleData.startDate as any).toDate()).format("HH:mm"),
    //         endTime: moment((tripScheduleData.endDate as any).toDate()).format("HH:mm"),
    //         notes: tripScheduleData.notes,
    //         detailTypes: tripScheduleData.cargoDetails ? 'Cargo' : 'Passenger',
    //         totalTripExpense: tripScheduleData.totalTripExpense,
    //         expectedEarning: tripScheduleData.expectedEarning,
    //       });

    //       this.setFormArray('cargoDetails', tripScheduleData.cargoDetails, this.createCargoFormGroup);
    //       this.setFormArray('passengerDetails', tripScheduleData.passengerDetails, this.createPassengerFormGroup);
    //       this.setFormArray('dayFrequency', tripScheduleData.scheduleInformation.dayFrequency, this.fb.control);
    //       this.setFormArray('dateFrequency', tripScheduleData.scheduleInformation.dateFrequency, this.fb.control);
    //       this.setFormArray('monthlyFrequency', tripScheduleData.scheduleInformation.monthlyFrequency, this.fb.control);
    //       this.setFormArray('expenseFieldDetails', tripScheduleData.expenseFieldDetails, this.createExpenseFieldFormGroup);
    //       this.tripScheduleForm.get('scheduleInformation')!.patchValue({
    //         frequencyType: tripScheduleData.scheduleInformation.frequencyType,
    //         preTipReminder: tripScheduleData.scheduleInformation.preTipReminder,
    //         arrivalReminder: tripScheduleData.scheduleInformation.arrivalReminder
    //       });
    //       this.tripScheduleForm.get('fixedExpense')!.patchValue({
    //         fuelCost: tripScheduleData.fixedExpense?.fuelCost,
    //         tollCharge: tripScheduleData.fixedExpense?.tollCharge,
    //         driverSalary: tripScheduleData.fixedExpense?.driverSalary,
    //       });

    //       this.calculateTotalCargoCharges();
    //       this.calculateTotalPassengerCharges();
    //       this.isDataLoaded = true;
    //     }
    //   });
    //   // this.tripScheduleForm.disable();
    // }
    else if (this.data.action === 'create') {
      this.generateTripId('tripPlanned');
      this.action = 'create';
      this.isDataLoaded = true;
      this.startTripOdometerTitle = 'Trip Start Odometer (Kms)';
      this.odometerRequiredLabel = true;

    }

    if (this.tripScheduleForm) {
      const driverControl = this.tripScheduleForm.get('driverId');

      if (driverControl) {
        driverControl.valueChanges.subscribe(x => {
          // this.empMasterService.getAllEmployeeMaster('Active', 'driver').subscribe(data => {
          // this.tempEmpList = data;
          this.tempDriverList = this.filterOptions(this.copyDriverList, x, 'driver');
          // });

        });
      }
    }

    // Subscribe to value changes to calculate the total expense
    this.subscribeToExpenseChanges();
    // this.onDateChange();
  }

  filterOptions(options: any[], value: string, control: string): any[] {
    console.log("options", options);
    console.log("value", value);
    console.log("control", control);
    const filterValue = value ? value?.toLowerCase() : null;

    // Check if value is null and control is 'model'
    // if (value === null && control === 'model') {
    //   console.log("copyModels", this.copyModels);
    //   return this.copyModels;
    // }
    if (value === null || value === '') {
      return options;
    }

    console.log("filterValue", filterValue);

    if (control === 'driver') {
      return options.filter((option: { [x: string]: string; }) =>
        option['name']?.toLowerCase()?.includes(filterValue!.toLowerCase())
      );
    }

    else return [];
  }

  dateLessThan(startDateField: string, startTimeField: string, endDateField: string, endTimeField: string): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (this.tripType === 'tripPlanned') {
        const form = control as FormGroup;
        const startDate = new Date(form.get(startDateField)?.value);
        const startTime = (form.get(startTimeField)?.value || '').split(':');
        const endDate = new Date(form.get(endDateField)?.value);
        const endTime = (form.get(endTimeField)?.value || '').split(':');
        // const endTime = form.get(endTimeField)?.value?.split(':');
        startDate.setHours(startTime[0], startTime[1]);
        endDate.setHours(endTime[0], endTime[1]);
        return endDate < startDate ? { dateInvalid: true } : null;
      }
      return null
    };
  }

  // setFormArray(controlName: string, items: any[], createItem: (item: any) => any): void {
  //   const formArray = this.tripScheduleForm.get(controlName) as FormArray;
  //   debugger
  //   formArray?.clear();
  //   (items || []).forEach(item => formArray?.push(createItem(item)));
  // }
  get dayFrequency(): FormArray {
    return this.tripScheduleForm.get('scheduleInformation.dayFrequency') as FormArray;
  }
  setFormArray(controlName: string, values: any[], createControl: (value: any) => AbstractControl) {
    let formArray: any;
    if (controlName == 'dayFrequency' || controlName == 'monthlyFrequency' || controlName == 'dateFrequency') { formArray = this.tripScheduleForm.get(`scheduleInformation.${controlName}`) as FormArray; }
    else {
      formArray = this.tripScheduleForm.get(controlName) as FormArray;
      console.log("controlName", controlName);
      console.log("values", values);
    }
    formArray?.clear(); // Clear existing values
    values.forEach(value => {
      formArray?.push(createControl(value));
    });
  }

  createExpenseFieldFormGroup(expenseField: any): FormGroup {
    console.log("expenseField fieldLabel", expenseField)
    return this.fb.group({
      fieldLabel: expenseField.fieldLabel,
      fieldValue: expenseField.fieldValue
    });
  }
  isDaySelected(): boolean {
    const frequencyType = this.tripScheduleForm.get('scheduleInformation.frequencyType')?.value;
    if (frequencyType === 'Weekly') {
      console.log(this.tripScheduleForm.get('scheduleInformation.dayFrequency')?.value, 'week')
      return this.tripScheduleForm.get('scheduleInformation.dayFrequency')?.value?.length > 0;
    }
    if (frequencyType === 'Monthly') {
      console.log(this.tripScheduleForm.get('scheduleInformation.dayFrequency')?.value, 'month')
      return this.tripScheduleForm.get('scheduleInformation.monthlyFrequency')?.value?.length > 0;
    }
    return true; // For other frequency types, no specific day selection is required
  }
  private subscribeToExpenseChanges() {
    const fixedExpenseControls = this.tripScheduleForm.get('fixedExpense') as FormGroup;
    const expenseFieldDetailsControls = this.tripScheduleForm.get('expenseFieldDetails') as FormArray;

    fixedExpenseControls.valueChanges.subscribe(() => this.calculateTotalExpense());
    expenseFieldDetailsControls.valueChanges.subscribe(() => this.calculateTotalExpense());

    // Initial calculation
    this.calculateTotalExpense();
  }

  private calculateTotalExpense() {
    const fixedExpense = this.tripScheduleForm.get('fixedExpense')?.value;
    const expenseFieldDetails = (this.tripScheduleForm.get('expenseFieldDetails') as FormArray).value;

    console.log("fixedExpense", fixedExpense, "expenseFieldDetails", expenseFieldDetails);

    this.expenseCategories = this.allCategories.filter(
      category => !expenseFieldDetails.some((field: any) => field.fieldLabel === category.value)
    );

    let totalFixedExpense = 0;
    for (const key in fixedExpense) {
      if (fixedExpense.hasOwnProperty(key)) {
        totalFixedExpense += +fixedExpense[key];
      }
    }

    let totalVariableExpense = 0;
    for (const expense of expenseFieldDetails) {
      totalVariableExpense += +expense.fieldValue;
    }

    const totalExpense = totalFixedExpense + totalVariableExpense;
    this.tripScheduleForm.get('totalTripExpense')?.setValue(totalExpense, { emitEvent: false });
  }


  get passengerDetails(): FormArray {
    return this.tripScheduleForm.get('passengerDetails') as FormArray;
  }

  get cargoDetails(): FormArray {
    return this.tripScheduleForm.get('cargoDetails') as FormArray;
  }

  get scheduleInformation(): FormGroup {
    return this.tripScheduleForm.get('scheduleInformation') as FormGroup;
  }

  get expenseFieldDetails(): FormArray {
    return this.tripScheduleForm.get('expenseFieldDetails') as FormArray;
  }

  get routeDetails(): FormGroup {
    return this.tripScheduleForm.get('routeDetails') as FormGroup;
  }

  get fixedExpense(): FormGroup {
    return this.tripScheduleForm.get('fixedExpense') as FormGroup;
  }

  removePassenger(index: number) {
    this.passengerDetails.removeAt(index);
  }

  // addFieldSet(event: any) {
  //   //  this.expenseFieldDetails.push(this.expenseForm);
  //   console.log("this.Event", event);
  //   const val = this.expenseCategories.find((x) => x.id === event)
  //   console.log("this.expenseFieldDetails", val);
  //   this.expenseFieldDetails.push(this.fb.group({
  //     fieldLabel: val?.value || 'label' + (this.expenseFieldDetails.length ?? 1),
  //     fieldValue: 0,
  //   }));
  //   this.expenseForm.controls['fieldLabel'].setValue(null)
  // }

  addFieldSet(event: any) {
    console.log("this.Event", event, this.otherExpense.value, this.expenseForm.value);

    // this.otherExpense.setValue(null)
    const val = this.expenseCategories.find((x) => x.id === event);
    console.log("this.expenseFieldDetails", val);

    if (!val) {
      return; // Exit if no matching category is found
    }

    // Check if the fieldLabel already exists in expenseFieldDetails
    const isExisting = this.expenseFieldDetails.controls.some(
      (group) => group.get('fieldLabel')?.value === val.value
    );

    if (!isExisting) {
      this.expenseFieldDetails.push(
        this.fb.group({
          fieldLabel: val.value,
          fieldValue: null,
        })
      );
    }


    this.expenseForm.reset(); // Reset form first
    this.otherExpense.setValue(''); // Then clear the input
    // this.cdRef.detectChanges();
    if (this.firstInput) {
      this.firstInput.nativeElement.value = null;
    }

    console.log("this.expenseForm", this.expenseForm.value, this.otherExpense);
    // Clear the input field
    // this.expenseForm.controls['fieldLabel'].setValue(null);
  }


  removeFieldSet(index: number) {
    this.expenseFieldDetails.removeAt(index);
  }

  public addCargo(): void {
    this.isCargo = true;
    this.cargoDetails.push(this.cargoForm);
    this.calculateTotalCargoCharges();
  }
  // ngOnChanges(changes: SimpleChanges): void {
  // }
  public submitCargoDetails(): any {
    let data = this.fb.group({
      consignorName: this.tripScheduleForm.value.consignorName,
      consignorContactNo: this.tripScheduleForm.value.consignorContactNo,
      consigneeName: this.tripScheduleForm.value.consigneeName,
      consigneeContactNo: this.tripScheduleForm.value.consigneeContactNo,
      cargoDescription: this.tripScheduleForm.value.cargoDescription,
      weight: this.tripScheduleForm.value.weight,
      cargoDropOffLocation: this.tripScheduleForm.value.cargoDropOffLocation,
      cargoPickUpLocation: this.tripScheduleForm.value.cargoPickUpLocation,
      cargoCharges: this.tripScheduleForm.value.cargoCharges
    });
    this.cargoDetails.push(this.tripScheduleForm.value);
    this.tripScheduleForm.patchValue({
      consignorName: [null],
      consignorContactNo: [],
      consigneeName: [null],
      consigneeContactNo: [],
      cargoDescription: [null],
      weight: [null],
      cargoPickUpLocation: [null],
      cargoDropOffLocation: [null],
      cargoCharges: [0]
    });
    this.calculateTotalCargoCharges();
  }

  removeCargo(index: number) {
    this.cargoDetails.removeAt(index);
  }

  calculateTotalCargoCharges(): any {
    this.totalCargoCharges = 0;
    // this.cargoDetails.forEach((cargo: CargoDetails) => {
    //  this.totalCargoCharges += cargo.cargoCharges;
    // });
  }
  onDropdownClosed() {
    this.isDropdownClosed = true;
  }
  onSelectionChange(event: MatSelectChange) {
    this.scheduleUsers = event.value;
  }

  calculateTotalPassengerCharges(): any {
    this.totalPassengerCharges = 0;
    // this.passengerDetails.forEach((passenger: PassengerDetails) => {
    //   this.totalPassengerCharges += passenger.charges;
    // });
    this.tripScheduleForm.patchValue({
      totalEarnings: this.totalPassengerCharges ? this.totalPassengerCharges : 0
    });
    // this.cd?.detectChanges();
  }
  public submitPassengerDetails(): void {
    let data = {
      passenegerName: this.tripScheduleForm.value.passenegerName,
      charges: this.tripScheduleForm.value.charges,
      pickUpLocation: this.tripScheduleForm.value.pickUpLocation,
      dropOffLocation: this.tripScheduleForm.value.dropOffLocation,
    };
    this.passengerDetails.push(data);
    this.calculateTotalPassengerCharges();
    this.tripScheduleForm.patchValue({
      passenegerName: [null],
      charges: [0],
      pickUpLocation: [null],
      dropOffLocation: [null],
    });
    this.tripScheduleForm.patchValue({
      totalEarnings: this.totalCargoCharges
    });
  }

  public discardCargoDetails(): void {
    this.isCargo = false;
    this.isCargoEdit = false;
  }

  public discardPassengerDetails(): void {
    this.isPassenger = false;
    this.isEdit = false;
  }

  togglePanel() {
    this.panelOpenState = !this.panelOpenState;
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
        if (result) {
          this.dialogRef.close(status);
        }
      });
    } else {
      this.dialogRef.close(status);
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
      action: 'TripPage',
      DocId: this.data.tripScheduleData.id,
      Page: Page,
    };
    const dialogRef = this.dialog.open(
      ActivityLogDetailComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
    });
  }
  // move(event: google.maps.MapMouseEvent) {
  //   if (event.latLng) {
  //     this.display = event.latLng.toJSON();
  //   }
  // }
  async submitripScheduleForm() {
    let isTripStatusUpdated: boolean = false;
    this.setEndDateValidation();
    console.log(this.tripScheduleForm);
    if (!this.tripScheduleForm.valid) {
      const invalid = [];
      const controls = this.tripScheduleForm.controls;
      for (const name in controls) {
        if (controls[name].invalid) {
          invalid.push(name);
        }
      }
      const endDateControl = this.tripScheduleForm.get('endDate');
      // console.log("after",endDateControl?.validator);
      // console.log(endDateControl?.errors);
      // console.log(this.tripScheduleForm.get('endDate')?.value);
      // console.log('invalid controls', invalid);
    }

    // console.log('invalid controls', this.tripScheduleForm.valid);
    console.log(this.tripScheduleForm.get('tripId')?.value, this.tripType);
    if (this.tripScheduleForm.valid) {
      if (!this.tripScheduleForm.get('tripId')?.value && this.tripType === 'tripPlanned') {
        this.tripScheduleForm.get('tripId')?.patchValue(this.generateTripId('tripPlanned'));
      }

      else if (!this.tripScheduleForm.get('tripId')?.value && this.tripType === 'tripActual') {
        this.tripScheduleForm.get('tripId')?.patchValue(this.generateTripId('tripActual'));
        this.tripScheduleForm.get('tripType')?.patchValue('tripActual');
        this.tripScheduleForm.get('isTripStart')?.patchValue(true);
        this.tripScheduleForm.get('status')?.patchValue(TripStatus.Ongoing);
        isTripStatusUpdated = true;

      }
      if (this.tripType === 'tripActual') {
        let startOdometerReading = this.tripScheduleForm.get('tripStartOdometerReading')?.value ?? null;
        let endOdometerReading = this.tripScheduleForm.get('tripEndOdometerReading')?.value ?? null
        //save trip Start Odometer Reading in Kms 
        if (endOdometerReading) {
          this.tripScheduleForm.get('odometerReading')?.patchValue(endOdometerReading);
        }
        else {
          this.tripScheduleForm.get('odometerReading')?.patchValue(startOdometerReading);

        }


      }

      console.log(this.tripScheduleForm.value.id);
      const tripDocId = this.tripScheduleForm.value.id;
      this.tsService.removeProperty(this.tripScheduleForm.value, 'id');
      let fuelEntryId = this.tripScheduleForm.get('fuelEntryId')?.value;
      console.log(fuelEntryId, "fuelEntryId");
      let startDate = this.tripScheduleForm.get('startDate')?.value;
      let startTime = this.tripScheduleForm.get('startTime')?.value;
      startDate = moment(startDate).format("DD/MM/YYYY");
      startDate = moment(startDate + " " + startTime, "DD/MM/YYYY HH:mm");

      let endDate = null; let endTime = null;
      if (this.tripType === "tripPlanned") {
        endDate = this.tripScheduleForm.get('endDate')?.value;
        endTime = this.tripScheduleForm.get('endTime')?.value;
        endDate = moment(endDate).format("DD/MM/YYYY");
        endDate = moment(endDate + " " + endTime, "DD/MM/YYYY HH:mm");

        this.tripScheduleForm.get('startDate')?.patchValue(startDate.toDate());
        this.tripScheduleForm.get('endDate')?.patchValue(endDate.toDate());
      }
      //  ADD THIS NEW CODE 
      if (this.tripType === "tripPlanned") {
        this.tripScheduleForm.patchValue({
          startTime: startTime,
          endTime: endTime
        });
      } else {
        // tripActual me endTime ko overwrite NAA karo
        this.tripScheduleForm.patchValue({
          startTime: startTime
        });
      }

      const driverName = this.tripScheduleForm?.value?.driverId
      const driver = this.tempDriverList?.find((x: any) => x.name === driverName)
      this.tripScheduleForm.value.driverId = driver?.id

      console.log(this.tripScheduleForm.value.id);
      if (this.action === 'edit') {
        // console.log("formData", this.tripScheduleForm.value);
        await this.tsService.updateTripSchedule(tripDocId, this.tripScheduleForm.value);
        this.dialogRef.close();
        const scheduleObj = {
          refId: tripDocId,
          usersId: this.scheduleUsers,
          channel: 'Email',
          lastScheduleDate: '',
          nextScheduleDate: this.getNextScheduleDate(this.tripScheduleForm.value.scheduleInformation.frequencyType, this.tripScheduleForm.value.scheduleInformation.dayFrequency, this.tripScheduleForm.value.scheduleInformation.monthlyFrequency),
          frequency: this.tripScheduleForm.value.scheduleInformation.frequencyType,
          type: 'Trip'
        }
        if (this.isNew) {
          await this.scheduleService.updateSchedule(this.scheduleData?.['id'], scheduleObj)
        } else { await this.scheduleService.createtripSchedule(scheduleObj) }
      }
      else if (this.action === 'create') {
        let notificationSend = false;
        // At create add planned and Actual trip
        from(this.tsService.createTripSchedule(this.tripScheduleForm.value, isTripStatusUpdated)).pipe(
          // Once the trip schedule is created, get the trip information
          switchMap(() => this.tsService.getTripInformation()),
          // Find the ID of the newly created trip
          map((tripInfo: any[]) => {
            this.allTripData = tripInfo;
            return this.allTripData.find(x => x.tripId == this.tripScheduleForm.value.tripId)?.id;
          })
        ).subscribe(async id => {
          // If a valid ID is found, create the schedule object and save it
          //If valid actual trip id found then send the notification to assigned users
          if (id) {
            //send Notification logic here
            if (id && !notificationSend && this.pageTitle === 'Add Trip' && this.tripType === 'tripActual') {

              notificationSend = true;
              const driverData = this.tempDriverList.find((x: any) => x.id === this.tripScheduleForm.value.driverId);
              const vehicleData = this.vehicleList.find((y: any) => y.id === this.tripScheduleForm.value.vehicleId);
              const oldVehicleData = JSON.parse(JSON.stringify(vehicleData));
              const formattedDate = moment(this.tripScheduleForm.value.startDate).format("DD/MM/YYYY");
              let vehiclemake = this.vehicleMake.find((vehicleMake: any) => vehicleMake.id === vehicleData?.makeListId)?.value;
              let vehicleModel = this.vehicleModel.find((vehicleModel: any) => vehicleModel.id === vehicleData?.modelListId)?.value;
              const currentTripData = [];
              currentTripData.push({
                id: id,
                title: this.tripScheduleForm.value.title,
                tripId: this.tripScheduleForm.value.tripId,
                vehicleMakeModel: vehiclemake + "-" + vehicleModel,
                vehicleLicencePlate: vehicleData?.numberPlate,
                driverName: driverData?.name,
                driverContact: driverData?.contactNumber1,
                vehicleProfilePic: vehicleData?.vehicleImg,
                driverProfilePic: driverData?.profileImg,
                tripOrigin: this.tripScheduleForm.value.routeDetails.origin.placeName,
                time: this.formattedTime(this.tripScheduleForm.value.startTime),
                date: formattedDate
              })
              this.notificationService.pushNotificationData("Trip start alert", ModuleIcon.TRIP, ModuleNames.TRIP, { id: id }, currentTripData[0]);
              console.log("Notification send");
              // vehicleData.vehicleStatus = "onTrip"; // Now this update won’t affect oldVehicleData

              // console.log("vehicle data old", oldVehicleData); // Unchanged
              // console.log("vehicle data new", vehicleData);
              // this.vehicleService
              //   .updateVehicleMaster(vehicleData.id, <VehicleMaster>vehicleData, vehicleData, oldVehicleData)
               //update vehicle current trip and driver id
              let updateData = { 'vehicleStatus': 'onTrip',
                                 'currentTripId':id ?? null,
                                 'currentDriverId': this.tripScheduleForm.value.driverId ?? null};
              await this.backendService.updateSpecificKeyDocument('vehicleMaster', vehicleData.id, updateData)
                .then(() => {
                  this.showLoader = false;
                  // if (success) {
                  // this.resettripScheduleForm();
                  // this.dialogRef.close();
                  console.log("vehicle status updated");

                  // }
                })
                .catch(() => {
                  this.showLoader = false;
                });

                //update driver cuurent trip and vehicle               
                let updateDriverData = { 
                'currentTripId': id ?? null,
                'currentVehicleId': vehicleData.id ?? null
              };
              await this.backendService.updateSpecificKeyDocument('employeeMaster', driverData.id, updateDriverData)
                .then(() => {
                  this.showLoader = false;
                  console.log("Driver status updated");
                })
                .catch(() => {
                  this.showLoader = false;
                  console.log("Error occured while update driver data ");
                });



            }

            const scheduleObj = {
              refId: id,
              usersId: this.scheduleUsers,
              channel: 'Email',
              lastScheduleDate: '',
              nextScheduleDate: this.getNextScheduleDate(
                this.tripScheduleForm.value.scheduleInformation.frequencyType,
                this.tripScheduleForm.value.scheduleInformation.dayFrequency,
                this.tripScheduleForm.value.scheduleInformation.monthlyFrequency
              ),
              frequency: this.tripScheduleForm.value.scheduleInformation.frequencyType,
              type: 'Trip'
            };
            if (!this.isNew) {
              from(this.scheduleService.createtripSchedule(scheduleObj))
            }
          }
        });

      }


      this.dialogRef.close();
      this.click = true;
      // this.showLoader = true;
      //  if (this.action === 'create') {
      //   this.createTSForm();
      // } else if (this.action === 'edit') {
      //   this.updateTSForm();
      // }
    }
  }


  formattedTime(Time: string) {
    const [hourString, minuteString] = Time.split(':');
    let hours = parseInt(hourString, 10);
    const minutes = String(minuteString).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // the hour '0' should be '12'
    return `${hours}:${minutes} ${ampm}`;
  }

  // public createTSForm(): any {
  //   if (this.tripScheduleForm.value.detailTypes == 'Passenger') {
  //   this.tripScheduleForm.patchValue({
  //     passengerDetailsArray: this.passengerDetails
  //   });
  //   this.tripScheduleForm.removeControl('consignorName');
  //   this.tripScheduleForm.removeControl('consignorContactNo');
  //   this.tripScheduleForm.removeControl('consigneeContactNo');
  //   this.tripScheduleForm.removeControl('cargoDescription');
  //   this.tripScheduleForm.removeControl('weight');
  //   this.tripScheduleForm.removeControl('consigneeName');
  //   this.tripScheduleForm.removeControl('cargoPickUpLocation');
  //   this.tripScheduleForm.removeControl('cargoDropOffLocation');
  //   this.tripScheduleForm.removeControl('cargoCharges');
  //   this.tripScheduleForm.removeControl('cargoDetailsArray');
  // } else {
  //   this.tripScheduleForm.patchValue({
  //     cargoDetailsArray: this.cargoDetails
  //   });
  //   this.tripScheduleForm.removeControl('passengerDetailsArray');
  // }
  //   // if (this.tripScheduleForm.valid) {
  //     this.tsService
  //     .createTripSchedule(<TripSchedule>this.tripScheduleForm.value)
  //     .then(success => {
  //       this.showLoader = false;
  //       if (success) {
  //         this.resetTSForm();
  //         this.dialogRef.close();
  //       }
  //     })
  //     .catch(() => {
  //       this.showLoader = false;
  //     });
  //  // }
  // }
  frequencyChange(e: Event) {
  }
  async onInputFocus(flag: string) {
    if (flag === 'filterValue1') {
      this.tempVehicleList = this.vehicleList;
    }
  }
  SelectionChange(e: any) {
    if (e.value === 'Monthly') {
      this.tripScheduleForm.removeControl('dayFrequency');
    } else {
      this.tripScheduleForm.removeControl('monthFrequency');
    }
  }
  onInputBlur(flag: string) {
    if (this.filterValue1 && flag === 'filterValue1') {
      this.filterValue1.nativeElement.value = '';
    }
  }
  deSelectVehicle(element: any) {
    this.selectedVehicle = undefined;
    this.tripScheduleForm.patchValue({
      vehicleId: null,
    });
    this.tempVehicleList = this.vehicleList;
    this.selectedVehicleId = null;
    this.odometerReadingControl.setValue('');
    this.tripScheduleForm.patchValue({ odometerReading: '' })
    this.accessCode=null;
    this.showGenerateAccessCode=false;
    this.tripScheduleForm.controls['accessCode'].setValue(null); 
    this.tripScheduleForm.controls['isGeneratedAccessCode'].setValue(false);  
  }
  getNextScheduleDate(frequencyType: any, frequencyDay: any, frequencyDate: any) {
    const today = moment();

    if (frequencyType?.toLowerCase() === 'daily') {
      return today.add(1, 'days').format('YYYY-MM-DD');
    }

    if (frequencyType?.toLowerCase() === 'weekly') {
      const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
      const currentWeekday = today.day();
      const nextDays = frequencyDay.map((day: any) => weekdays.indexOf(day?.toLowerCase())).sort();

      for (const day of nextDays) {
        if (day > currentWeekday) {
          return today.add(day - currentWeekday, 'days').format('YYYY-MM-DD');
        }
      }
      return today.add(7 + nextDays[0] - currentWeekday, 'days').format('YYYY-MM-DD');
    }

    if (frequencyType?.toLowerCase() === 'monthly') {
      const currentDay = today.date();
      const nextDates = frequencyDate.sort((a: any, b: any) => a - b);

      for (const date of nextDates) {
        if (date > currentDay) {
          return today.date(date).format('YYYY-MM-DD');
        }
      }

      const nextMonth = today.add(1, 'months');
      return nextMonth.date(Math.min(nextDates[0], nextMonth.daysInMonth())).format('YYYY-MM-DD');
    }

    throw new Error("Invalid frequency type. Choose from 'daily', 'weekly', or 'monthly'.");
  }

  applyFilter(event: Event, flag: string) {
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

  async selectVehicle(element: any) {
    this.selectedVehicle = element;
    let driverAssociation = await firstValueFrom(this.tsService.getVehicleToDriver(this.selectedVehicle.id));
    console.log("driverAssociation", driverAssociation);
    let vehDriver = driverAssociation?.filter(x => x?.['VehicleID']?.includes(this.selectedVehicle.id))
    console.log("vehDriver", vehDriver);
    console.log("this.copyDriverList", this.copyDriverList);
    console.log("this.selectedVehicle", this.selectedVehicle);

    let vtmCatData = this.vtmData.find((vtm: any) => vtm.id == this.selectedVehicle?.vehicleTypeMaster)
    console.log("vtmCatData", vtmCatData?.categoryId);

    let name = this.vehicleCategories.find(x => x.id == vtmCatData?.categoryId)?.value ?? '';
    name = name?.toLowerCase()?.trim();
    this.categoryName = name?.includes('container') ? 'Cargo' : name == 'truck' ? 'Cargo' : name == 'bus' ? 'Passenger'
      : 'other';
    console.log("categoryName", this.categoryName);

    if (this.categoryName != 'other') {
      this.tripScheduleForm.controls['detailTypes']?.setValue(this.categoryName);
    }

    const matchedDriver = this.copyDriverList.filter((driver: any) =>
      vehDriver.some(v => (v?.['userId'] === driver?.uid) || (v?.['userId'] === driver?.id))
    );

    console.log("matchedDriver", matchedDriver);

    if (matchedDriver?.length > 0 ) {
      this.tripScheduleForm.patchValue({
        driverId: matchedDriver?.[0]?.['name'],
      });
    }

    this.tripScheduleForm.patchValue({
      vehicleId: this.selectedVehicle.id,
    });
    await this.vtmService.getVehicleTypeMaster(element.vehicleTypeMaster).then((data) => {
      this.selectedVehicleTypeMaster = data
      console.log("selectedVehicleTypeMaster data", data)
    })
    console.log("selectedVehicleTypeMaster", this.selectedVehicleTypeMaster)
    this.tempVehicleList = [];
    if (this.filterValue1) {
      this.filterValue1.nativeElement.value = '';
    }
    this.selectedVehicleId = this.selectedVehicle?.id
    this.odometerReadingControl.setValue('');
    let ownershipType= this.selectedVehicle?.ownershipType ??null;
    if (this.action === "create") {
      if ((this.tripScheduleForm.controls['isGeneratedAccessCode']?.value === false ||
        this.tripScheduleForm.controls['isGeneratedAccessCode']?.value === undefined)
        && (ownershipType?.toLowerCase().trim() !== "owned" && ownershipType?.toLowerCase().trim() !== "attached")) {
        this.accessCode = await this.empMasterService.getUniqueAccessCode('TEMPORARY');
        console.log(this.accessCode,'accessCode');
        //this.tripScheduleForm.controls['accessCode'].setValue(this.accessCode);       
        this.showGenerateAccessCode = true;

      } else {
        this.accessCode = null;
        this.tripScheduleForm.controls['accessCode'].setValue(null);
        this.showGenerateAccessCode = false;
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

  // public resetTSForm(){
  //   this.tripScheduleForm.reset();
  // }
  // public updateTSForm(){
  // }
  public addPassenger(): void {
    this.isPassenger = true;
    this.passengerDetails.push(this.passengerForm);
    this.calculateTotalPassengerCharges();
  }

  toDate(val: any) {
    // if (!val) return null;
    let d: Date;

    if (val instanceof Timestamp) {
      d = val.toDate();
    } else if (val instanceof Date) {
      d = val;
    } else {
      d = new Date(val);
    }

    // Normalize to start of day
    d.setHours(0, 0, 0, 0);
    return d;
  }

  //  comment Logic to show the vehicle and driver they are already planned
  // onDateChange(e: any = null) {
  //   console.log("event", e?.value);

  //   if (this.data.pageTitle === "Plan Trip") {
  //     const startDate = this.toDate(this.tripScheduleForm.get('startDate')?.value);
  //     const endDate = this.toDate(this.tripScheduleForm.get('endDate')?.value);

  //     console.log("startDate", startDate);
  //     console.log("endDate", endDate);
  //     console.log("this.data?.plannedTrip", this.data?.plannedTrip);

  //     if (endDate >= startDate) {
  //       let filterVehicleData = this.data?.plannedTrip.filter((trip: any) => {
  //         const tripStart = this.toDate(trip.startDate);
  //         const tripEnd = this.toDate(trip.endDate);

  //         let inRange = startDate >= tripStart && startDate <= tripEnd;

  //         return inRange;
  //       });

  //       this.filterVehicles = this.vehicleList.filter((vehicle: any) => {
  //         return !filterVehicleData?.some((x: any) => String(x.vehicleId) === String(vehicle.id));
  //       })

  //       this.tempDriverList = this.copyDriverList.filter((emp: any) => {
  //         return !filterVehicleData?.some((x: any) => String(x.driverId) === String(emp.id));
  //       })

  //       console.log("filterVehicleData", filterVehicleData);
  //       console.log("filterVehicles", this.filterVehicles);
  //       console.log("tempDriverList", this.tempDriverList);
  //     }
  //   }
  // }


  public CLOSE_ON_SELECTED = false;
  public init = new Date();
  public resetModel = new Date(0);
  public model: Date[] = [];
  selectedDates: string[] = []

  @ViewChild('picker', { static: true }) _picker: MatDatepicker<Date>;

  public dateChanged(event: MatDatepickerInputEvent<Date>): void {
    if (event.value) {
      const date = event.value;
      // const index = this._findDate(date);
      // if (index === -1) {
      //   this.model.push(date);
      // } else {
      //   this.model.splice(index, 1)
      // }
      // this.resetModel = new Date(0);
      // if (!this.CLOSE_ON_SELECTED) {
      // const closeFn = this._picker.close;
      // this._picker.close = () => { };
      // this._picker['_componentRef'].instance._calendar.monthView._createWeekCells()
      // }
      console.log("event", date);

    }
  }

  daySelected(date: Date | null, calendar: any) {
    if (date) {
      let dateSelected = this.getDateOnly(date)
      let i = this.selectedDates.indexOf(dateSelected)
      if (i >= 0) {
        this.selectedDates.splice(i, 1)
      } else {
        this.selectedDates.push(dateSelected)
      }
      calendar.updateTodaysDate();
    }
  }

  getDateOnly(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  dateClass: MatCalendarCellClassFunction<Date> = (cellDate, view) => {
    if (view == 'month') {
      let dateToFind = this.getDateOnly(cellDate)
      let i = this.selectedDates.indexOf(dateToFind)
      if (i >= 0) {
        return 'selected'
      }
    }
    return ''
  }


  toggleDate(date: Date) {
    const index = this.model.findIndex(d => d.getTime() === date.getTime());
    if (index === -1) {
      // Add date if not already selected
      this.model.push(date);
    } else {
      // Remove date if already selected
      this.model.splice(index, 1);
    }
  }

  isSelected(date: Date): boolean {
    return this.model.some(d => d.getTime() === date.getTime());
  }

  // public dateClass = (date: Date) => {
  //   if (this._findDate(date) !== -1) {
  //     return ['selected'];
  //   }
  //   return [];
  // }

  public remove(date: Date): void {
    const index = this._findDate(date);
    this.model.splice(index, 1)
  }

  private _findDate(date: Date): number {
    return this.model.map((m) => +m).indexOf(+date);
  }

  generateTripId(documentType: string): string {
    const currentYear = new Date().getFullYear() % 100;
    const documentTypeIdentifier = this.getDocumentTypeIdentifier(documentType);
    const sequentialNumber = this.getSequentialNumber();
    const tripId = `${currentYear}${documentTypeIdentifier}${sequentialNumber}`;
    // this.tripScheduleForm.patchValue({tripId: tripId});
    return tripId;
  }

  private getDocumentTypeIdentifier(documentType: string): string {
    switch (documentType) {
      case 'tripPlanned':
        return 'TP';
      case 'tripActual':
        return 'TA';
      default:
        throw new Error('Invalid document type');
    }
  }

  private getSequentialNumber(): string {
    const sequentialNumber = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return sequentialNumber;
  }

  // moveTo(lat: number, lng: number) {
  //   this.zoom = 15;
  //   this.center = { lat: lat, lng: lng };
  // }

  editPassengerItem(item: any, index: any) {
    this.isEdit = true;
    this.isPassenger = true;
    this.tripScheduleForm.patchValue({
      passenegerName: item.passenegerName,
      charges: item.charges,
      pickUpLocation: item.pickUpLocation,
      dropOffLocation: item.dropOffLocation,
    });
    this.editedRowIndex = index;
    this.calculateTotalPassengerCharges();
  }

  deleteFieldSet(index: number) {
    this.expenseFields.splice(index, 1);
    this.tripScheduleForm.removeControl('field' + index);

    // Update the remaining field names to maintain form control integrity
    // this.updateFormControls();
  }

  // updateFormControls() {
  //   this.tripScheduleForm = this.fb.group({});
  //   this.expenseFields.forEach((field, index) => {
  //     this.tripScheduleForm.addControl('field' + index, new FormControl('', Validators.required));
  //   });
  // }

  // updatePassengerItem() {
  //   let data = {
  //     passenegerName: this.tripScheduleForm.value.passenegerName,
  //     charges: this.tripScheduleForm.value.charges,
  //     pickUpLocation: this.tripScheduleForm.value.pickUpLocation,
  //     dropOffLocation: this.tripScheduleForm.value.dropOffLocation,
  //   }
  //  if (this.editedRowIndex !== null) {
  //     this.passengerDetails[this.editedRowIndex] = data;
  //    // this.form.reset();
  //     this.editedRowIndex = null;
  //   }
  //   this.isEdit = false;
  //   this.tripScheduleForm.patchValue({
  //     passenegerName: null,
  //     charges: 0,
  //     pickUpLocation:null,
  //     dropOffLocation: null
  //   });
  //   this.calculateTotalPassengerCharges();
  // }
  // deletePassengerItem(item: any) {
  //   const index = this.passengerDetails.indexOf(item);
  //   if (index !== -1) {
  //     this.passengerDetails.splice(index, 1);
  //   }
  //   this.calculateTotalPassengerCharges();
  // }
  // editCargoItem(item: any, index: any) {
  //   this.isCargoEdit = true;
  //   this.isCargo = true;
  //   this.tripScheduleForm.patchValue({
  //     consignorName:item.consignorName,
  //     consignorContactNo: item.consignorContactNo,
  //     consigneeName: item.consigneeName,
  //     consigneeContactNo:item.consigneeContactNo,
  //     cargoDescription: item.cargoDescription,
  //     weight: item.weight,
  //     cargoDropOffLocation: item.cargoDropOffLocation,
  //     cargoPickUpLocation:item.cargoPickUpLocation,
  //     cargoCharges: item.cargoCharges
  //   });
  //   this.editedCargoRowIndex = index;
  //   this.calculateTotalCargoCharges();
  // }

  // deleteCargoItem(item:any) {
  //   const index = this.cargoDetails.indexOf(item);
  //   if (index !== -1) {
  //     this.cargoDetails.splice(index, 1);
  //   }
  //   this.calculateTotalCargoCharges();
  // }

  // updateCargoItem() {
  //   let data = {
  //     consignorName: this.tripScheduleForm.value.consignorName,
  //     consignorContactNo: this.tripScheduleForm.value.consignorContactNo,
  //     consigneeName: this.tripScheduleForm.value.consigneeName,
  //     consigneeContactNo:this.tripScheduleForm.value.consigneeContactNo,
  //     cargoDescription: this.tripScheduleForm.value.cargoDescription,
  //     weight: this.tripScheduleForm.value.weight,
  //     cargoDropOffLocation: this.tripScheduleForm.value.cargoDropOffLocation,
  //     cargoPickUpLocation:this.tripScheduleForm.value.cargoPickUpLocation,
  //     cargoCharges: this.tripScheduleForm.value.cargoCharges
  //   };
  //  if (this.editedCargoRowIndex !== null) {
  //     this.cargoDetails[this.editedCargoRowIndex] = data;
  //     this.editedCargoRowIndex = null;
  //   }
  //   this.isCargoEdit = false;
  //   this.tripScheduleForm.patchValue({
  //     consignorName: [null],
  //     consignorContactNo: [],
  //     consigneeName:[null],
  //     consigneeContactNo:[],
  //     cargoDescription: [null],
  //     weight: [null],
  //     cargoPickUpLocation: [null],
  //     cargoDropOffLocation: [null],
  //     cargoCharges:[0]
  //   });
  //   this.calculateTotalCargoCharges();
  // }

  disableAllControls(): void {
    Object.keys(this.tripScheduleForm.controls).forEach(controlName => {
      const control = this.tripScheduleForm.get(controlName);
      if (control) {
        control.disable();
      }
    });
  }

  calculateTotalTripEarning() {
    let totalValue = 0;
    if (this.tripScheduleForm.get('detailTypes')?.value == "Passenger") {
      totalValue = this.passengerDetailDataSource.data.reduce((acc, passenger) => acc + passenger.charges, 0);
    } else {
      totalValue = this.cargoDetailDataSource.data.reduce((acc, cargo) => acc + cargo.cargoCharges, 0);
    }
    // if (!this.tripScheduleForm.get('expectedEarning')?.touched) {
    this.tripScheduleForm.get('expectedEarning')?.patchValue(totalValue);
    // }
  }

  calculateTotalTripExpense() {
  }

  //#region Popup
  displayedColumnsForPassenger: string[] = ['passenegerName', 'contactNo', 'emailId', 'pickUpLocation', 'dropOffLocation', 'charges', 'actions'];
  // displayedColumnsForCargo: string[] = ['consignorName', 'consignorContactNo', 'consigneeName', 'consigneeContactNo', 'cargoDescription', 'weight', 'cargoPickUpLocation', 'cargoDropOffLocation', 'cargoCharges', 'actions'];
  displayedColumnsForCargo: string[] = ['consignorName', 'consignorContactNo', 'consigneeName', 'consigneeContactNo', 'cargoDescription', 'cargoPickUpLocation', 'cargoDropOffLocation', 'cargoWeight', 'cargoCharges', 'actions'];

  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'Passeneger Name',
      header: 'passenegerName',
      cell: (element: any) => `${element.passenegerName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'contactNo',
      header: 'Contact No',
      cell: (element: any) => `${element.contactNo}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'emailId',
      header: 'Email Id',
      cell: (element: any) => `${element.emailId}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'Passeneger Name',
      header: 'consignorName',
      cell: (element: any) => `${element.consignorName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'contactNo',
    //   header: 'Contact No',
    //   cell: (element: any) => `${element.contactNo}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    // {
    //   columnDef: 'emailId',
    //   header: 'Email Id',
    //   cell: (element: any) => `${element.emailId}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    // {
    //   columnDef: 'makeListId',
    //   header: 'Make',
    //   cell: (element: any) => `${element.makeListId}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    // {
    //   columnDef: 'modelListId',
    //   header: 'Model',
    //   cell: (element: any) => `${element.modelListId}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    // {
    //   columnDef: 'yearOfManufacture',
    //   header: 'Year of Manufacture',
    //   cell: (element: any) => `${element.yearOfManufacture}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },

  ];

  openPassengerAddEditPopup(passengerData: PassengerDataModel | undefined, index: number | undefined) {

    // if passenger information not available then add new one - start
    if (!passengerData) {
      passengerData = {
        charges: 0,
        contactNo: '',
        dropOffLocation: '',
        emailId: '',
        passenegerName: '',
        pickUpLocation: ''
      }
    }
    // if passenger information not available then add new one - end

    let enterAnimationDuration: string = '225ms';
    let exitAnimationDuration: string = '225ms';
    // Open the popup when a row is double-clicked
    const dialogRef = this.dialog.open(AddPassengerFormComponent, {
      width: '600px',
      enterAnimationDuration,
      exitAnimationDuration,
      data: {
        data: passengerData,
        tripData: this.tripScheduleForm.value
      }
    });

    // Example: Handle data returned from the popup
    dialogRef.afterClosed().subscribe((returnedPassengerData: PassengerDataModel) => {
      if (returnedPassengerData) {
        if (index != undefined) {
          // Update the existing passenger data in the FormArray
          this.passengerDetails.at(index).patchValue(returnedPassengerData);
        } else {
          // Add new passenger data to the FormArray
          this.passengerDetails.push(this.createPassengerFormGroup(returnedPassengerData));
        }
        // Update the data source
        this.updatePassengerDataSource();
      }
    });
  }

  openCargoAddEditPopup(cargoData: CargoDataModel | undefined, index: number | undefined) {

    // if cargo information not available then create new one - start
    if (!cargoData) {
      cargoData = {
        cargoCharges: 0,
        cargoDescription: '',
        cargoDropOffLocation: '',
        cargoPickUpLocation: '',
        consigneeContactNo: '',
        consigneeName: '',
        consignorContactNo: '',
        consignorName: '',
        weight: 0
      }
    }
    // if cargo information not available then create new one - end

    let enterAnimationDuration: string = '225ms';
    let exitAnimationDuration: string = '225ms';
    // Open the popup when a row is double-clicked
    const dialogRef = this.dialog.open(AddCargoFormComponent, {
      width: '600px',
      enterAnimationDuration,
      exitAnimationDuration,
      data: {
        cargoData: cargoData,
        tripData: this.tripScheduleForm.value,
        vtm: this.selectedVehicleTypeMaster
      }

    });

    // Example: Handle data returned from the popup
    dialogRef.afterClosed().subscribe((returnedCargoData: CargoDataModel) => {
      if (returnedCargoData) {
        console.log("result", returnedCargoData);
        if (index !== undefined) {
          // Update the existing cargo data in the FormArray


          this.cargoDetails.at(index).patchValue(returnedCargoData);
        } else {

          // Add new cargo data to the FormArray
          this.cargoDetails.push(this.createCargoFormGroup(returnedCargoData));
        }
        // Update the data source
        this.updateCargoDataSource();
      }
    });
  }

  deleteCargo(index: number): void {
    console.log("index", index);

    this.cargoDetails.removeAt(index);
    this.updateCargoDataSource();
  }

  deletePassenger(index: number): void {
    this.passengerDetails.removeAt(index);
    this.updatePassengerDataSource();
  }

  //get total charges for passenger
  getTotalCharges(): number {
    // this.calculateTotalTripEarning();
    return this.passengerDetailDataSource.data.reduce((acc, passenger) => acc + passenger.charges, 0);
  }

  //get total charges for cargo
  getTotalCargoCharges(): number {
    // this.calculateTotalTripEarning();
    return this.cargoDetailDataSource.data.reduce((acc, cargo) => acc + cargo.cargoCharges, 0);

  }

  openAddExpenseCategoryPopup() {

    let enterAnimationDuration: string = '225ms';
    let exitAnimationDuration: string = '225ms';
    // Open the popup when a row is double-clicked
    const dialogRef = this.dialog.open(AddExpenseCategoryComponent, {
      width: '600px',
      enterAnimationDuration,
      exitAnimationDuration,
    });

    // Example: Handle data returned from the popup
    dialogRef.afterClosed().subscribe((expenseCategory: string | undefined) => {
      if (expenseCategory) {
        this.expenseCategories.push(expenseCategory);
      }
    });
  }

  // Function to create a FormGroup for a passenger
  createPassengerFormGroup(passengerData: PassengerDataModel): FormGroup {
    return this.fb.group({
      charges: [passengerData?.charges],
      contactNo: [passengerData?.contactNo],
      dropOffLocation: [passengerData?.dropOffLocation],
      emailId: [passengerData?.emailId],
      passenegerName: [passengerData?.passenegerName],
      pickUpLocation: [passengerData?.pickUpLocation]
    });
  }


  // Function to update the data source from the FormArray
  updatePassengerDataSource() {
    this.passengerDetailDataSource.data = this.passengerDetails.value;
    this.sortData();
    this.calculateTotalTripEarning();
  }

  sortData() {
    this.passengerDetailDataSource.data = this.passengerDetailDataSource.data.sort((a, b) => a.passenegerName.localeCompare(b.passenegerName));
    this.passengerDetailDataSource._updateChangeSubscription();
  }
  // Function to create a FormGroup for cargo data
  createCargoFormGroup(cargoData: CargoDataModel): FormGroup {
    return this.fb.group({
      cargoCharges: [cargoData?.cargoCharges],
      cargoDescription: [cargoData?.cargoDescription],
      cargoDropOffLocation: [cargoData?.cargoDropOffLocation],
      cargoPickUpLocation: [cargoData?.cargoPickUpLocation],
      consigneeContactNo: [cargoData?.consigneeContactNo],
      consigneeName: [cargoData?.consigneeName],
      consignorContactNo: [cargoData?.consignorContactNo],
      consignorName: [cargoData?.consignorName],
      weight: [cargoData?.weight]
    });
  }

  // Function to update the data source from the FormArray
  updateCargoDataSource() {
    this.cargoDetailDataSource.data = this.cargoDetails.value;
    this.sortCargoData();
    this.calculateTotalTripEarning();
  }

  sortCargoData() {
    this.cargoDetailDataSource.data = this.cargoDetailDataSource.data.sort((a, b) => a.consignorName.localeCompare(b.consignorName));
    this.cargoDetailDataSource._updateChangeSubscription();
  }
  openTripPopup(): void {
    const dialogRef = this.dialog.open(TripSelectionDialogComponent, {
      width: '900px',
      data: {

      }
    });

    dialogRef.afterClosed().subscribe((selectedTrip) => {
      if (selectedTrip) {
        const stopsArray = this.routeDetails
          .get('stops') as FormArray;

        // Clear the existing stops
        while (stopsArray.length) {
          stopsArray.removeAt(0);
        }
        this.tsService.getTripSchedulById(selectedTrip.id).subscribe((tripScheduleInfo) => {
          if (tripScheduleInfo) {
            let tripScheduleData: TripSchedule = <TripSchedule>tripScheduleInfo;
            this.tripScheduleForm.get('routeDetails')!.patchValue({
              origin: tripScheduleData.routeDetails.origin,
              destination: tripScheduleData.routeDetails.destination,
              // stops: tripScheduleData.routeDetails.stops,
              distance: tripScheduleData.routeDetails.distance,
              duration: tripScheduleData.routeDetails.duration
            });
            tripScheduleData.routeDetails.stops.forEach(stop => {
              stopsArray.push(new FormControl(stop));
            });
            // this.selectedVehicle = this.vehicleList.find((x: { id: any; }) => x.id == tripScheduleData.vehicleId)
            this.tripScheduleForm.patchValue({
              tripId: this.tripScheduleForm.value.tripId,
              title: tripScheduleData.title,
              // vehicleId: tripScheduleData.vehicleId,
              // driverId: tripScheduleData.driverId,
              // // startDate: (tripScheduleData.startDate as any).toDate(),
              // endDate: (tripScheduleData.endDate as any).toDate(),
              // // startTime: moment((tripScheduleData.startDate as any).toDate()).format("HH:mm"),
              // endTime: moment((tripScheduleData.endDate as any).toDate()).format("HH:mm"),
              // notes: tripScheduleData.notes,
              detailTypes: tripScheduleData.cargoDetails.length > 0 ? 'Cargo' : 'Passenger',
              // totalTripExpense: tripScheduleData.totalTripExpense,
              // expectedEarning: tripScheduleData.expectedEarning,
              // fuelEntryId: tripScheduleData.fuelEntryId
            });

            this.setFormArray('dayFrequency', tripScheduleData.scheduleInformation.dayFrequency, item => this.fb.control(item));
            this.setFormArray('dateFrequency', tripScheduleData.scheduleInformation.dateFrequency, item => this.fb.control(item));
            this.setFormArray('monthlyFrequency', tripScheduleData.scheduleInformation.monthlyFrequency, item => this.fb.control(item));
            this.setFormArray('expenseFieldDetails', tripScheduleData.expenseFieldDetails, this.createExpenseFieldFormGroup.bind(this));

            this.tripScheduleForm.get('scheduleInformation')!.patchValue({
              frequencyType: tripScheduleData.scheduleInformation.frequencyType,
              preTipReminder: tripScheduleData.scheduleInformation.preTipReminder,
              arrivalReminder: tripScheduleData.scheduleInformation.arrivalReminder
            });
            // this.tripScheduleForm.get('fixedExpense')!.patchValue({
            //   fuelCost: tripScheduleData.fixedExpense?.fuelCost,
            //   tollCharge: tripScheduleData.fixedExpense?.tollCharge,
            //   driverSalary: tripScheduleData.fixedExpense?.driverSalary,
            // });
            this.isDataLoaded = true;
            // this.fuelEntryId = tripScheduleData.fuelEntryId;
            if (tripScheduleData.fuelEntryId) {
              this.isFuelEntryDone = true;
            }
            this.cd.detectChanges();
            if (this.vmsMapComponent) {
              this.vmsMapComponent.clearMarkersAndRoute();
              this.vmsMapComponent.ngOnInit();
            }
          }
        });
      }
    });
  }
  openRoutePopup(): void {
    const dialogRef = this.dialog.open(RouteSelectionDialogComponent, {
      width: '900px',
      data: {

      }
    });

    dialogRef.afterClosed().subscribe((selectedRoute) => {
      if (selectedRoute) {
        const stopsArray = this.routeDetails
          .get('stops') as FormArray;

        // Clear the existing stops
        while (stopsArray.length) {
          stopsArray.removeAt(0);
        }

        console.log("selectedRoute", selectedRoute)
        // this.tsService.getRouteById(selectedRoute.id).subscribe((tripScheduleInfo) => {


        if (selectedRoute) {
          this.tripScheduleForm.get('routeDetails')!.patchValue({
            origin: selectedRoute['origin'],
            destination: selectedRoute['destination'],
            distance: selectedRoute['distance'],
            duration: selectedRoute['duration']
          });
          selectedRoute['stops'].forEach((stop: any) => {
            stopsArray.push(new FormControl(stop));
          });

          this.isDataLoaded = true;
          this.cd.detectChanges();
          if (this.vmsMapComponent) {
            this.vmsMapComponent.clearMarkersAndRoute();
            this.vmsMapComponent.ngOnInit();
          }
        }


        // });
      }
    });
  }

  //Open Fuel Entry Form on Add Fuel Entry 
  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      title: 'entry',
      tripformType: 'vehicle',
      fuelType: this.fuelType,
      vehicleInfo: this.selectedVehicle,
      driverInfo: this.tempDriverList.find(
        (x: any) => x.name === this.tripScheduleForm.get('driverId')?.value),
      formType: 'vehicle',
      addType: 'tripSchedule',
      entryType: 'fuelEntry'
    };
    console.log('data', dialogConfig.data);
    const dialogRef = this.dialog.open(FuelEntryFormComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`FuelEntry Dialog result: Fuel Entry Added with id ${result}`);
      if (result) {
        console.log("docId", result)
        this.fuelEntryId = result;
        this.tripScheduleForm.patchValue({ fuelEntryId: result });
        this.fuelEntryService
          .getFuelEntry(this.fuelEntryId)
          .then(async (scm: DocumentData | null) => {
            if (!scm) {
              this.toasterService.error('Fuel entry not found');
              return;
            }
            else {
              let itemList = scm['itemList'];
              let TotalFuelCost = this.calculateFuelCost(itemList);
              console.group(TotalFuelCost, "TotalFuelCost")
              this.tripScheduleForm.get('fixedExpense')!.patchValue({
                fuelCost: TotalFuelCost
              });
              if (this.fuelEntryId) {
                this.isFuelEntryDone = true;
              }

            }
          });

      }

    });
  }


  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      id: this.fuelEntryId,
      title: 'entry',
      fuelType: this.fuelType,
      vehicleInfo: this.selectedVehicle,
      driverInfo: this.tempDriverList.find(
        (x: any) => x.id === this.tripScheduleForm.get('driverId')?.value),
      formType: 'vehicle',
      addType: 'tripSchedule',
      tripformType: 'vehicle',
    };

    const dialogRef = this.dialog.open(FuelEntryFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`FuelEntryFormComponent Dialog result: ${result}`);
      this.tripScheduleForm.patchValue({ fuelEntryId: this.fuelEntryId });
      this.fuelEntryService
        .getFuelEntry(this.fuelEntryId)
        .then(async (scm: DocumentData | null) => {
          if (!scm) {
            this.toasterService.error('Fuel entry not found');
            return;
          }
          else {
            let itemList = scm['itemList'];
            // console.log(itemList);

            let TotalFuelCost = this.calculateFuelCost(itemList);
            console.group(TotalFuelCost, "TotalFuelCost")
            this.tripScheduleForm.get('fixedExpense')!.patchValue({
              fuelCost: TotalFuelCost
            });
            if (this.fuelEntryId) {
              this.isFuelEntryDone = true;
            }

          }
        });
    });
  }
  //calculate fuelCost
  calculateFuelCost(itemList: any) {
    let TotalFuelCost = 0;
    itemList.forEach((item: any) => {
      if (item.fuelAmount) {
        TotalFuelCost += item.fuelAmount;
      }
    })
    return TotalFuelCost;
  }



  setEndDateValidation() {
    const endDateControl = this.tripScheduleForm.get('endDate');
    const endTimeControl = this.tripScheduleForm.get('endTime');
    if (this.tripType === "tripPlanned") {
      endDateControl?.setValidators([Validators.required]);
      endTimeControl?.setValidators([Validators.required]);
    } else {
      console.log("before", endDateControl?.validator)
      endDateControl?.clearValidators();
      console.log(endDateControl?.validator)
      console.log("after", endDateControl?.validator)
      endTimeControl?.clearValidators();
    }
    endDateControl?.updateValueAndValidity();
    endTimeControl?.updateValueAndValidity();
  }
  getValueById(id: any, type: string) {
    let value = "";
    if (type === 'vehicleMake') {
      value = this.vehicleMake.find((vehicleMake: any) => vehicleMake.id === id)?.value;
    }
    else if (type === 'vehicleModel') {
      value = this.vehicleModel.find((vehicleModel: any) => vehicleModel.id === id)?.value;
    }
    return value;
  }

  truncateTitle(title: string, maxLength: number = 25) {
    // console.log("title", title);
    return title?.length > maxLength ? title?.substring(0, maxLength) + '...' : title;
  }

  getTotalKm() {

    let totalRunningKm = 0;
    let tripStartOdometerReading = this.tripScheduleForm.get('tripStartOdometerReading')?.value;
    let tripEndOdometerReading = this.tripScheduleForm.get('tripEndOdometerReading')?.value;
    if (this.tripType === 'tripActual') {
      totalRunningKm = tripStartOdometerReading;
    }
    else if (this.tripType === 'tripCompleted') {
      totalRunningKm = tripEndOdometerReading - tripStartOdometerReading;
    }
    return totalRunningKm;
  }

  getOdometerLable(): boolean {
    let required: boolean = false;
    if (this.tripType === 'tripActual') {
      required = true;
    }
    return required;
  }
  getOptionId(data: any) {
    console.log("vehicleCategoryId", data);
  }

  checkInvalidCategory(value: any, data: any) {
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




  
  // generateAccessCode(event: MatCheckboxChange) {
  //   if (event.checked === true) {

  //     this.tripScheduleForm.controls['isGeneratedAccessCode'].setValue(event.checked);

  //   } else {
  //     this.accessCode = null;
  //     this.tripScheduleForm.controls['isGeneratedAccessCode'].setValue(false);
  //   }
  // }

  generateAccessCode() {
    //show confirmation dialog
    const enterAnimationDuration = '225ms';
    const exitAnimationDuration = '225ms';
    const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '350px',
      enterAnimationDuration,
      exitAnimationDuration,
      data: {
        title: 'Generate Access Code?',
        message: `Do you want to generate access code ${this.tripScheduleForm.value.title}?`,
        confirmButtonText: 'Yes',
        cancelButtonText: 'NO',
      },
    });
    consfirmDialogRef.afterClosed().subscribe(async result => {
      console.log("result", result);

      if (result) { 
        this.tripScheduleForm.controls['accessCode'].setValue(this.accessCode);
        //this.tripScheduleForm.controls['accessCode'].setValue(this.accessCode); 
        this.tripScheduleForm.controls['isGeneratedAccessCode'].setValue(true); 
      }   else{
        this.tripScheduleForm.controls['accessCode'].setValue(null); 
        this.tripScheduleForm.controls['isGeneratedAccessCode'].setValue(false); 
      }    
    });
  }  

  unlinkedDevice(){ 
   
      //show confirmation dialog
      const enterAnimationDuration = '225ms';
      const exitAnimationDuration = '225ms';
      const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
        width: '350px',
        enterAnimationDuration,
        exitAnimationDuration,
        data: {
          title: 'Unmapped Device?',
          message: `Do you want to unmapped device for ${this.tripScheduleForm.value.title}?`,
          confirmButtonText: 'Yes',
          cancelButtonText: 'NO',
        },
      });
      consfirmDialogRef.afterClosed().subscribe(async result => {
        console.log("result", result);

        if (result) {
          let isUnmapedDeviceId=result;      
          let accessCodeId= this.tripScheduleForm.controls['accessCodeId']?.value??null;
          if(isUnmapedDeviceId===true && accessCodeId!=null){
            await this.backendService.updateSpecificKey('accessCode',accessCodeId,{deviceId:null}).then((res:any) => {
             if(res){
              this.deviceId=null;
              this.toasterService.success('Unlinked device successfully');
             
             }else{
              this.toasterService.success('Failed to unlikned  device');
             }
             
            })        
            }
  
        }       
      });
    }  
  //#endregion
}
