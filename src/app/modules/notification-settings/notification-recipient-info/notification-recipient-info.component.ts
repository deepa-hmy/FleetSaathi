import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { Component, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogConfig, MatDialog } from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import { Subscription, combineLatest } from 'rxjs';
import { CustomizerSettingsService } from 'src/app/components/customizer-settings/customizer-settings.service';
import { NotificationRecipient, NotificationRecipientMaster, NotificationService } from 'src/app/shared/components/notification/notification.service';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { NotificationRecipientViewModel, NotificationRecipientGridModel, NotificationSettingViewModel, RoleInfo, UserInfo, NotificationType } from 'src/app/shared/interfaces/notification-master';
import { NotificationAddEditWithUserRolesComponent } from '../notification-add-edit-with-user-roles/notification-add-edit-with-user-roles.component';
import { log } from 'console';

@Component({
  selector: 'app-notification-recipient-info',
  templateUrl: './notification-recipient-info.component.html',
  styleUrls: ['./notification-recipient-info.component.scss']
})
export class NotificationRecipientInfoComponent {

  subscriptions: Array<Subscription> = [];
  notificationRecipientInfo: NotificationRecipientViewModel[] = [];
  dataSource = new MatTableDataSource<NotificationRecipientGridModel>;
  displayedColumns: string[] = [
    'notificationName',
    'Dashboard',
    'Email',
    'SMS',
    'WhatsApp',
  ];
  columnFilteringEnabled: boolean = false;
  notificationRecipients: NotificationRecipientGridModel[] = [];
  searchTerm = '';
  private subscription: Subscription;

  constructor(
    public notificationService: NotificationService,
    public dialogRef: MatDialogRef<NotificationRecipientInfoComponent>
    , @Inject(MAT_DIALOG_DATA) public data: NotificationSettingViewModel
    , public themeService: CustomizerSettingsService
    , public dialog: MatDialog,
  ) {
    console.log("this.data",this.data);
  }

  close() {
    this.dialogRef.close();
  }

  toggleRTLEnabledTheme() {
    this.themeService.toggleRTLEnabledTheme();
  }

  async ngOnInit() {
    this.subscription = combineLatest({
      notificationData: this.notificationService.getAllNotificationMaster(),
      notificationRecipientMasterInfo: this.notificationService.notificationRecipientMaster$,
      employees: this.notificationService.getAllEmployees(),
      roles: this.notificationService.getAllrolesMaster(),
    }).subscribe(({ notificationData, employees, roles, notificationRecipientMasterInfo }) => {
      console.log("notificationData",notificationData);
      console.log("employees",employees);
      console.log("roles",roles);
      console.log("notificationRecipientMasterInfo",notificationRecipientMasterInfo);
      
      this.notificationRecipients = [];
      notificationData = notificationData.filter(x => x?.['moduleId'] == this?.data?.notificationId);
      console.log("notificationData",notificationData);
      
      notificationData.forEach(x => {
        let notificationRecipientGridModel: NotificationRecipientGridModel = {
          notificationId: x?.['id'],
          notificationName: x?.['notificationName'],
          dashboardUsers: this.getNotificationUserRecipients(x?.['id'], employees, roles, NotificationType.DashBoard, notificationRecipientMasterInfo),
          dashboardRoles: this.getNotificationRoleRecipients(x?.['id'], employees, roles, NotificationType.DashBoard, notificationRecipientMasterInfo),
          emailUsers: this.getNotificationUserRecipients(x?.['id'], employees, roles, NotificationType.Email, notificationRecipientMasterInfo),
          emailRoles: this.getNotificationRoleRecipients(x?.['id'], employees, roles, NotificationType.Email, notificationRecipientMasterInfo),
          smsUsers: this.getNotificationUserRecipients(x?.['id'], employees, roles, NotificationType.SMS, notificationRecipientMasterInfo),
          smsRoles: this.getNotificationRoleRecipients(x?.['id'], employees, roles, NotificationType.SMS, notificationRecipientMasterInfo),
          whatsAppUsers: this.getNotificationUserRecipients(x?.['id'], employees, roles, NotificationType.WhatsApp, notificationRecipientMasterInfo),
          whatsAppRoles: this.getNotificationRoleRecipients(x?.['id'], employees, roles, NotificationType.WhatsApp, notificationRecipientMasterInfo),
          moduleId: x['moduleId'],
          NotificationRecipientPermissionId: '',
        }
        console.log("notificationRecipientGridModel",notificationRecipientGridModel);        
        this.notificationRecipients.push(notificationRecipientGridModel);
      });
      console.log('this.notificationRecipients', this.notificationRecipients);
      this.dataSource = new MatTableDataSource<NotificationRecipientGridModel>(this.notificationRecipients);
    });
    this.dataSource = new MatTableDataSource<NotificationRecipientGridModel>(this.notificationRecipients);
  }

  getNotificationUserRecipients(notificationId: string, employees: any, roles: any, notificationType: NotificationType, notificationRecipientMaster : NotificationRecipientMaster | undefined) {
    let userInfoArray: UserInfo[] = [];
    let notificationData = notificationRecipientMaster?.notificationRecipientUsers.filter((x): x is NotificationRecipient => x.notificationId == notificationId &&
      (
        (x.allowDashboard && notificationType == NotificationType.DashBoard) ||
        (x.allowEmail && notificationType == NotificationType.Email) ||
        (x.allowSMS && notificationType == NotificationType.SMS) ||
        (x.allowWhatsApp && notificationType == NotificationType.WhatsApp)
      )
    );
    if (notificationData != undefined) {
      notificationData?.forEach(notification => {
        let employee = employees.find((x: any) => x?.['uid'] == notification?.userIdOrRoleId);
        let userInfo: UserInfo = {
          userId: employee?.['id'],
          userImage: employee?.profileImg,
          userName: employee?.['name']
        }
        userInfoArray.push(userInfo);
      })
      return userInfoArray;
    }
    return [];
  }

  getNotificationRoleRecipients(notificationId: string, employees: any, roles: any, notificationType: NotificationType, notificationRecipientMaster: NotificationRecipientMaster | undefined) {
    let roleInfoArray: RoleInfo[] = [];
    let notificationData = notificationRecipientMaster?.notificationRecipientRoles.filter((x): x is NotificationRecipient => x.notificationId == notificationId &&
      (
        (x.allowDashboard && notificationType == NotificationType.DashBoard) ||
        (x.allowEmail && notificationType == NotificationType.Email) ||
        (x.allowSMS && notificationType == NotificationType.SMS) ||
        (x.allowWhatsApp && notificationType == NotificationType.WhatsApp)
      )
    );
    if (notificationData != undefined) {
      notificationData.forEach(notification => {
        let role = roles.find((x: any) => x['id'] == notification?.userIdOrRoleId);
        let roleInfo: RoleInfo = {
          roleId: role['id'],
          roleIcon: 'assets/img/user/user12.jpg',
          roleName: role['roleName']
        }
        roleInfoArray.push(roleInfo);
      })
      return roleInfoArray;
    }
    return [];
  }

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  // set table columns
  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'notificationName',
      header: 'Alert Title',
      cell: (element: NotificationRecipientGridModel) => ``,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'Dashboard',
      header: 'Dashboard',
      cell: (element: NotificationRecipientGridModel) => ``,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'Email',
      header: 'Email',
      cell: (element: NotificationRecipientGridModel) => ``,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'SMS',
      header: 'SMS',
      cell: (element: NotificationRecipientGridModel) => ``,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'WhatsApp',
      header: 'WhatsApp',
      cell: (element: NotificationRecipientGridModel) => ``,
      sortable: true,
      filterable: true,
      width: '100px',
    }
  ];

  // Filter Table data from search
  handleSearch() {
    const searchRegExp = new RegExp(this.searchTerm, 'i');
  
    const searchInData = (data: NotificationRecipientGridModel): boolean => {
      // Check if the search term matches the current data
      const matches = searchRegExp.test(data.notificationName);
  
      // Check roles for matches
      const dashboardRoleNameMatch = data.dashboardRoles ? data.dashboardRoles.some(x => searchRegExp.test(x.roleName)) : false;
      const whatsAppRoleNameMatch = data.whatsAppRoles ? data.whatsAppRoles.some(x => searchRegExp.test(x.roleName)) : false;
      const smsRoleNameMatch = data.smsRoles ? data.smsRoles.some(x => searchRegExp.test(x.roleName)) : false;
      const emailRoleNameMatch = data.emailRoles ? data.emailRoles.some(x => searchRegExp.test(x.roleName)) : false;
  
      // Check users for matches
      const dashboardUserNameMatch = data.dashboardUsers ? data.dashboardUsers.some(x => searchRegExp.test(x.userName)) : false;
      const whatsAppUserNameMatch = data.whatsAppUsers ? data.whatsAppUsers.some(x => searchRegExp.test(x.userName)) : false;
      const smsUserNameMatch = data.smsUsers ? data.smsUsers.some(x => searchRegExp.test(x.userName)) : false;
      const emailUserNameMatch = data.emailUsers ? data.emailUsers.some(x => searchRegExp.test(x.userName)) : false;
  
      // Return true if either the current data matches or any child matches
      return matches ||
        dashboardRoleNameMatch ||
        whatsAppRoleNameMatch ||
        smsRoleNameMatch ||
        emailRoleNameMatch ||
        dashboardUserNameMatch ||
        whatsAppUserNameMatch ||
        smsUserNameMatch ||
        emailUserNameMatch;
    };
  
    this.dataSource.data = this.notificationRecipients.filter(searchInData);
  }  

  // Open Create Document Dialog
  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = this.data;
    dialogConfig.width = "600px";

    const dialogRef = this.dialog.open(
      NotificationAddEditWithUserRolesComponent,
      dialogConfig,
    );
  }


  //#region Paging
  getPageSizeOptions(): number[] {
    if (this.dataSource.data.length < 20) {
      return [20];
    } else if (
      20 < this.dataSource.data.length &&
      this.dataSource.data.length < 50
    ) {
      return [20, this.dataSource.data.length];
    } else if (
      50 < this.dataSource.data.length &&
      this.dataSource.data.length < 100
    ) {
      return [20, 50, this.dataSource.data.length];
    } else {
      return [20, 50, 100, this.dataSource.data.length];
    }
  }
  //#endregion

  //#region Common Functions
  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
  //#endregion

}