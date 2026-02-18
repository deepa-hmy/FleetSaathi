import { AfterViewInit, Component, OnInit, Inject, ElementRef, ViewChild, } from '@angular/core';
import { AutorazationService } from '../autorazation.service';
import { MatTableDataSource } from '@angular/material/table';
import { AuthorizarionRole } from 'src/app/shared/interfaces/authorization-role';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { DataSource, SelectionModel } from '@angular/cdk/collections';
import { ScrollStrategy, ScrollStrategyOptions } from '@angular/cdk/overlay';
import { DOCUMENT } from '@angular/common';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { MatCheckboxChange } from '@angular/material/checkbox';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { check } from 'prettier';
import { VehicleUserAssociation } from 'src/app/shared/interfaces/vehicle-user-association';
import { DocumentData, documentId } from '@angular/fire/firestore';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { EmployeeMasterService } from '../../employee-master/employee-master.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { firstValueFrom, take } from 'rxjs';

export interface UserRolesAssociation {
  userId: string;
  roleId: string;
}
export interface PeriodicElement {
  id: string;
  uid: string;
  RoleID: string;
  UserID: string;
}

@Component({
  selector: 'app-role-user-association',
  templateUrl: './role-user-association.component.html',
  styleUrls: ['./role-user-association.component.scss']
})
export class RoleUserAssociationComponent implements OnInit, AfterViewInit {
  // displayedColumns: string[] = ['roleName', 'roleDescription'];
  // dataSource = new MatTableDataSource<AuthorizarionRole>(ELEMENT_DATA);
  // searchValue = '';
  // columnFilteringEnabled = false;
  // originalData: AuthorizarionRole[] = [];
  // @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  // @ViewChild(MatSort) sort: MatSort

  // ngOnInit(): void {
  //   this.authService.getAllAuthData().subscribe((data: any) => {
  //     console.log("data", data);
  //     this.originalData = data as AuthorizarionRole[];
  //     this.dataSource.data = data as AuthorizarionRole[];
  //     console.log("this.dataSource", this.dataSource);
  //   });
  // }

  // columnConfigs: ColumnConfig[] = [
  //   {
  //     columnDef: 'roleName',
  //     header: 'Title',
  //     cell: (element: any) => `${element.roleName}`,
  //     sortable: true,
  //     filterable: true,
  //     width: '100px',
  //   },
  //   {
  //     columnDef: 'roleDescription',
  //     header: 'Description',
  //     cell: (element: AuthorizarionRole) => `${element.roleDescription}`,
  //     sortable: true,
  //     filterable: true,
  //     width: '100px',
  //   },
  // ];


  // applySearch() {
  //   const searchValue = this.searchValue.trim().toLowerCase();

  //   if (searchValue !== '') {
  //     // this.dataSource.data = this.originalData;
  //     // return;

  //     const filteredData =
  //       this.columnFilteringEnabled && this.activeFilters.length > 0
  //         ? this.dataSource.filteredData
  //         : this.originalData;

  //     const filteredAndSearchedData = filteredData.filter(data =>
  //       Object.values(data).some(value => {
  //         if (value) {
  //           return value.toString().toLowerCase().includes(searchValue);
  //         }
  //       })
  //     );

  //     this.dataSource.data = filteredAndSearchedData;
  //   } else {
  //     this.dataSource.data = this.originalData;
  //   }
  // }
  scrollStrategy: ScrollStrategy;
  gridApi: any;
  selectedRole: string = 'user';
  desiOptions: DocumentData[];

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
  showLoader = false;
  roledataSource = new MatTableDataSource<AuthorizarionRole>();
  empdataSource = new MatTableDataSource<EmployeeMaster>();
  roleOriginalData: AuthorizarionRole[] = [];
  empOriginalData: EmployeeMaster[] = [];
  roleSelected: any = [];
  empSelected: any = [];
  tempListData: any = [];
  roleList: any = [];
  empList: any = [];
  isdisabled = false;
  ischecked: boolean;
  isselect: boolean;
  UserList: any = [];
  UserList1: any = [];
  roleList1: any[];
  // roleList:any[];
  userName: any[];
  roleName: any[];
  selectedrow: string;
  selectedrow1: string;
  //===
  selectedEmployeeId: string | null = null;
  showAddButton: boolean = false;
  showUpdateButton = false;
  private suppressRoleCheckboxEvent: boolean = false;
  hasEverHadRole = false;
  pendingAddRoleIds: string[] = [];

  selectedRoleId: string | null = null;
  selectedRoleRow: any = null;

  originalEmployeesForRole = new Set<string>();  // firebase saved
  selectedEmployeesForRole = new Set<string>();  // ui selected

  //===
  category: any;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  // @ViewChild(MatSort) sort: MatSort;
  // @ViewChild(MatSort) sortemp:MatSort;
  @ViewChild('dataTable', { read: MatSort, static: true }) sort1: MatSort;
  @ViewChild('empdatatable', { read: MatSort, static: true }) sort2: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) vehicletable: ElementRef;
  @ViewChild('empdatatable', { read: ElementRef }) emptable: ElementRef;
  @ViewChild('RoleID') RoleID: ElementRef;
  @ViewChild('UserID') UserID: ElementRef;
  roleUserassociationForm: FormGroup;
  formControl = new FormControl(['angular']);
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  searchValue = '';
  action: any;
  categoryList: any;
  selectedEmp: any;
  selectedroleName: any;
  originalRoleIds: string[] = [];


  constructor(
    public dialog: MatDialog,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    // public createFormDialogRef: MatDialogRef<>,
    public vehicleService: VehicleRegisterService,
    public vtmService: VehicleTypeMasterService,
    public authService: AutorazationService,
    private fb: FormBuilder,
    @Inject(DOCUMENT) private document: Document,
    private toasterService: ToasterService
    //  @Inject(MAT_DIALOG_DATA) public data: any

  ) {
    this.scrollStrategy = this.scrollStrategyOptions.noop();
    this.roleUserassociationForm = this.fb.group({
      RoleID: ['', Validators.compose([Validators.required])],
      UserID: ['', Validators.compose([Validators.required])]
    })

    this.authService.getEmployeeDesignation().subscribe(data => {
      this.desiOptions = data;
      console.log("desioption", this.desiOptions);
    });

  }
  // displayedColumns: string[] = [  
  //   //'select'  ,
  //   'vehicleImg',
  //   'numberPlate',
  //   'category'

  // ];
  displayedColumns: string[] = [
    'roleName',
    'roleDescription'
  ];

  displayedColumns1: string[] = [
    // 'select1',
    'profileImg',
    'name',
    'designation'

  ];
  roleselection = new SelectionModel<any>(true, []);
  empselection = new SelectionModel<any>(true, []);


  ngAfterViewInit() {
    this.roledataSource.sort = this.sort1;
    this.empdataSource.sort = this.sort2;
    this.authService.getAllAuthData().subscribe(data => {
      console.log("roledataSource", data);
      this.roleOriginalData = data as AuthorizarionRole[];
      this.roledataSource.data = data as AuthorizarionRole[];
      //console.log("vehicleMaster",this.roleOriginalData);
    });

    // this.authService.getAllEmployeeMaster().subscribe(data => {
    //   console.log("data emp",data);
    //   const typedData = data?.filter(x => {
    //     return x['type'] === 'employee';
    //   });
    //   console.log("getAllEmployeeMaster", typedData);

    //   this.empOriginalData = typedData as EmployeeMaster[];
    //   this.empdataSource.data = typedData as EmployeeMaster[];
    //   // console.log("EMP",this.empOriginalData);
    // });

    // this.authService.getAllEmployeeMaster().subscribe((data: any) => {
    //   console.log("getAllEmployeeMaster", data);
    //   // const typedData = data.filter((x:any) => {
    //   //   return x['type'] === 'employee' && x['uid'] !== "" && x['uid'] !== null;
    //   // });
    //   const typedData = data.filter((x: any) => {
    //     return x['uid'] !== "" && x['uid'] !== null;
    //   });
    //   console.log("typedData", typedData);
    //   this.empOriginalData = typedData as EmployeeMaster[];
    //   this.empdataSource.data = typedData as EmployeeMaster[];
    //   // console.log("EMP",this.empOriginalData);
    // });

    //===

    this.authService.getAllEmployeeMaster().subscribe((data: any) => {

      const typedData = data.filter((x: any) => x.uid);

      this.empOriginalData = typedData as EmployeeMaster[];
      this.empdataSource.data = typedData as EmployeeMaster[];
      this.buildDesignationForAllEmployees();
    });

    //===

    //get vehicltypeMaster
    this.authService.getAllAuthData().subscribe((data: any) => {
      this.categoryList = data;
    });

  }
  ngOnInit() {




  }

  buildDesignationForAllEmployees() {

    this.empOriginalData.forEach(emp => {
      if (!emp.uid) {
        (emp as any).uiDesignation = '';
        return;
      }

      this.authService
        .getRoleByUser(emp.uid)
        .pipe(take(1))
        .subscribe(associations => {

          if (!associations || associations.length === 0) {
            (emp as any).uiDesignation = '';
          } else {

            const roleIds = associations.map(a => a['roleId']);

            const roles = this.roleOriginalData.filter(role =>
              roleIds.includes(role.id)
            );

            (emp as any).uiDesignation = roles
              .map(r => r.roleName)
              .join(', ');
          }

          // refresh table
          this.empdataSource.data = [...this.empOriginalData];
        });
    });
  }


  getCategory(id: string) {

    this.category = (this.categoryList.filter(
      (x: any) =>
        x.id.includes(id)
    )).map((item: any) => {
      return item.category

    });
    console.log(this.category);
    return this.category;

  }

  // oncheckChanged
  // onRoleCheckChanged(row: PeriodicElement, event: any) {
  //   this.roleSelected = [];
  //   this.showLoader = true;
  //   this.roleselection.toggle(row);
  //   if (event.checked === true) {
  //     this.roleSelected = this.roleSelected.filter(
  //       (item: any) => item.id !== row.id
  //     );

  //     // console.log(row);
  //     this.roleSelected.push(row.id);
  //     this.action = 'Add';
  //     this.addToItemList();
  //   }
  //   else if (event.checked === false) {
  //     this.action = 'Delete';
  //     this.roleSelected = this.roleSelected.filter(
  //       (item: any) => item.id !== row.id
  //     );
  //     this.roleSelected.splice(this.roleSelected.indexOf(row.id), 1);
  //     //get uncheck userId
  //     const UserID = this.empSelected.toString();
  //     //get uncheck roleName
  //     this.roleName = (this.roleOriginalData.filter(
  //       (x: any) =>
  //         x.id.includes(row.id)
  //     )).map((item: any) => {
  //       return item.numberPlate
  //     });
  //     //console.log(this.roleName);
  //     // get uncheck userName 
  //     this.userName = (this.empOriginalData.filter(
  //       (x: any) =>
  //         x.id.includes(UserID)
  //     )).map((item: any) => {
  //       return item.name
  //     });
  //     this.authService.getRoleUserForUserIDAndRoleID(row.id, UserID.toString())
  //       .subscribe(data => {
  //         const docid = data.map((item: any) =>
  //           item.id);
  //         if (data.length >= 1) {
  //           if (this.action === 'Delete') {
  //             this.delete(docid.toString(), this.roleName.toString(), this.userName.toString());
  //           }

  //         }
  //       }
  //       )
  //   };
  //   //        console.log(this.roleSelected); 

  // }

  //====

  onRoleCheckChanged(row: any, event: MatCheckboxChange) {

    const roleId = row.id;
    const userId = this.empSelected?.[0];
    if (!userId) return;

    /* ========= CHECK ========= */
    if (event.checked) {

      this.roleselection.select(row);

      // FIRST-TIME employee
      if (!this.hasEverHadRole) {
        this.showAddButton = true;
        this.showUpdateButton = false;
        return;
      }

      // EXISTING employee
      this.showAddButton = false;
      this.showUpdateButton = true;
      return;
    }

    /* ========= UNCHECK ========= */
    this.roleselection.deselect(row);

    if (this.originalRoleIds.includes(roleId)) {

      this.authService
        .getRoleUserForUserIDAndRoleID(roleId, userId)
        .pipe(take(1))
        .subscribe(data => {

          data.forEach(d =>
            this.authService.RoleVehicleUserAssociation(d['id'], '', '')
          );

          this.originalRoleIds =
            this.originalRoleIds.filter(id => id !== roleId);

          this.hasEverHadRole = true;

          this.loadRolesForEmployee(userId);
          this.toasterService.showToaster('Role removed');
        });
    }
  }




  //===addRoleEmployee
  // addRoleToEmployee() {

  //   const userId = this.empSelected[0];
  //   const roleId = this.roleSelected[0];

  //   this.authService.createVehicleUserAssociation(
  //     { userId, roleId },
  //     '',
  //     ''
  //   ).then(() => {
  //     this.loadRolesForEmployee(userId);

  //     this.showAddButton = false;
  //     this.toasterService.showToaster('Role added successfully');
  //   });
  // }

  addRoleToEmployee() {

    const userId = this.empSelected[0];

    //  source of truth = UI selection
    const roleIds =
      this.roleSelected.length > 0
        ? this.roleSelected
        : this.roleselection.selected.map(r => r.id);

    if (roleIds.length === 0) {
      this.toasterService.showToaster('Please select role');
      return;
    }

    const requests = roleIds.map((roleId: any) =>
      this.authService.createVehicleUserAssociation(
        { userId, roleId },
        '',
        ''
      )
    );

    Promise.all(requests).then(() => {
      this.roleSelected = [];
      this.showAddButton = false;
      this.hasEverHadRole = true;
      this.loadRolesForEmployee(userId);
      this.toasterService.showToaster('Role added successfully');
    });
  }




  updateRoleToEmployee() {

    const userId = this.empSelected[0];

    //  UI se currently selected roles
    const selectedRoleIds = this.roleselection.selected.map(r => r.id);

    // jo roles DB me nahi hain → sirf wahi add hon
    const rolesToAdd = selectedRoleIds.filter(
      id => !this.originalRoleIds.includes(id)
    );

    if (rolesToAdd.length === 0) {
      this.toasterService.showToaster('No changes to update');
      this.showUpdateButton = false;
      return;
    }

    const requests = rolesToAdd.map(roleId =>
      this.authService.createVehicleUserAssociation(
        { userId, roleId },
        '',
        ''
      )
    );

    Promise.all(requests).then(() => {
      this.showUpdateButton = false;
      this.loadRolesForEmployee(userId);
      this.toasterService.showToaster('Roles updated successfully');
    });
  }




  //===
  //OnEmpTableCheckChanged
  // onEmpCheckChanged(row: PeriodicElement, event: any) {
  //   //console.log(event.checked);
  //   this.empSelected = [];
  //   this.showLoader = true;
  //   this.empselection.toggle(row);
  //   if (event.checked === true) {
  //     this.empSelected = this.empSelected.filter(
  //       (item: any) => item.id !== row.id
  //     );
  //     console.log("this.empSelected", this.empSelected);

  //     this.empSelected.push(row.uid);
  //     console.log("this.empSelected push", this.empSelected);
  //     this.action = 'Add';
  //     this.addToItemList();
  //   }
  //   else if (event.checked === false) {
  //     // console.log(event.checked);
  //     this.empSelected = this.empSelected.filter(
  //       (item: any) => item.id !== row.id
  //     );
  //     this.empSelected.splice(this.empSelected.indexOf(row.uid), 1);
  //     const RoleID = this.roleSelected.toString();
  //     this.action = 'Delete';
  //     //get uncheck roleName
  //     this.roleName = (this.roleOriginalData.filter(
  //       (x: any) =>
  //         x.id.includes(RoleID)
  //     )).map((item: any) => {
  //       return item.numberPlate
  //     });
  //     //console.log(this.roleName);
  //     // get uncheck userName 
  //     this.userName = (this.empOriginalData.filter(
  //       (x: any) =>
  //         x.id.includes(row.id)
  //     )).map((item: any) => {
  //       return item.name
  //     });

  //     console.log(this.userName);
  //     this.authService.getRoleUserForUserIDAndRoleID(RoleID, row.id.toString())
  //       .subscribe(data => {
  //         const docid = data.map((item: any) =>
  //           item.id);
  //         if (data.length >= 1) {
  //           if (this.action === 'Delete') {
  //             this.delete(docid.toString(), this.roleName.toString(), this.userName.toString());
  //           }

  //         }
  //       }
  //       )
  //   };
  // }

  //===
onEmpCheckChanged(row: any, event: MatCheckboxChange) {

  // ONLY for Role mode
  if (this.selectedRole !== 'user') return;

  if (!this.selectedRoleId) {
    this.toasterService.showToaster("Please select Role first");
    event.source.checked = false;
    return;
  }

  const roleId = this.selectedRoleId;
  const userId = row.uid;

  /*  CHECK */
  if (event.checked) {

    this.selectedEmployeesForRole.add(userId);

    //  If role had NO employees before -> Add button
    if (this.originalEmployeesForRole.size === 0) {
      this.showAddButton = true;
      this.showUpdateButton = false;
    } else {
      //  If role already had employees -> Update button
      this.showAddButton = false;
      this.showUpdateButton = true;
    }

    return;
  }

  /* UNCHECK -> direct delete */
  this.selectedEmployeesForRole.delete(userId);

  if (this.originalEmployeesForRole.has(userId)) {

    this.authService
      .getRoleUserForUserIDAndRoleID(roleId, userId)
      .pipe(take(1))
      .subscribe(docs => {

        if (!docs || docs.length === 0) return;

        Promise.all(
          docs.map((d: any) =>
            this.authService.RoleVehicleUserAssociation(d.id, '', '')
          )
        ).then(() => {

          this.toasterService.showToaster("Employee deleted from role ");

          this.originalEmployeesForRole.delete(userId);
          this.loadEmployeesForRole(roleId);
          this.buildDesignationForAllEmployees();
        });
      });
  }

  // after delete:
  this.showAddButton = false;
  this.showUpdateButton = false;
}



  addEmployeesToRole() {

  if (!this.selectedRoleId) {
    this.toasterService.showToaster("Please select Role first");
    return;
  }

  const roleId = this.selectedRoleId;
  const userIds = [...this.selectedEmployeesForRole];

  if (userIds.length === 0) {
    this.toasterService.showToaster("Please select employee");
    return;
  }

  const requests = userIds.map(userId =>
    this.authService.createVehicleUserAssociation({ userId, roleId }, '', '')
  );

  Promise.all(requests).then(() => {
    this.toasterService.showToaster("Role User Association Created successfully ");

    this.showAddButton = false;
    this.showUpdateButton = false;
    this.loadEmployeesForRole(roleId);

    this.buildDesignationForAllEmployees();
  });
}


updateEmployeesToRole() {

  if (!this.selectedRoleId) return;

  const roleId = this.selectedRoleId;
  const userIdsToAdd = [...this.selectedEmployeesForRole]
    .filter(uid => !this.originalEmployeesForRole.has(uid));

  if (userIdsToAdd.length === 0) {
    this.toasterService.showToaster("No changes to update");
    this.showUpdateButton = false;
    return;
  }

  const requests = userIdsToAdd.map(userId =>
    this.authService.createVehicleUserAssociation({ userId, roleId }, '', '')
  );

  Promise.all(requests).then(() => {
    this.toasterService.showToaster("Role updated successfully ");

    this.showUpdateButton = false;
    this.showAddButton = false;

    this.loadEmployeesForRole(roleId);
    this.buildDesignationForAllEmployees();
  });
}




  //===




  async addToItemList() {
    this.roleList = [];
    this.empList = [];
    this.roleList = [...this.roleList, ...this.roleSelected];
    this.empList = [...this.empList, ...this.empSelected];
    console.log(this.roleList);
    console.log(this.empList);
    const selectedRole = this.roleList.toString();
    const selectedUser = this.empList.toString();
    console.log("selectedUser", selectedUser);
    this.roleName = (this.roleOriginalData.filter(
      (x: any) =>
        x.id.includes(selectedRole)
    )).map((item: any) => {
      return item.numberPlate
    });

    // console.log(this.roleName);  
    this.userName = (this.empOriginalData.filter(
      (x: any) =>
        x.uid.includes(selectedUser)
    )).map((item: any) => {
      return item.name
    });

    console.log(this.userName);
    this.empSelected = [];
    this.roleSelected = [];
    this.roleList = [];
    this.empList = [];
    if (this.roleUserassociationForm) {
      this.roleUserassociationForm.controls['RoleID'].setValue(selectedRole.toString());
      this.roleUserassociationForm.controls['UserID'].setValue(selectedUser.toString());
    } else {
      console.error('roleUserassociationForm is not initialized!');
    }
    // this.roleUserassociationForm.controls['RoleId'].setValue(selectedRole.toString());
    // this.roleUserassociationForm.controls['UserID'].setValue(selectedUser.toString()); 
    this.action = 'Add';
    this.create(this.roleName.toString(), this.userName.toString());

  }

  // submitForm(roleName:string,userName:string) {    
  //     if(roleName!=="" && userName!=="")
  //     {
  //       this.create(roleName,userName);
  //     }
  //     else
  //     {
  //       this.toasterService.showToaster('Vehicle User not selected');
  //       this.resetForm();
  //       this.empList='';
  //       this.roleList='';

  //     }


  // }


  create(roleName: string, userName: string) {
    console.log("this.roleUserassociationForm.value", this.roleUserassociationForm.value);
    this.authService
      .createVehicleUserAssociation(<any>this.roleUserassociationForm.value, roleName, userName)
      .then(success => {
        //  this.showLoader = false;
        if (success) {
          //  this.resetForm();    
        }
      })
      .catch(() => {
        // this.showLoader = false;
      });

  }
  Cancel() {
    this.resetForm();
  }

  delete(docid: string, roleName: string, userName: string) {
    this.authService.RoleVehicleUserAssociation(docid.toString(), roleName.toString(), userName.toString()).then(success => {
      if (success) {
        this.showLoader = false;
        this.toasterService.showToaster("deleted from Role User Association");
        //  this.resetForm();
      }
    }).catch(() => {
      this.showLoader = false;
    });



  }





  resetForm() {

    this.selectedrow = "";
    this.selectedrow1 = "";
    this.roleselection.clear();
    this.empselection.clear();
    if (this.displayedColumns1.includes("select1")) {
      this.displayedColumns1.splice(0, 1);

    }
    if (this.displayedColumns.includes("select")) {
      this.displayedColumns.splice(0, 1);

    }



  }
  /** Whether the number of selected elements matches the total number of rows. */
  isAllSelected() {
    const numSelected = this.roleselection.selected.length;
    const numRows = this.roledataSource.data.length;
    return numSelected === numRows;

  }
  isAllSelected1() {
    const numSelected = this.empselection.selected.length;
    const numRows = this.empdataSource.data.length;
    return numSelected === numRows;

  }

  toggleAllRows() {
    //console.log('roledataSource', this.roledataSource);
    if (this.isAllSelected()) {
      this.roleselection.clear();
      this.roleSelected = [];
    } else {
      this.roleselection.select(...  this.roledataSource.data);
      this.roleSelected = this.roledataSource.data.slice();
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

  //     return `${this.roleselection.isSelected(row) ? 'deselect' : 'select'} row ${
  //       row
  //       }`; 
  //   }



  // }

  // RoleClick(element: PeriodicElement) {
  //   console.log("element", element);
  //   this.roleSelected = [];
  //   this.roleselection.select(element.id);
  //   this.selectedrow1 = element.id;
  //   this.selectedrow = "";
  //   // if(!this.displayedColumns.includes("select")){
  //   console.log("roleSelected", this.roleSelected);
  //   this.roleSelected = this.roleSelected.filter(
  //     (item: any) => item.id !== element.id
  //   );
  //   this.roleSelected.push(element.id);
  //   console.log("roleSelected", this.roleSelected);

  //   var empcol = "select1";
  //   const index = this.displayedColumns1.indexOf(empcol);
  //   if (index > -1) {
  //     // only splice array when item is found
  //     // this.displayedColumns1.splice(index, 1); // 2nd parameter means remove one item only
  //   } else {
  //     this.displayedColumns1.splice(0, 0, empcol);
  //     // this.displayedColumns.push(col);
  //   }

  //   if (this.displayedColumns.includes("select")) {
  //     this.displayedColumns.splice(0, 1);
  //   }
  //   this.GetUserVehicle(element.id, 'emp');

  //   //console.log(this.roleSelected);

  //   // } 
  // }

  //===
  RoleClick(role: any) {
    // only when Role mode active
    if (this.selectedRole !== 'user') return;

    this.selectedRoleId = role.id;
    this.selectedRoleRow = role;

    // highlight role row
    this.selectedrow1 = role.id;

    // clear employees UI selection
    this.empselection.clear();
    this.selectedEmployeesForRole.clear();
    this.originalEmployeesForRole.clear();

    // employee table checkbox column enable
    if (!this.displayedColumns1.includes("select1")) {
      this.displayedColumns1 = ['select1', 'profileImg', 'name', 'designation'];
    }

    // load employees assigned to this role
    this.loadEmployeesForRole(role.id);
  }


  loadEmployeesForRole(roleId: string) {

    this.authService.getUserByRole(roleId).pipe(take(1)).subscribe((data: any[]) => {

      // const userIds = (data || []).map(x => x.userId);
      const userIds = (data || []).map(x => x.userId || x.UserID);


      this.originalEmployeesForRole = new Set(userIds);
      this.selectedEmployeesForRole = new Set(userIds);

      // apply selection in UI
      this.empselection.clear();
      const matched = this.empOriginalData.filter(e =>
        e.uid && this.selectedEmployeesForRole.has(e.uid)
      );
      this.empselection.select(...matched);

      // button state reset
      this.showAddButton = false;
      this.showUpdateButton = false;

    });
  }

  //===

  // EmpClick(element: PeriodicElement) {
  //   console.log("EmpClick", element);

  //   const n = element.id;
  //   this.empSelected = [];
  //   this.selectedrow = element.uid;
  //   this.selectedrow1 = "";
  //   //this.roleselection.toggle(element); 
  //   // if(!this.displayedColumns1.includes("select1")){

  //   //===
  //   this.showAddButton = false;
  //   this.showUpdateButton = false;

  //   // check karo employee ke paas role already hai ya nahi
  //   this.authService.getRoleByUser(element.uid).subscribe(data => {
  //     if (data && data.length > 0) {
  //       this.showUpdateButton = true;
  //     } else {
  //       this.showAddButton = false; // role checkbox pe hi aayega
  //     }
  //   });
  //   //===
  //   console.log("empSelected", this.empSelected);
  //   this.empSelected = this.empSelected.filter(
  //     (item: any) => item.id !== element.id

  //   );
  //   // if(!this.empSelected.contains(element.id)){
  //   this.empSelected.push(element.uid);
  //   // }

  //   var vehiclecol = "select"
  //   const index = this.displayedColumns.indexOf(vehiclecol);
  //   if (index > -1) {
  //     // only splice array when item is found
  //     //this.displayedColumns.splice(index, 1); // 2nd parameter means remove one item only
  //   } else {
  //     this.displayedColumns.splice(0, 0, vehiclecol);
  //     // this.displayedColumns.push(col);
  //   }
  //   if (this.displayedColumns1.includes("select1")) {
  //     this.displayedColumns1.splice(0, 1);

  //   }
  //   this.GetUserVehicle(element.uid, 'role');
  //   // this.sortfunction();
  //   //console.log(this.empSelected);


  //   // }
  // }

  //===
  EmpClick(row: any) {

    // select employee
    this.empselection.clear();
    this.empselection.select(row);
    this.empSelected = [row.uid];

    //  IMPORTANT: role checkbox column ON
    this.displayedColumns = ['select', 'roleName', 'roleDescription'];

    // reset role selection
    this.roleselection.clear();
    this.showAddButton = false;
    this.showUpdateButton = false;

    // load roles for employee
    this.loadRolesForEmployee(row.uid);
  }



  // loadRolesForEmployee(userId: string) {

  //   this.roleselection.clear();

  //   this.authService.getRoleByUser(userId).subscribe(data => {

  //     if (!data || data.length === 0) {
  //       return;
  //     }

  //     // Firestore se assigned RoleIDs
  //     const assignedRoleIds = data.map((x: any) => x.RoleID);

  //     // role master se match
  //     const matchedRoles = this.roleOriginalData.filter(role =>
  //       assignedRoleIds.includes(role.id)
  //     );

  //     // 🔥 checkbox checked
  //     this.roleselection.select(...matchedRoles);
  //   });
  // }
  loadRolesForEmployee(userId: string) {

    this.authService.getRoleByUser(userId).subscribe(associations => {

      this.roleselection.clear();
      this.pendingAddRoleIds = [];
      this.roleSelected = [];

      this.originalRoleIds = associations?.map(a => a['roleId']) || [];

      //  IMPORTANT FLAG
      this.hasEverHadRole = this.originalRoleIds.length > 0;

      if (this.originalRoleIds.length === 0) {
        this.showAddButton = false;
        this.showUpdateButton = false;
        this.updateEmployeeDesignationUI(userId, []);
        return;
      }

      const matchedRoles = this.roleOriginalData.filter(role =>
        this.originalRoleIds.includes(role.id)
      );

      this.roleselection.select(...matchedRoles);

      this.showAddButton = false;
      this.showUpdateButton = false;

      this.updateEmployeeDesignationUI(userId, matchedRoles);
    });
  }






  refreshEmployeeDesignation(userUid: string, designationId: string) {

    const emp = this.empOriginalData.find(e => e.uid === userUid);
    if (!emp) return;
    emp.designationId = designationId;
    this.empdataSource.data = [...this.empOriginalData];
  }

  updateEmployeeDesignationUI(userId: string, roles: AuthorizarionRole[]) {

    const emp = this.empOriginalData.find(e => e.uid === userId);
    if (!emp) return;

    (emp as any).uiDesignation = roles.map(r => r.roleName).join(', ');

    // force material refresh
    this.empdataSource.data = [...this.empOriginalData];
  }


  //===

  GetUserVehicle(id: string, type: string) {
    console.log("GetUserVehicle", id, type);

    this.roleselection.clear();
    this.empselection.clear();
    if (type == 'role') {
      this.UserList1 = [];
      this.authService.getRoleByUser(id).subscribe(data => {
        console.log("getRoleByUser", data);

        this.roleList = data;
        // console.log(this.roleList)  ;     
        if (this.roleList.length >= 1) {
          const Vehicle = (data.map((item: any) =>
            item.roleId)).flat();
          console.log("Vehicle", Vehicle);
          console.log("roleOriginalData", this.roleOriginalData);
          if (Vehicle.length >= 1) {
            for (var j = 0; j < Vehicle.length; j++) {

              this.roleList1 = this.roleOriginalData.filter(
                (x: any) =>
                  x.id.includes(Vehicle[j])
              );
              console.log("roleList1", this.roleList1);
              if (this.roleList1) {
                this.roleselection.select(... this.roleList1);
                this.vehiclesortfunction();
              }
              else {
                this.roleselection.clear();
              }

            }

          }

        } else {
          this.roleselection.clear();
        }

      });
    }
    else {

      this.authService.getUserByRole(id).subscribe(data => {
        // console.log('users:',data);
        this.UserList = data;
        console.log("UserList", this.UserList);

        //Selected Users for checked vehicle
        if (this.UserList.length >= 1) {
          const user = (data.map((item: any) =>
            item.userId)).flat();
          console.log("user", user);
          console.log("empOriginalData", this.empOriginalData);

          if (user.length >= 1) {

            for (var j = 0; j < user.length; j++) {
              //console.log(user[j]);
              this.UserList1 = this.empOriginalData.filter(
                (x: any) =>
                  x.uid.includes(user[j])
              );
              console.log("UserList1", this.UserList1);
              this.empselection.select(... this.UserList1);

              this.empsortfunction();

            }


          }
        }
        else {
          this.empselection.clear();
        }
      });

    }

  }
  empsortfunction() {

    this.selectedEmp = this.empdataSource.data.filter(
      row => this.empselection.selected.includes(row)
    );

    this.empdataSource.data = this.empdataSource.data.filter(
      row => !this.empselection.selected.includes(row)
    );


    this.empdataSource.data = [... this.selectedEmp].concat(this.empdataSource.data);

  }
  vehiclesortfunction() {

    this.selectedroleName = this.roledataSource.data.filter(
      row => this.roleselection.selected.includes(row)
    );

    this.roledataSource.data = this.roledataSource.data.filter(
      row => !this.roleselection.selected.includes(row)
    );


    this.roledataSource.data = [... this.selectedroleName].concat(this.roledataSource.data);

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

  // getNameById(designation: any) {
  //   let vehData = this.desiOptions.find((value: any) => value?.id === designation)
  //   // console.log("vehData",vehData.value);
  //   return vehData?.['value'];
  // }
  //===

  getNameById(designationIds: string) {
    if (!designationIds) return '';

    return designationIds
      .split(',')
      .map(id => this.desiOptions.find(d => d['id'] === id.trim())?.['value'])
      .filter(Boolean)
      .join(', ');
  }

  //===

  applySearch() {
    const searchValue = this.searchValue.trim().toLowerCase();

    if (searchValue !== '') {

      const rolefilteredData = this.roleOriginalData;
      // this.columnFilteringEnabled && this.activeFilters.length > 0
      //   ? this.roledataSource.filteredData
      //   : this.roleOriginalData;

      const empfilteredData = this.empOriginalData;
      // this.columnFilteringEnabled && this.activeFilters.length > 0
      //   ? this.empdataSource.filteredData
      //   : this.empOriginalData;


      const rolefilteredAndSearchedData = rolefilteredData.filter(data =>
        Object.values(data).some(value =>
          value?.toString().toLowerCase().includes(searchValue)
        )
      );


      const empfilteredAndSearchedData = empfilteredData.filter(data =>
        Object.values(data).some(value =>
          value?.toString().toLowerCase().includes(searchValue)
        )
      );
      console.log(rolefilteredAndSearchedData);
      console.log(empfilteredAndSearchedData);
      this.roledataSource.data = rolefilteredAndSearchedData;
      this.empdataSource.data = empfilteredAndSearchedData;
      if (rolefilteredAndSearchedData.length === 0) {
        this.roledataSource.data = this.roleOriginalData;
      }


      if (empfilteredAndSearchedData.length === 0) {
        this.empdataSource.data = this.empOriginalData;
      }



    }
    else {
      this.roledataSource.data = this.roleOriginalData;
      this.empdataSource.data = this.empOriginalData;
    }
  }

}


const ELEMENT_DATA: AuthorizarionRole[] = [
  {
    roleName: 'Admin',
    roleDescription: 'Admin',
    id: '',
    status: '',
    designationId: ''
  },
  {
    roleName: 'User',
    roleDescription: 'User',
    id: '',
    status: '',
    designationId: ''
  },
];