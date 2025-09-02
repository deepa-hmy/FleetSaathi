import { DataSource, SelectionModel } from '@angular/cdk/collections';
import { ScrollStrategy, ScrollStrategyOptions } from '@angular/cdk/overlay';
import { DOCUMENT } from '@angular/common';
import { AfterViewInit, Component, OnInit, Inject, ElementRef, ViewChild, ChangeDetectionStrategy, ChangeDetectorRef, } from '@angular/core';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA, MatDialogConfig } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { EmployeeMasterService } from '../employee-master/employee-master.service';
import { VehicleRegisterService } from '../vehicle-register/vehicle-register.service';
import { MatCheckboxChange } from '@angular/material/checkbox';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { VehicleUserAssociationService } from './vehicle-user-association.service';
import { check } from 'prettier';
import { VehicleUserAssociation } from 'src/app/shared/interfaces/vehicle-user-association';
import { DocumentData, documentId } from '@angular/fire/firestore';
import { VehicleTypeMasterService } from '../vehicle-type-master/vehicle-type-master.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { LocationMaster } from 'src/app/shared/interfaces/location-master';
import { LocationMasterService } from '../location-master/location-master.service';
import { filter } from 'lodash';
import { firstValueFrom, take } from 'rxjs';
import { AuthService } from 'src/app/shared/services/auth.service';
import { AutorazationService } from '../authorization/autorazation.service';
import { CommonComponent } from 'src/app/shared/components/common/common.component';
import { BackendService } from 'src/app/shared/services/backend.service';



export interface PeriodicElement {
  uid: string;
  id: string;
  VehicleID: string;
  UserID: string;


}



const ELEMENT_DATA: PeriodicElement[] = [

];


@Component({
  selector: 'app-vehicle-user-association',
  templateUrl: './vehicle-user-association.component.html',
  styleUrls: ['./vehicle-user-association.component.scss']
})
export class VehicleUserAssociationComponent implements OnInit, AfterViewInit {
  scrollStrategy: ScrollStrategy;
  gridApi: any;
  selectedRole: string = 'employee';
  selectedVehOrLoc: string = 'vehicle';
  selectedRoleEmp: string = 'employ';
  locationMaster: LocationMaster[];
  locationName: any;
  filterLocationsData: DocumentData[];
  filterEmpDriverData: DocumentData[];
  empDesignation: DocumentData[];
  userType: string;
  check(e: Event) {
    e.preventDefault();
    e.stopPropagation();
  }


  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }
  drop1(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns1,
      event.previousIndex,
      event.currentIndex
    );
  }

  drop2(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedLocationColumns,
      event.previousIndex,
      event.currentIndex
    );
  }
  showLoader = false;
  vehicledataSource = new MatTableDataSource<VehicleMaster>();
  filterLocationsDataSource = new MatTableDataSource<any>();
  empdataSource = new MatTableDataSource<EmployeeMaster>();
  driverDataSource = new MatTableDataSource<EmployeeMaster>();
  vehicleOriginalData: VehicleMaster[] = [];
  empOriginalData: EmployeeMaster[] = [];
  locationOriginalData: any = [];
  vehicleSelected: any = [];
  vehSelected: any = [];
  locationSelected: any = [];
  userSelected: any = [];
  userCheckSelected: any = [];
  vehiclesToDelete: any = [];
  empSelected: any = [];
  tempListData: any = [];
  vehicleList: any = [];
  empList: any = [];
  driverOrginalData: any = [];
  isdisabled = false;
  ischecked: boolean;
  isselect: boolean;
  UserList: any = [];
  UserList1: any = [];
  VehicleList1: any[];
  VehicleList: any[];
  VehLocationList: any[];
  VehLocationList1: any[];
  filterVechileIdData: any[];
  userName: any[];
  vehicleNo: any[];
  selectedrow: string;
  selectedrow1: string;
  selectedrow2: string;
  category: any;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  // @ViewChild(MatSort) sort: MatSort;
  // @ViewChild(MatSort) sortemp:MatSort;
  @ViewChild('dataTable', { read: MatSort, static: true }) sort1: MatSort;
  @ViewChild('empdatatable', { read: MatSort, static: true }) sort2: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) vehicletable: ElementRef;
  @ViewChild('empdatatable', { read: ElementRef }) emptable: ElementRef;
  @ViewChild('VehicleID') VehicleID: ElementRef;
  @ViewChild('UserID') UserID: ElementRef;
  vehicleUserassociationForm: FormGroup;
  formControl = new FormControl(['angular']);
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  searchValue = '';
  action: any;
  categoryList: any;
  selectedEmp: any;
  selectedVehicleNo: any;
  locationControl = new FormControl();
  employControl = new FormControl();
  @ViewChild('autoInput1') autoInput1: ElementRef;
  constructor(
    public dialog: MatDialog,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    // public createFormDialogRef: MatDialogRef<>,
    public vehicleService: VehicleRegisterService,
    public backendService: BackendService,
    public employeeMasterService: EmployeeMasterService,
    public vehicleUserAssociationService: VehicleUserAssociationService,
    public vtmService: VehicleTypeMasterService,
    private fb: FormBuilder,
    private authService: AutorazationService,
    private locationMasterService: LocationMasterService,
    @Inject(DOCUMENT) private document: Document,
    private toasterService: ToasterService,
    private cdr: ChangeDetectorRef,
    //  @Inject(MAT_DIALOG_DATA) public data: any

  ) {
    this.scrollStrategy = this.scrollStrategyOptions.noop();
    this.vehicleUserassociationForm = this.fb.group({
      VehicleID: [null, Validators.compose([Validators.required])],
      locationId: [null, Validators.compose([Validators.required])],
      UserID: [null, Validators.compose([Validators.required])]
    })

    this.locationMasterService.getAllLocationMaster("Active").subscribe(data => {
      console.log("LocaitonMasterData", data);
      this.locationMaster = data as LocationMaster[];
      this.filterLocationsData = data;
      this.locationOriginalData = this.filterLocationsData;
      this.filterLocationsDataSource.data = this.filterLocationsData;
    });

  }
  displayedColumns: string[] = [
    //'select'  ,
    // 'vehicleImg',
    'numberPlate',
    'location'
    // 'category'

  ];

  displayedColumns1: string[] = [
    // 'select1',
    // 'profileImg',
    'name',
    'information',
    'designation'
  ];

  displayedLocationColumns: string[] = [
    'select2',
    'location',
    'type',
  ];

  vehicleselection = new SelectionModel<any>(true, []);
  empselection = new SelectionModel<any>(true, []);
  locatoinselection = new SelectionModel<any>(true, []);

  async ngAfterViewInit() {


    this.vehicledataSource.sort = this.sort1;
    this.empdataSource.sort = this.sort2;
    this.getAllVMData();
    this.authService.getAllEmployeeMaster().subscribe((data: any) => {
      console.log("getAllEmployeeMaster", data);
      // const typedData = data.filter((x: any) => {
      //   return x['type'] === 'employee' && x['uid'] !== "" && x['uid'] !== null;
      // });
      const typedData = data.filter((x: any) => {
        return x['uid'] !== "" && x['uid'] !== null && x['type'] === 'employee';
      });

      const driverData = data.filter((x: any) => {
        return x['uid'] !== "" && x['uid'] !== null && x['type'] === 'driver';
      })
      // deep clone 
      this.driverOrginalData = JSON.parse(JSON.stringify(driverData));
      this.driverDataSource.data = driverData;
      console.log("typedData", typedData);
      this.empOriginalData = JSON.parse(JSON.stringify(typedData));
      this.empdataSource.data = typedData as EmployeeMaster[];
      this.filterEmpDriverData = this.empOriginalData;
      // console.log("EMP",this.empOriginalData);
    });

  }
  async ngOnInit() {
    this.empDesignation = await firstValueFrom(this.employeeMasterService.getEmployeeDesignation())
    console.log("empDesignation", this.empDesignation);
    //get vehicltypeMaster
    this.categoryList = await firstValueFrom(this.vtmService.getAllVehicleTypeMaster())
  }

  getAllVMData() {
    this.backendService.getAllVehicleMasterOfLoggedInUser("Active").subscribe(data => {
      console.log("getAllVehicleMaster", data);
      this.vehicleOriginalData = data as VehicleMaster[];
      this.vehicledataSource.data = data as VehicleMaster[];
    });
  }

  getCategory(id: string) {
    console.log("this.categoryList", this.categoryList);
    this.category = (this.categoryList.filter(
      (x: any) =>
        x.id.includes(id)
    )).map((item: any) => {
      return item.category

    });
    //  console.log(this.category);
    return this.category;

  }



  onOptionSelected(event: any, controlName: string) {
    const tempValue = event.option.value;
    console.log("tempVale", tempValue);

    let filterLocationData = this.vehicleOriginalData.filter((item: any) => item['locationId'] == tempValue)
    this.vehicledataSource.data = filterLocationData as VehicleMaster[];

    let filterLocationValue = this.locationMaster.filter((item: any) => item.id == tempValue)
    console.log("filterLocationValue", filterLocationValue[0]?.locationName);
    this.locationControl.setValue(filterLocationValue[0]?.locationName)
  }


  onOptionSelectedEmp(event: any) {
    const tempValue = event.option.value;
    console.log("tempVale", tempValue);

    if(this.selectedRoleEmp == 'employ'){
      let filterLocationData = this.empOriginalData.filter((item: any) => item['id'] == tempValue)
      this.empdataSource.data = filterLocationData;
  
      let filterEmpValue = this.empOriginalData.filter((item: any) => item.id == tempValue)
      console.log("filterEmpValue", filterEmpValue[0]?.name);
      this.employControl.setValue(filterEmpValue[0]?.name)
    }
    else{
      let filterLocationData = this.driverOrginalData.filter((item: any) => item['id'] == tempValue)
      this.driverDataSource.data = filterLocationData;
  
      let filterEmpValue = this.driverOrginalData.filter((item: any) => item.id == tempValue)
      console.log("filterEmpValue", filterEmpValue[0]?.name);
      this.employControl.setValue(filterEmpValue[0]?.name)
    }

  }

  getIdToName(id: any, type: string) {
    if (type == 'locationName') {
      let filterData = this.locationMaster.filter(item => item.id == id);
      return filterData[0]?.locationName;
    }
    else {
      // let filterData = this.empDesignation.filter(item => item['id'] == id);
      // return filterData[0]?.['value'];
      if (this.empDesignation) {
        let filterData = this.empDesignation.filter(item => item['id'] == id);
        return filterData[0]?.['value'];
      }
    }
  }

  filterLocations(event: any) {
    let tempValue = (event.target.value).toLowerCase();
    console.log("tempValue", tempValue);
    if (tempValue == null || tempValue == '') {
      this.vehicledataSource.data = this.vehicleOriginalData;
    }
    this.locationMasterService.locationMaster$.subscribe((data: any) => {
      this.filterLocationsData = data.filter((item: any) =>
        item['locationName'].toLowerCase().includes(tempValue)
      );
      console.log("this.filterLocationsData", this.filterLocationsData);
    })
    // const filterValue = this.locationName.toLowerCase();
    // this.filteredLocations = this.locations.filter(location =>
    //   location.toLowerCase().includes(filterValue)
    // );
  }

  filterEmployDriver(event: any) {
    let tempValue = (event.target.value).toLowerCase();
    console.log("tempValue", tempValue);
    if (this.selectedRoleEmp == 'employ') {
      if (tempValue == null || tempValue == '') {
        this.empdataSource.data = this.empOriginalData;
      }
      this.filterEmpDriverData = this.empOriginalData.filter((item: any) =>
        item['name'].toLowerCase().includes(tempValue)
      );
      console.log("this.filterEmpDriverData", this.filterEmpDriverData);
    }
    else {
      if (tempValue == null || tempValue == '') {
        this.driverDataSource.data = this.driverOrginalData;
      }
      this.filterEmpDriverData = this.driverOrginalData.filter((item: any) =>
        item['name'].toLowerCase().includes(tempValue)
      );
      console.log("this.filterEmpDriverData", this.filterEmpDriverData);
    }
  }

  onEmpCheckChange(){
    this.employControl.setValue(null);
    if(this.selectedRoleEmp == 'employ'){
      this.empdataSource.data = this.empOriginalData;
      this.filterEmpDriverData = this.empOriginalData;
    }
    else{
      this.driverDataSource.data = this.driverOrginalData;
      this.filterEmpDriverData = this.driverOrginalData;
    }
  }

  selectAllText() {
    if (this.autoInput1) {
      this.autoInput1.nativeElement.select();
    }
  }

  async onSave() {
    await this.addToItemList();
    // console.log("inside addToItemList");
    // console.log("this?.vehicleSelected", this?.vehicleSelected);
    // console.log("this?.vehiclesToDelete", this?.vehiclesToDelete);
    // console.log("this?.filterVechileIdData", this.filterVechileIdData);

  }


  // oncheckChanged
  // onVehicleCheckChanged(row: PeriodicElement, event: any) {
  //   // this.vehicleSelected = [];
  //   console.log("onVehicleCheckChanged.......",row);

  //   this.showLoader = true;
  //   console.log("vehicleselection", this.vehicleselection);
  //   this.vehicleselection.toggle(row);
  //   console.log("vehicleselection toggle", this.vehicleselection);
  //   if (event.checked === true) {
  //     this.vehicleSelected = this.vehicleSelected.filter(
  //       (item: any) => item.id !== row.id
  //     );
  //     console.log("vehicleSelected", this.vehicleSelected);
  //     // console.log(row);
  //     this.vehicleSelected.push(row.id);
  //     console.log("vehicleSelected push", this.vehicleSelected);
  //     this.action = 'Add';
  //     // this.addToItemList();

  //     if (!this.vehicleSelected.includes(row.id)) {
  //       this.vehicleSelected.push(row.id);
  //     }
  //   }
  //   else if (event.checked === false) {
  //     this.action = 'Delete';
  //     this.vehicleSelected = this.vehicleSelected.filter(
  //       (item: any) => item.id !== row.id
  //     );

  //     this.vehicleSelected.splice(this.vehicleSelected.indexOf(row.id), 1);
  //     console.log("vehicleSelected splice", this.vehicleSelected);
  //     //get uncheck userId
  //     const UserID = this.empSelected.toString();
  //     console.log("empSelected", UserID);

  //     //get uncheck vehicleNo
  //     this.vehicleNo = (this.vehicleOriginalData.filter(
  //       (x: any) =>
  //         x.id.includes(row.id)
  //     )).map((item: any) => {
  //       return item.numberPlate
  //     });
  //     console.log("vehicleNo", this.vehicleNo);
  //     // get uncheck userName 
  //     this.userName = (this.empOriginalData.filter(
  //       (x: any) =>
  //         x.uid.includes(UserID)
  //     )).map((item: any) => {
  //       return item.name
  //     });
  //     console.log("userName", this.userName);
  //     console.log("getVehicleUserForUserIDAndVehicleID params", row.id, UserID);
  //     this.vehiclesToDelete.push(row.id)
  //     console.log("vehiclesToDelete", this.vehiclesToDelete);
  //   };

  //   // else if (event.checked === false) {
  //   //   this.action = 'Delete';
  //   //   // Remove vehicle ID from selected vehicles
  //   //   this.vehicleSelected = this.vehicleSelected.filter((item: { id: string; }) => item.id !== row.id);
  //   //   console.log("", this.vehicleSelected);

  //   //   // Mark for deletion
  //   //   this.vehiclesToDelete.add(row.id);
  //   //   console.log("vehicleSelected after uncheck", this.vehicleSelected);
  //   // }

  //   //        console.log(this.vehicleSelected); 

  // }


  //change code
  onVehicleCheckChanged(row: PeriodicElement, event: any) {
    // this.vehicleSelected = [];
    console.log("onVehicleCheckChanged.......", row);
    this.showLoader = true;
    console.log("vehicleselection", this.vehicleselection);
    this.vehicleselection.toggle(row);
    console.log("vehicleselection toggle", this.vehicleselection);
    if (event.checked === true) {
      // Add row.id to vehicleSelected if it's not already present
      if (!this.vehicleSelected.includes(row.id)) {
        this.vehicleSelected.push(row.id);
      }
      console.log("vehicleSelected after add:", this.vehicleSelected);
      this.action = 'Add';
    } else if (event.checked === false) {
      // Remove row.id from vehicleSelected
      this.vehicleSelected = this.vehicleSelected.filter(
        (item: any) => item !== row.id
      );
      console.log("vehicleSelected after remove:", this.vehicleSelected);
    }

  }


  onEmpCheckChanged(row: PeriodicElement, event: any) {
    //console.log(event.checked);
    console.log("onEmpCheckChanged..", row);
    console.log("onEmpCheckChanged event..", event);
    console.log("userSelected", this.userSelected);

    // this.empSelected = [];
    this.showLoader = true;
    // this.empselection.toggle(row);
    if (event.checked === true) {
      // Add row.id to vehicleSelected if it's not already present
      if (!this.userSelected.includes(row.uid)) {
        this.userSelected.push(row.uid);
      }
      console.log("userSelected after add:", this.userSelected);
      this.action = 'Add';
    } else if (event.checked === false) {
      // Remove row.id from vehicleSelected
      this.userSelected = this.userSelected.filter(
        (item: any) => item !== row.uid
      );
      console.log("userSelected after remove:", this.userSelected);
    }

  }


  onLocationCheckChanged(row: PeriodicElement, event: any) {
    // this.vehicleSelected = [];
    console.log("onLocationCheckChanged.......", row);
    this.showLoader = true;
    console.log("locatoinselection", this.locatoinselection);
    this.locatoinselection.toggle(row);
    console.log("locatoinselection toggle", this.locatoinselection);
    if (event.checked === true) {
      // Add row.id to locationSelected if it's not already present
      if (!this.locationSelected.includes(row.id)) {
        this.locationSelected.push(row.id);
      }
      console.log("vehicleSelected after add:", this.locationSelected);
      this.action = 'Add';
    } else if (event.checked === false) {
      // Remove row.id from locationSelected
      this.locationSelected = this.locationSelected.filter(
        (item: any) => item !== row.id
      );
      console.log("locationSelected after remove:", this.locationSelected);
    }

  }


  //OnEmpTableCheckChanged previous working code 
  // onEmpCheckChanged(row: PeriodicElement, event: any) {
  //   //console.log(event.checked);
  //   this.empSelected = [];
  //   this.showLoader = true;
  //   this.empselection.toggle(row);
  //   if (event.checked === true) {
  //     this.empSelected = this.empSelected.filter(
  //       (item: any) => item.id !== row.id
  //     );
  //     // console.log(row);

  //     this.empSelected.push(row.id);
  //     this.action = 'Add';
  //     this.addToItemList();
  //   }
  //   else if (event.checked === false) {
  //     // console.log(event.checked);
  //     this.empSelected = this.empSelected.filter(
  //       (item: any) => item.id !== row.id
  //     );
  //     this.empSelected.splice(this.empSelected.indexOf(row.id), 1);
  //     const vehicleID = this.vehicleSelected.toString();
  //     this.action = 'Delete';
  //     //get uncheck vehicleNo
  //     this.vehicleNo = (this.vehicleOriginalData.filter(
  //       (x: any) =>
  //         x.id.includes(vehicleID)
  //     )).map((item: any) => {
  //       return item.numberPlate
  //     });
  //     //console.log(this.vehicleNo);
  //     // get uncheck userName 
  //     this.userName = (this.empOriginalData.filter(
  //       (x: any) =>
  //         x.id.includes(row.id)
  //     )).map((item: any) => {
  //       return item.name
  //     });

  //     console.log(this.userName);
  //     this.vehicleUserAssociationService.getVehicleUserForUserIDAndVehicleID(vehicleID, row.id.toString())
  //       .subscribe(data => {
  //         const docid = data.map((item: any) =>
  //           item.id);
  //         if (data.length >= 1) {
  //           if (this.action === 'Delete') {
  //             this.delete(docid.toString(), this.vehicleNo.toString(), this.userName.toString());
  //           }

  //         }
  //       }
  //       )
  //   };
  // }





  async addToItemList() {
    console.log("inside addToItemList");
    console.log("this?.vehicleSelected", this.vehicleSelected);
    console.log("this?.vehiclesToDelete", this.vehiclesToDelete);
    console.log("this?.filterVechileIdData", this.filterVechileIdData);
    console.log("this?.empSelected", this.empSelected);
    if (this.userType == 'employee') {
      console.log("if part");
      const selectedUser = this.empList.toString();
      const userId = this.empSelected[0]; // Get the single user ID
      const userName = String(this.empOriginalData.find(u => u.uid === userId)?.name);
      this.vehicleUserassociationForm.controls['VehicleID'].setValue(this.vehicleSelected);
      this.vehicleUserassociationForm.controls['UserID'].setValue(userId.toString());
      await this.update('', userName, 'employee');
    }
    else if (this.selectedRole == 'location') {
      console.log("location part");
      const userId = this.empSelected[0]; // Get the single user ID
      const userName = String(this.empOriginalData.find(u => u.uid === userId)?.name);
      this.vehicleUserassociationForm.controls['locationId'].setValue(this.locationSelected);
      this.vehicleUserassociationForm.controls['UserID'].setValue(userId.toString());
      await this.update('', userName, 'location');
    }
    else { // here now this logic is not usable vehicle to employee association
      console.log("else part");

      const userId = this.empSelected[0]; // Get the single user ID
      const userName = String(this.empOriginalData.find(u => u.uid === userId)?.name);
      this.vehicleUserassociationForm.controls['VehicleID'].setValue(this.vehSelected);
      this.vehicleUserassociationForm.controls['UserID'].setValue(this.userSelected);
      await this.update('', userName, 'vehicle');
    }
  }


  update(vehicleNo: string | null, userName: string | null, type: string) {
    console.log("vNo", vehicleNo);
    console.log("userName", userName);
    let formData = this.vehicleUserassociationForm.value;
    if (type === 'location') {
      delete formData.vehicleId;
    }
    if (type === 'employee') {
      delete formData.locationId;
    }

    console.log('Updated FormData without vehicleId:', formData);

    return this.vehicleUserAssociationService
      .updateVehicleUserAssociation(<any>formData, vehicleNo, userName, type)
      .then(success => {
        if (success) {
          console.log("after Sucess");
          console.log("this.empSelected[0] Sucess", this?.empSelected);
          console.log("this.vehSelected[0] Sucess", this?.vehSelected);
          console.log("this.vehSelected[0] Sucess", this?.locationSelected);

          if (this.userType == 'employee' && this?.empSelected) {
            this.GetUserVehicle(this.empSelected[0], 'vehicle');
          }
          if (this.userType == 'vehicle' && this?.vehSelected) {
            this.GetUserVehicle(this.vehSelected[0], 'emp');
          }
          if (this.userType == 'location' && this?.locationSelected) {
            this.GetUserVehicle(this.empSelected[0], 'location');
          }
          // Handle success logic, e.g., reset form or notify user
        }
      });
  }







  //previous code working 
  // async addToItemList() {
  //   console.log("inside addToItemList");
  //   console.log("this?.vehicleSelected", this.vehicleSelected);
  //   console.log("this?.vehiclesToDelete", this.vehiclesToDelete);
  //   console.log("this?.filterVechileIdData", this.filterVechileIdData);

  //   if (this.vehiclesToDelete.length > 0) {
  //     // Step 1: Filter vehiclesToDelete to keep only matched IDs
  //     this.vehiclesToDelete = this.vehiclesToDelete.filter((vehicleId: any) =>
  //       this.filterVechileIdData.includes(vehicleId)
  //     );
  //     console.log("Filtered this.vehiclesToDelete:", this.vehiclesToDelete);
  //     if (this.vehiclesToDelete.length > 0) {
  //       // Step 2: Remove matched IDs from filterVechileIdData
  //       this.filterVechileIdData = this.filterVechileIdData.filter((vehicleId: any) =>
  //         !this.vehiclesToDelete.includes(vehicleId)
  //       );
  //       console.log("Updated filterVechileIdData:", this.filterVechileIdData);
  //     }

  //   }

  //   // && this.filterVechileIdData.length > 0
  //   if (this.vehicleSelected.length > 0) {
  //     // Step 1: Filter vehicleSelected to keep only IDs not in filterVechileIdData
  //     this.vehicleSelected = this.vehicleSelected.filter((vehicleId: any) =>
  //       !this.filterVechileIdData.includes(vehicleId)
  //     );
  //     console.log("Filtered this.vehicleSelected:", this.vehicleSelected);
  //     if (this.vehicleSelected.length > 0) {
  //       // Step 2: Remove matched IDs from filterVechileIdData
  //       this.vehicleSelected.forEach((vehicleId: any) => {
  //         if (!this.filterVechileIdData.includes(vehicleId)) {
  //           this.filterVechileIdData.push(vehicleId);
  //         }
  //       });
  //       console.log("Updated filterVechileIdData:", this.filterVechileIdData);
  //     }

  //   }




  //   if (this.vehicleSelected.length > 0) {
  //     console.log("inside vehicleto Add");
  //     this.vehicleList = [...this.vehicleSelected]; // Array of vehicle IDs
  //     this.empList = [...this.empSelected]; // Array containing one user ID

  //     console.log("vehicleList", this.vehicleList);
  //     console.log("empList", this.empList);

  //     // Check if there is a selected user
  //     if (this.empList.length === 0) {
  //       console.error("No user selected.");
  //       return;
  //     }
  //     const userId = this.empList[0]; // Get the single user ID
  //     const userName = this.empOriginalData.find(u => u.uid === userId)?.name;

  //     if (!userName) {
  //       console.error("User not found for ID:", userId);
  //       return;
  //     }

  //     // Loop through each vehicle
  //     for (const vehicleId of this.vehicleList) {
  //       // Find the vehicle number by vehicle ID
  //       const vehicleNo = this.vehicleOriginalData.find(v => v.id === vehicleId)?.numberPlate;

  //       if (vehicleNo) {
  //         try {
  //           this.vehicleUserassociationForm.controls['VehicleID'].setValue(vehicleId.toString());
  //           this.vehicleUserassociationForm.controls['UserID'].setValue(userId.toString());
  //           // Create association for each vehicle with the same user
  //           await this.create(vehicleNo, userName);
  //           // await this.getAllVMData();
  //         } catch (error) {
  //           console.error(`Error creating association for vehicle ${vehicleNo} and user ${userName}`, error);
  //         }
  //       } else {
  //         console.warn(`Could not find vehicle for ID: ${vehicleId}`);
  //       }
  //     }
  //     // this.vehicleList = []; // Clear the array
  //     this.vehicleSelected = []; // Optionally clear the selected vehicles as well
  //     // this.getAllVMData();
  //   }


  //   if (this.vehiclesToDelete.length > 0) {
  //     console.log("Inside delete");

  //     const userId = this.empSelected[0]; // Assuming empSelected has one user ID
  //     console.log("userId", userId);

  //     const userName = this.empOriginalData.find(u => u.uid === userId)?.name;
  //     console.log("userName", userName);

  //     if (!userId || !userName) {
  //       console.error("User ID or User Name is undefined.");
  //       return; // Exit if user ID or name is not found
  //     }

  //     for (const vehicleId of this.vehiclesToDelete) {
  //       try {
  //         console.log("Processing vehicleId", vehicleId);

  //         const vehicleNo = String(this.vehicleOriginalData.find(v => v.id === vehicleId)?.numberPlate);
  //         console.log("vehicleNo", vehicleNo);

  //         // if (!vehicleNo) {
  //         //     console.warn(`Vehicle not found for ID: ${vehicleId}`);
  //         //     continue; // Skip to the next vehicle if not found
  //         // }

  //         console.log("Fetching data for vehicleId and userId");
  //         await this.vehicleUserAssociationService.getVehicleUserForUserIDAndVehicleID(vehicleId, userId).subscribe(async data => {
  //           console.log("getVehicleUserForUserIDAndVehicleID data", data);

  //           const docid = data!.map((item: any) => item.id);
  //           console.log("docid", docid);

  //           if (docid.length > 0) {
  //             console.log("Calling delete function");
  //             await this.delete(docid.toString(), vehicleNo, userName); // Call delete method
  //             // await this.getAllVMData();
  //           } else {
  //             console.warn(`No document IDs found for vehicleId: ${vehicleId}`);
  //           }
  //         })

  //       } catch (error) {
  //         console.error(`Error processing vehicle ID ${vehicleId}:`, error);
  //       }
  //     }
  //     this.vehiclesToDelete = [];
  //     // this.getAllVMData();
  //   }

  // }




  // async addToItemList() {
  //   this.vehicleList = [];
  //   this.empList = [];
  //   this.vehicleList = [...this.vehicleList, ...this.vehicleSelected];
  //   this.empList = [...this.empList, ...this.empSelected];

  //   // this.vehicleList = [...this.vehicleSelected]; promcode
  //   // this.empList = [...this.empSelected]; // Adjust as needed

  //   console.log("vehicleList", this.vehicleList);
  //   console.log("empList", this.empList);

  //   const selectedVehicle = this.vehicleList.toString();
  //   const selectedUser = this.empList.toString();

  //   // const selectedVehicle = this.vehicleList.toString();
  //   // const selectedUser = this.empList.toString(); promcode

  //   console.log("selectedVehicle", selectedVehicle);
  //   console.log("selectedUser", selectedUser);

  //   this.vehicleNo = (this.vehicleOriginalData.filter(
  //     (x: any) =>
  //       x.id.includes(selectedVehicle)
  //   )).map((item: any) => {
  //     return item.numberPlate
  //   });

  //   this.userName = (this.empOriginalData.filter(
  //     (x: any) =>
  //       x.id.includes(selectedUser)
  //   )).map((item: any) => {
  //     return item.name
  //   });

  //   // this.vehicleNo = this.vehicleOriginalData promcode
  //   //   .filter(x => this.vehicleList.includes(x.id))
  //   //   .map(item => item.numberPlate); 

  //   // this.userName = this.empOriginalData
  //   //   .filter(x => this.empList.includes(x.id))
  //   //   .map(item => item.name);

  //   console.log("vehicleNo", this.vehicleNo);
  //   console.log("userName", this.userName);

  //   this.empSelected = [];
  //   this.vehicleSelected = [];
  //   this.vehicleList = [];
  //   this.empList = [];
  //   this.vehicleUserassociationForm.controls['VehicleID'].setValue(selectedVehicle.toString());
  //   this.vehicleUserassociationForm.controls['UserID'].setValue(selectedUser.toString());
  //   this.action = 'Add';
  //   this.create(this.vehicleNo.toString(), this.userName.toString());

  // }




  // submitForm(vehicleNo:string,userName:string) {    
  //     if(vehicleNo!=="" && userName!=="")
  //     {
  //       this.create(vehicleNo,userName);
  //     }
  //     else
  //     {
  //       this.toasterService.showToaster('Vehicle User not selected');
  //       this.resetForm();
  //       this.empList='';
  //       this.vehicleList='';

  //     }


  // }


  // create(vehicleNo: string | null, userName: string | null) {
  //   console.log("vNo", vehicleNo);
  //   console.log("userName", userName);
  //   return this.vehicleUserAssociationService
  //     .createVehicleUserAssociation(<any>this.vehicleUserassociationForm.value, vehicleNo, userName)
  //     .then(success => {
  //       if (success) {
  //         // Handle success logic, e.g., reset form or notify user
  //       }
  //     });
  // }

  // create(vehicleNo: string, userName: string) {
  //   this.vehicleUserAssociationService
  //     .createVehicleUserAssociation(<any>this.vehicleUserassociationForm.value, vehicleNo, userName)
  //     .then(success => {
  //       //  this.showLoader = false;
  //       if (success) {
  //         //  this.resetForm();    
  //       }
  //     })
  //     .catch(() => {
  //       // this.showLoader = false;
  //     })
  // }

  Cancel() {
    this.resetForm();
  }

  async delete(docid: string, vehicleNo: string, userName: string) {
    console.log("delete funciton inside", docid.toString(), vehicleNo, userName);
    this.vehicleUserAssociationService.deleteVehicleUserAssociation(docid.toString(), vehicleNo.toString(), userName.toString()).then(success => {
      if (success) {
        this.showLoader = false;
        this.vehiclesToDelete = []
        this.toasterService.showToaster("deleted from VehicleUserAssociation");
        //  this.resetForm();
      }
    }).catch(() => {
      this.vehiclesToDelete = []
      this.showLoader = false;
    });

  }





  resetForm() {

    this.selectedrow = "";
    this.selectedrow1 = "";
    this.selectedrow2 = "";
    this.vehicleselection.clear();
    this.empselection.clear();
    this.locatoinselection.clear();
    if (this.displayedColumns1.includes("select1")) {
      this.displayedColumns1.splice(0, 1);

    }
    if (this.displayedColumns.includes("select")) {
      this.displayedColumns.splice(0, 1);

    }

    if (this.displayedLocationColumns.includes("select2")) {
      this.displayedLocationColumns.splice(0, 1);

    }



  }
  /** Whether the number of selected elements matches the total number of rows. */
  isAllSelected() {
    const numSelected = this.vehicleselection.selected.length;
    const numRows = this.vehicledataSource.data.length;
    return numSelected === numRows;
  }

  isAllSelected2() {
    const numSelected = this.locatoinselection.selected.length;
    const numRows = this.filterLocationsDataSource.data.length;
    return numSelected === numRows;
  }

  isAllSelected1() {
    const numSelected = this.empselection.selected.length;
    const numRows = this.empdataSource.data.length;
    return numSelected === numRows;

  }

  toggleAllRows() {
    //console.log('vehicledataSource', this.vehicledataSource);
    if (this.isAllSelected()) {
      console.log("isAllSelect");
      this.vehicleselection.clear();
      this.vehiclesToDelete = this.vehicledataSource.data.slice();
      const vehicleIds = this.vehiclesToDelete.map((vehicle: { id: any; }) => vehicle.id).filter((id: any) => id !== undefined);
      this.vehiclesToDelete = vehicleIds;
      this.vehicleSelected = []
      // Log the new array
      console.log("vehicleSelected vehicleIds:", this.vehicleSelected);
    } else {
      console.log("isAllSelect not select", this.vehicledataSource.data);
      this.vehicleselection.select(...  this.vehicledataSource.data);
      this.vehicleSelected = this.vehicledataSource.data.slice();
      // Map to a new array containing only the IDs
      const vehicleIds = this.vehicleSelected.map((vehicle: { id: any; }) => vehicle.id).filter((id: any) => id !== undefined);
      this.vehicleSelected = vehicleIds;
      // Log the new array
      console.log("vehicleSelected vehicleIds:", this.vehicleSelected);
      this.vehiclesToDelete = []
      // Copy all elements
      // this.isdisabled=true;
    }
  }
  toggleAllRows1() {
    //console.log('empdataSource', this.empdataSource);
    if (this.isAllSelected1()) {
      this.empselection.clear();
      this.empSelected = [];
    } else {
      this.empselection.select(...  this.empdataSource.data);
      this.empSelected = this.empdataSource.data.slice();

    }
  }




  /** The label for the checkbox on the passed row */
  // checkboxLabel(row?:  VehicleMaster): string {    
  //   if (!row) {
  //     return `${this.isAllSelected() ? 'deselect' : 'select'} all`;
  //   }
  //   else{

  //     return `${this.vehicleselection.isSelected(row) ? 'deselect' : 'select'} row ${
  //       row
  //       }`; 
  //   }
  // }


  locationClick(element: PeriodicElement) {
    this.userType = 'location';
    console.log("element", element);
  }


  VehicleClick(element: PeriodicElement) {
    this.userType = 'vehicle';
    console.log("element", element);
    this.userSelected = []
    this.vehSelected = [];
    this.selectedrow1 = element.id;
    // this.vehicleSelected = [];
    // this.vehicleselection.select(element.id);
    // this.empdataSource.data = 

    this.selectedrow = "";
    // if(!this.displayedColumns.includes("select")){
    console.log("userSelected", this.userSelected);

    this.vehSelected = this.vehSelected.filter(
      (item: any) => item.id !== element.id
    );
    console.log("vehSelected filter", this.vehSelected);
    this.vehSelected.push(element.id);
    console.log("vehSelected push", this.vehSelected);

    var empcol = "select1";
    const index = this.displayedColumns1.indexOf(empcol);
    if (index > -1) {
      // only splice array when item is found
      // this.displayedColumns1.splice(index, 1); // 2nd parameter means remove one item only
    } else {
      this.displayedColumns1.splice(0, 0, empcol);
      // this.displayedColumns.push(col);
    }

    if (this.displayedColumns.includes("select")) {
      this.displayedColumns.splice(0, 1);
    }
    this.GetUserVehicle(element.id, 'emp');

    //console.log(this.vehicleSelected);

    // } 
  }

  async EmpClick(element: PeriodicElement) {
    console.log("selectedRole", this.selectedRole);
    // if (this.selectedRole === 'location') {
    //   this.userType = 'location';
    //   console.log("EmpClick for location", element);
    //   this.empSelected = [];
    //   this.locationSelected = [];
    //   this.selectedrow = element.uid;
    //   this.selectedrow1 = "";
    //   this.VehLocationList1 = [];
    //   this.empSelected = this.empSelected.filter(
    //     (item: any) => item.uid !== element.uid

    //   );
    //   console.log("empSelected", this.empSelected);

    //   this.empSelected.push(element.uid);
    //   console.log("empSelected push id", this.empSelected);

    //   var locationcol = "select2"
    //   const index = this.displayedLocationColumns.indexOf(locationcol);
    //   if (index > -1) {
    //   } else {
    //     this.displayedLocationColumns.splice(0, 0, locationcol);
    //   }
    //   if (this.displayedColumns1.includes("select1")) {
    //     this.displayedColumns1.splice(0, 1);

    //   }
    //   await this.GetUserVehicle(element.uid, 'location');

    // }
    if (this.selectedRole === 'location') {
      // Set user type to 'location'
      this.userType = 'location';
      console.log("EmpClick for location", element);

      // Clear previous selections
      this.empSelected = [];
      this.locationSelected = [];
      this.VehLocationList1 = [];

      // Update the selected row
      this.selectedrow = element.uid;
      this.selectedrow2 = "";

      // Add new selection
      this.empSelected.push(element.uid);
      console.log("Updated empSelected with new ID:", this.empSelected);

      // Ensure 'select2' column is included in displayedLocationColumns
      const locationCol = "select2";
      if (!this.displayedLocationColumns.includes(locationCol)) {
        this.displayedLocationColumns.unshift(locationCol); // Add at the beginning
      }

      // Remove 'select1' column from displayedColumns1 if present
      const select1Index = this.displayedColumns1.indexOf("select1");
      if (select1Index > -1) {
        this.displayedColumns1.splice(select1Index, 1); // Remove from array
      }

      // Fetch updated user vehicle data
      await this.GetUserVehicle(element.uid, 'location');
    }

    else {
      this.userType = 'employee';
      console.log("EmpClick", element);
      this.filterVechileIdData = []
      this.vehiclesToDelete = []
      this.vehicleSelected = [];
      console.log("filterVechileIdData", this.filterVechileIdData);
      const n = element.id;
      this.empSelected = [];
      this.selectedrow = element.uid;
      this.selectedrow1 = "";
      //this.vehicleselection.toggle(element); 
      // if(!this.displayedColumns1.includes("select1")){
      this.empSelected = this.empSelected.filter(
        (item: any) => item.uid !== element.uid

      );
      console.log("empSelected", this.empSelected);

      // if(!this.empSelected.contains(element.id)){
      this.empSelected.push(element.uid);
      console.log("empSelected push id", this.empSelected);
      // }

      var vehiclecol = "select"
      const index = this.displayedColumns.indexOf(vehiclecol);
      if (index > -1) {
        // only splice array when item is found
        //this.displayedColumns.splice(index, 1); // 2nd parameter means remove one item only
      } else {
        this.displayedColumns.splice(0, 0, vehiclecol);
        // this.displayedColumns.push(col);
      }
      if (this.displayedColumns1.includes("select1")) {
        this.displayedColumns1.splice(0, 1);

      }
      await this.GetUserVehicle(element.uid, 'vehicle');
      // this.sortfunction();
      //console.log(this.empSelected);


      // }
    }

  }




  async GetUserVehicle(id: string, type: string) {
    this.vehicleselection.clear();
    this.empselection.clear();
    if (type == 'vehicle') {
      this.UserList1 = [];
      await this.vehicleUserAssociationService.getVehicleByUser(id).pipe(take(1)).subscribe(data => {
        console.log("getVehicleByUser by id", data);
        this.VehicleList = data;
        // console.log(this.VehicleList)  ;     
        if (this.VehicleList.length >= 1) {
          const Vehicle = (data.map((item: any) =>
            item.VehicleID)).flat();
          console.log("Vehicle", Vehicle);
          this.vehicleSelected = Vehicle;
          // console.log(Vehicle);
          if (Vehicle.length >= 1) {
            for (var j = 0; j < Vehicle.length; j++) {

              this.VehicleList1 = this.vehicleOriginalData.filter(
                (x: any) =>
                  x.id.includes(Vehicle[j])
              );
              console.log("VehicleList1", this.VehicleList1);
              if (this.VehicleList1) {
                this.vehicleselection.select(... this.VehicleList1);
                this.vehiclesortfunction();
              }
              else {
                this.vehicleselection.clear();
              }

            }

          }

        } else {
          this.vehicleselection.clear();
        }

      });
    }
    // if (type == 'location') {
    //   this.UserList1 = [];
    //   await this.vehicleUserAssociationService.getLocVehicleByUser(id).pipe(take(1)).subscribe(data => {
    //     console.log("getLocVehicleByUser by id", data);
    //     this.VehLocationList = data;
    //     // console.log(this.VehicleList)  ;     
    //     if (this.VehLocationList.length >= 1) {
    //       const VehLocatoin = (data.map((item: any) =>
    //         item?.locationId)).flat();
    //       console.log("VehLocatoin", VehLocatoin);
    //       this.vehicleSelected = VehLocatoin;
    //       // console.log(VehLocatoin);
    //       if (VehLocatoin.length >= 1) {
    //         for (var j = 0; j < VehLocatoin.length; j++) {

    //           this.VehLocationList1 = this.locationOriginalData.filter(
    //             (x: any) =>
    //               x.id.includes(VehLocatoin[j])
    //           );
    //           console.log("VehLocationList1", this.VehLocationList1);
    //           if (this.VehLocationList1) {
    //             this.locatoinselection.select(... this.VehLocationList1);
    //             this.vehiclesortfunction();
    //           }
    //           else {
    //             this.locatoinselection.clear();
    //           }

    //         }

    //       }

    //     } else {
    //       this.locatoinselection.clear();
    //     }

    //   });
    // }
    // if (type === 'location') {
    //   this.UserList1 = []; // Reset user list for the location type

    //   await this.vehicleUserAssociationService
    //     .getLocVehicleByUser(id)
    //     .pipe(take(1))
    //     .subscribe(data => {
    //       console.log("getLocVehicleByUser by id", data);
    //       this.VehLocationList = data;

    //       if (this.VehLocationList.length >= 1) {
    //         const VehLocatoin = data.map((item: any) => item?.locationId).flat();
    //         console.log("VehLocatoin", VehLocatoin);

    //         this.vehicleSelected = VehLocatoin;

    //         if (VehLocatoin.length >= 1) {
    //           this.VehLocationList1 = [];
    //           VehLocatoin.forEach(locationId => {
    //             const filteredLocations = this.locationOriginalData.filter(
    //               (x: any) => x.id.includes(locationId)
    //             );
    //             this.VehLocationList1.push(...filteredLocations);
    //           });
    //           console.log("Filtered VehLocationList1", this.VehLocationList1);

    //           if (this.VehLocationList1.length > 0) {
    //             this.locatoinselection.clear();
    //             this.locatoinselection.select(...this.VehLocationList1);

    //             // Update data source for table and trigger UI refresh
    //             this.filterLocationsDataSource = new MatTableDataSource(this.VehLocationList1);
    //             this.cdr.detectChanges(); // Ensure UI reflects changes
    //             this.vehiclesortfunction();
    //           } else {
    //             this.locatoinselection.clear();
    //           }
    //         }
    //       } else {
    //         this.locatoinselection.clear();
    //       }
    //     });
    // }
    if (type === 'location') {
      this.UserList1 = []; // Reset user list for the location type

      await this.vehicleUserAssociationService
        .getLocVehicleByUser(id)
        .pipe(take(1))
        .subscribe(data => {
          console.log("getLocVehicleByUser by id", data);
          this.VehLocationList = data;

          if (this.VehLocationList.length >= 1) {
            // Extract the location IDs
            const VehLocatoin = data.map((item: any) => item?.locationId).flat();
            console.log("VehLocatoin (IDs to pre-select)", VehLocatoin);

            this.locationSelected = VehLocatoin;

            // Update selection for matching IDs
            this.locatoinselection.clear();
            VehLocatoin.forEach(locationId => {
              const matchingRow = this.locationOriginalData.find((x: any) => x.id === locationId);
              if (matchingRow) {
                this.locatoinselection.select(matchingRow);
              }
            });
            console.log("Selected rows in locatoinselection:", this.locatoinselection.selected);
          } else {
            this.locatoinselection.clear();
          }

          // Show all data in the table
          this.filterLocationsDataSource = new MatTableDataSource(this.locationOriginalData);

          // Refresh the UI
          this.cdr.detectChanges();
        });
    }
    else {
      this.vehicleUserAssociationService.getUserByVehicle(id).subscribe(data => {
        console.log('UserList:', data);
        this.UserList = data;

        //Selected Users for checked vehicle.
        if (this.UserList.length >= 1) {
          const user = (data.map((item: any) =>
            item.UserID)).flat();
          console.log("user", user);
          // this.vehicleSelected
          this.userSelected = user;
          if (user.length >= 1) {

            user.forEach(userId => {
              // Filter based on user ID
              this.UserList1 = this.empOriginalData.filter((x: any) => x.uid === userId);
              console.log("UserList1", this.UserList1);

              // If UserList1 is not empty, select the users
              if (this.UserList1.length > 0) {
                this.empselection.select(...this.UserList1);
              }
              else {
                this.empselection.clear();
              }
            });

            // Ensure change detection is triggered after selection
            this.cdr.detectChanges();
            this.empsortfunction(); // Call sorting function

            // for (var j = 0; j < user.length; j++) {
            //   //console.log(user[j]);
            //   this.UserList1 = this.empOriginalData.filter(
            //     (x: any) =>
            //       x.uid.includes(user[j])
            //   );
            //   console.log("UserList1", this.UserList1);
            //   this.empselection.select(... this.UserList1);
            //   this.cdr.detectChanges();


            //   this.empsortfunction();

            // }


          }

        }
        else {
          this.empselection.clear();
        }
      });

    }

  }
  empsortfunction() {
    console.log("this.empdataSource.data", this.empdataSource.data);
    console.log("includes(row)", this.empselection.selected);
    this.selectedEmp = this.empdataSource.data.filter(
      row => this.empselection.selected.includes(row)
    );

    this.empdataSource.data = this.empdataSource.data.filter(
      row => !this.empselection.selected.includes(row)
    );


    this.empdataSource.data = [... this.selectedEmp].concat(this.empdataSource.data);

  }
  vehiclesortfunction() {

    this.selectedVehicleNo = this.vehicledataSource.data.filter(
      row => this.vehicleselection.selected.includes(row)
    );

    this.vehicledataSource.data = this.vehicledataSource.data.filter(
      row => !this.vehicleselection.selected.includes(row)
    );


    this.vehicledataSource.data = [... this.selectedVehicleNo].concat(this.vehicledataSource.data);

  }





  checkboxLabel1(row?: EmployeeMaster): string {
    if (!row) {
      return `${this.isAllSelected() ? 'deselect' : 'select'} all`;
    }
    return `${this.empselection.isSelected(row) ? 'deselect' : 'select'} row ${row
      }`;

  }



  myFunction() {
    var input1: any, filter: any, table, tr, td, i, alltables;
    alltables = document.querySelectorAll("table[data-name=mytable]");
    input1 = document.getElementById("myInput");
    filter = input1.value.toUpperCase();
    alltables.forEach(function (table) {
      tr = table.getElementsByTagName("tr");
      for (i = 0; i < tr.length; i++) {
        td = tr[i].getElementsByTagName("td")[1];
        if (td) {
          if (td.innerHTML.toUpperCase().indexOf(filter) > -1) {
            tr[i].style.display = "";
          } else {
            tr[i].style.display = "none";
          }
        }
      }
    });
  }


  applySearch() {
    const searchValue = this.searchValue.trim().toLowerCase();

    if (searchValue !== '') {

      const vehiclefilteredData = this.vehicleOriginalData;
      // this.columnFilteringEnabled && this.activeFilters.length > 0
      //   ? this.vehicledataSource.filteredData
      //   : this.vehicleOriginalData;

      const empfilteredData = this.empOriginalData;
      // this.columnFilteringEnabled && this.activeFilters.length > 0
      //   ? this.empdataSource.filteredData
      //   : this.empOriginalData;


      const vehiclefilteredAndSearchedData = vehiclefilteredData.filter(data =>
        Object.values(data).some(value =>
          value?.toString().toLowerCase().includes(searchValue)
        )
      );


      const empfilteredAndSearchedData = empfilteredData.filter(data =>
        Object.values(data).some(value =>
          value?.toString().toLowerCase().includes(searchValue)
        )
      );
      console.log(vehiclefilteredAndSearchedData);
      console.log(empfilteredAndSearchedData);
      this.vehicledataSource.data = vehiclefilteredAndSearchedData;
      this.empdataSource.data = empfilteredAndSearchedData;
      if (vehiclefilteredAndSearchedData.length === 0) {
        this.vehicledataSource.data = this.vehicleOriginalData;
      }


      if (empfilteredAndSearchedData.length === 0) {
        this.empdataSource.data = this.empOriginalData;
      }



    }
    else {
      this.vehicledataSource.data = this.vehicleOriginalData;
      this.empdataSource.data = this.empOriginalData;
    }
  }

  empAssociationData(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    userId: string,
  ): void {
    console.log("userId", userId);
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.height = '80vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      type: 'Association-Modal',
      userId: userId,
      vehicleMasterData: this.vehicleOriginalData,
      locationMasterData: this.locationMaster,
    };
    const dialogRef = this.dialog.open(
      CommonComponent,
      dialogConfig,
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`LabourJobMasterForm Dialog result: ${result}`);
    });
  }


  getBgColor(cellValue: string, value: string): string {
    if (cellValue === 'Garage') {
      return 'text-outline-primary';
    } else if (cellValue === 'Office') {
      return 'text-outline-success';
    } else {
      return 'text-outline-info';
    }
  }


}




