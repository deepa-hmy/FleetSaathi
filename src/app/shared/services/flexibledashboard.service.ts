import { Injectable, OnInit } from '@angular/core';
import { Firestore, addDoc, collection, collectionData, deleteDoc, doc, updateDoc } from '@angular/fire/firestore';
import { GridsterConfig, GridsterItem } from 'angular-gridster2';
import { UUID } from 'angular2-uuid';
import { BehaviorSubject, Observable, skip } from 'rxjs';
import { AuthService } from './auth.service';
import { User } from '@angular/fire/auth';
import { BackendService } from './backend.service';

export interface CheckBoxFields {
  isChecked: boolean;
  typeOfWidget: string
}

export interface DashboardLayout {
  id: string,
  _name: string,
  _layout: GridsterItem[],
  _sharedUsers: object[],
  _owner: string | null | undefined,
  roles: string
}


@Injectable({
  providedIn: 'root'
})
export class FlexibleDashboardService {
  private selectedDashboard: string = 'Default (System)';
  private user!: User | null;
  canAdd = new BehaviorSubject<boolean>(false);
  canEdit = new BehaviorSubject<boolean>(false);
  canView = new BehaviorSubject<boolean>(false);
  canShare = new BehaviorSubject<boolean>(false);
  canDelete = new BehaviorSubject<boolean>(false);
  isSetDefault = new BehaviorSubject<boolean>(false);

  public myuserName!: string | null | undefined;
  public userDashboardRoles: any;
  constructor(private fireStore: Firestore, private auth: AuthService,
    private backendService: BackendService) {
    this.auth.user$.pipe(skip(1)).subscribe(user => {
      this.user = user;
      this.myuserName = user?.email;
    })
    this.getUsersRoles().subscribe((usersRoles) => {
      const roleId = usersRoles.find(x => x['userId'] == this.user?.uid)?.['roleId']
      this.getRolesAuthorization().subscribe(allroles => {
        this.userDashboardRoles = allroles.filter(x => x['roleId'] == roleId && x['module'] == "Dashboard")[0];
        console.log(this.userDashboardRoles);
        this.setUserAccess();
      });
    })
  }

  checkBoxFields: CheckBoxFields = {
    isChecked: true,
    typeOfWidget: ''
  }
  totalSales!: boolean
  totalOrders!: boolean;
  totalCustomers!: boolean;
  audienceOverview!: boolean;
  visitByDay!: boolean;
  impression!: boolean;
  activityTimeline!: boolean
  revenueStatus!: boolean;
  rating!: boolean;
  livevisitOnSales!: boolean
  salesByLocation!: boolean;
  newCustomers!: boolean;
  recentOrders!: boolean;
  teamMembersList!: boolean;
  bestSellingProduct!: boolean;
  dashboardUsers: object[] = [{}];
  dashboards: DashboardLayout[] = []

  public optionsUnLocked: GridsterConfig = {
    pushItems: true,
    minCols: 6,
    maxCols: 6,
    minRows: 58,
    maxRows: 58,
    fixedRowHeight: 120,
    setGridSize: true,
    mobileBreakpoint: 0,
    gridType: 'fit',
    resizable: {
      enabled: true
    },
    draggable: {
      delayStart: 0,
      enabled: true
    }
  };

  public optionsLocked: GridsterConfig = {
    pushItems: true,
    minCols: 6,
    maxCols: 6,
    minRows: 58,
    maxRows: 58,
    fixedRowHeight: 120,
    setGridSize: true,
    mobileBreakpoint: 0,
    gridType: 'fit',
    resizable: {
      enabled: false
    },
    draggable: {
      delayStart: 0,
      enabled: false
    },
  };

  public initialLayout: GridsterItem[] = [
    {
      x: 0, y: 0, rows: 2, cols: 2, id: UUID.UUID(), label: 'ecommerce-sales',
      minItemRows: 2, minItemCols: 2, maxItemRows: 4, maxItemCols: 4
    },
    {
      x: 0, y: 0, rows: 2, cols: 2, id: UUID.UUID(), label: 'ecommerce-totalcustomers',
      minItemRows: 2, minItemCols: 2, maxItemRows: 4, maxItemCols: 4
    },
    {
      x: 0, y: 0, rows: 2, cols: 2, id: UUID.UUID(), label: 'ecommerce-totalorders',
      minItemRows: 2, minItemCols: 2, maxItemRows: 4, maxItemCols: 4
    },
    {
      x: 0, y: 2, rows: 6, cols: 6, id: UUID.UUID(), label: 'audience-overview',
      minItemRows: 6, minItemCols: 6, maxItemRows: 8, maxItemCols: 8
    },
    {
      x: 0, y: 8, rows: 8, cols: 4, id: UUID.UUID(), label: 'visits-by-day',
      minItemRows: 8, minItemCols: 4, maxItemRows: 10, maxItemCols: 6
    },
    {
      x: 0, y: 8, rows: 2, cols: 2, id: UUID.UUID(), label: 'ecommerce-impressions',
      minItemRows: 2, minItemCols: 2, maxItemRows: 4, maxItemCols: 4
    },
    {
      x: 0, y: 10, rows: 6, cols: 2, id: UUID.UUID(), label: 'ecommerce-activity-timeline',
      minItemRows: 6, minItemCols: 2, maxItemRows: 8, maxItemCols: 4
    },
    {
      x: 0, y: 14, rows: 4, cols: 6, id: UUID.UUID(), label: 'revenue-status',
      minItemRows: 4, minItemCols: 6, maxItemRows: 6, maxItemCols: 8
    },
    {
      x: 0, y: 20, rows: 2, cols: 6, id: UUID.UUID(), label: 'ecommerce-ratings',
      minItemRows: 2, minItemCols: 6, maxItemRows: 4, maxItemCols: 8
    },
    {
      x: 0, y: 22, rows: 5, cols: 6, id: UUID.UUID(), label: 'live-visits-on-our-site',
      minItemRows: 5, minItemCols: 6, maxItemRows: 7, maxItemCols: 8
    },
    {
      x: 0, y: 27, rows: 7.5, cols: 6, id: UUID.UUID(), label: 'sales-by-locations',
      minItemRows: 7.5, minItemCols: 6, maxItemRows: 9.5, maxItemCols: 8
    },
    {
      x: 0, y: 34.5, rows: 5, cols: 6, id: UUID.UUID(), label: 'new-customers',
      minItemRows: 5, minItemCols: 6, maxItemRows: 7, maxItemCols: 8
    },
    {
      x: 0, y: 39.5, rows: 6.5, cols: 6, id: UUID.UUID(), label: 'recent-orders',
      minItemRows: 6.5, minItemCols: 6, maxItemRows: 13, maxItemCols: 12
    },
    {
      x: 0, y: 44.5, rows: 5, cols: 6, id: UUID.UUID(), label: 'team-members-list',
      minItemRows: 5, minItemCols: 6, maxItemRows: 10, maxItemCols: 12
    },
    {
      x: 0, y: 50, rows: 6, cols: 6, id: UUID.UUID(), label: 'best-selling-products',
      minItemRows: 6, minItemCols: 6, maxItemRows: 12, maxItemCols: 12
    },
  ];

  addItem(): void {
    this.layout.value.push({
      cols: 5,
      rows: 5,
      id: UUID.UUID(),
      x: 0,
      y: 0
    })
  }

  dashboardList: DashboardLayout[] = [
    {
      id: '',
      _name: 'Default (System)',
      _layout: this.initialLayout,
      _sharedUsers: [{}],
      _owner: 'default',
      roles: ''
    }
  ];

  sharedDashboardList: any[] = [];

  private layout = new BehaviorSubject<GridsterItem[]>(this.initialLayout)


  get layout$(): Observable<GridsterItem[]> {
    return this.layout.asObservable()
  }

  setLayout(value: GridsterItem[]) {
    this.layout.next(value);
  }

  get selectDashboard() {
    return this.selectedDashboard
  }

  set selectDashboard(value: string) {
    this.selectedDashboard = value;
  }

  updateDashboard(checkBoxFields: CheckBoxFields) {
    if (!checkBoxFields.isChecked) {
      this.deleteItemByLabel(checkBoxFields.typeOfWidget)
    }
    else {
      this.addItemByLabel(checkBoxFields.typeOfWidget)
    }
    this.setLayout(this.layout.value)
  }

  deleteItemById(id: string): void {
    const item = this.layout.value.find(d => d['id'] == id);
    if (item != undefined)
      this.layout.value.splice(this.layout.value.indexOf(item), 1);
  }

  deleteItemByLabel(label: string): void {
    console.log('delete item by label', label);
    const item = this.layout.value.find(d => d['label'] == label);
    if (item != undefined)
      this.layout.value.splice(this.layout.value.indexOf(item), 1);
  }

  addItemByLabel(label: string): void {
    const loadDashboards = this.getDashboardFromDatabase()
    loadDashboards.subscribe((dashboards) => {
      const filteredDashboard = dashboards.find((x: { [x: string]: any; }) => x['_name'] == this.selectDashboard)
      if (filteredDashboard != undefined) {
        const item = filteredDashboard['_layout'].find((d: { [x: string]: string; }) => d['label'] == label)
        if (item != undefined)
          this.layout.value.push(item)
      }
    })
  }


  private isToggled = new BehaviorSubject<boolean>(false)


  get isToggled$(): Observable<boolean> {
    return this.isToggled.asObservable();
  }

  toggle() {
    this.isToggled.next(!this.isToggled.value)
  }

  private isMainHeaderActive = new BehaviorSubject<boolean>(true);

  get isMainHeaderActive$(): Observable<boolean> {
    return this.isMainHeaderActive.asObservable()
  }

  toggleMainHeaderActive() {
    this.isMainHeaderActive.next(!this.isMainHeaderActive.value)
  }

  private isDashboardActive = new BehaviorSubject<boolean>(false);

  get isDashboardActive$(): Observable<boolean> {
    return this.isDashboardActive.asObservable();
  }

  toggleIsDashboardActive() {
    this.isDashboardActive.next(!this.isDashboardActive.value)
  }

  private editDashboardValues = new BehaviorSubject<any>({ gridsterConfigOptions: this.optionsLocked, lockedDashboard: true });

  get editDashboardValues$(): Observable<any> {
    return this.editDashboardValues.asObservable()
  }

  setEditDashboardValues(dashboardValues: any) {
    this.editDashboardValues.next(dashboardValues)
  }

  private sharedSelectedDashboard = new BehaviorSubject<any>('');

  get sharedDashboardValue$(): Observable<any> {
    return this.sharedSelectedDashboard.asObservable();
  }

  setSharedSelectedDashboard(selectedDashboard: string) {
    this.sharedSelectedDashboard.next(selectedDashboard)
  }

  private showMainHeader = new BehaviorSubject<boolean>(false);

  get showMainHeader$(): Observable<boolean> {
    return this.showMainHeader.asObservable();
  }

  toggleShowMainHeader() {
    this.showMainHeader.next(!this.showMainHeader.value)
  }

  /*Firebase CRUD Operation*/

  addDashboardToDatabase(dashboardName: string) {
    const dashboardLayout: DashboardLayout = {
      id: '',
      _name: dashboardName,
      _layout: this.layout.value,
      _sharedUsers: this.dashboardUsers,
      _owner: this.myuserName,
      roles: ''
    }
    this.backendService.addDocument('dashboards_layouts', dashboardLayout);
  }

  deleteDashboardFromDatabase(dashboardId: string) {
    this.backendService.deleteDocument('dashboards_layouts', dashboardId);
  }

  getDashboardFromDatabase() {
    const dashboardLayouts = this.backendService.getCollection('dashboards_layouts')
    return dashboardLayouts;
  }

  updateDashboardToDatabase(dashboardlayout: any) {
    if (dashboardlayout != undefined) {
      this.backendService.updateDocument('dashboards_layouts', dashboardlayout.id, dashboardlayout)
    }
  }

  getMyDashboards() {
    this.getDashboardFromDatabase().subscribe((dashboardLayouts: any[]) => {
      this.dashboards = dashboardLayouts.filter(dashboard => dashboard['_owner'] == this.myuserName
        && dashboard['_name'] != "")
      for (let i = 0; i < this.dashboards.length; i++) {
        if (this.dashboardList.find(x => x._name == this.dashboards[i]._name) == null) {
          this.dashboardList.push(this.dashboards[i])
        }
      }
    })
    return this.dashboardList;
  }

  getSharedDashboards() {
    this.getDashboardFromDatabase().subscribe((dashboardLayouts) => {
      this.sharedDashboardList = dashboardLayouts.filter(dashboard => dashboard['_owner'] != this.myuserName &&
        dashboard['_sharedUsers'].includes((x: any) => x['name'] == this.myuserName) && dashboard['_name'] != "")
    })
    return this.sharedDashboardList;
  }

  getUsersList() {
    return this.backendService.getCollection('users')
  }

  getUsersRoles() {
    return this.backendService.getCollection('userRoleAssociation')
  }

  getRolesAuthorization() {
    return this.backendService.getCollection('rolesBasedAuthorization');
  }
  setUserAccess() {
    this.canAdd?.next(this.stringToBoolean(this.userDashboardRoles?.['canAdd']));
    this.canEdit.next(this.stringToBoolean(this.userDashboardRoles?.['canEdit']));
    this.canDelete.next(this.stringToBoolean(this.userDashboardRoles?.['canDelete']));
    this.canView.next(this.stringToBoolean(this.userDashboardRoles?.['canView']));
    this.canShare.next(this.stringToBoolean(this.userDashboardRoles?.['canShare']));
  }
  stringToBoolean(str: string): boolean {
    return str == "true" ? true : false;
  }
}
