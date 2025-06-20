import { LiveAnnouncer } from '@angular/cdk/a11y';
import { SelectionModel } from '@angular/cdk/collections';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort, Sort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { CustomizerSettingsService } from 'src/app/components/customizer-settings/customizer-settings.service';
import { NotificationRecipientGridModel, NotificationSettingViewModel, NotificationType, RoleInfo, UsageType, UserInfo } from 'src/app/shared/interfaces/notification-master';
import { NotificationCheckUsagePopupComponent } from '../notification-check-usage-popup/notification-check-usage-popup.component';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { NotificationAlertPreviewPaneComponent } from '../notification-alert-preview-pane/notification-alert-preview-pane.component';
import { NotificationRecipientInfoComponent } from '../notification-recipient-info/notification-recipient-info.component';
import { NotificationRecipient, NotificationRecipientMaster, NotificationService } from 'src/app/shared/components/notification/notification.service';
import { FormBuilder } from '@angular/forms';
import { Subscription, combineLatest } from 'rxjs';
import { DocumentData } from '@angular/fire/firestore';
import { AuthService } from 'src/app/shared/services/auth.service';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';

@Component({
  selector: 'app-notification-settings-edit',
  templateUrl: './notification-settings-edit.component.html',
  styleUrls: ['./notification-settings-edit.component.scss']
})
export class NotificationSettingsEditComponent implements OnInit, OnDestroy {
  displayedColumns: string[] = [
    'isExpanded',
    'name',
    'recipient',
    'dashboard',
    'email',
    'sms',
    'whatsApp',
  ];

  selection = new SelectionModel<NotificationSettingViewModel>(true, []);
  // notification_settings_data = NOTIFICATION_SETTINGS_DATA;
  // notification_settings_data: NotificationSettingViewModel[] = [];
  notification_recipients_grid : NotificationRecipientGridModel[] = [];
  dataSource = new MatTableDataSource<NotificationSettingViewModel>();
  public usageType = UsageType;
  public notificationType = NotificationType;
  allDashboard: boolean = false;
  allEmail: boolean = false;
  allSMS: boolean = false;
  allWhatsApp: boolean = false;
  selectedUserType: string = "user";
  userDropDown: UserInfo[] = [];
  roleDropDown: RoleInfo[] = [];
  selectedUserOrRole: any;
  selectedUser: UserInfo;
  selectedRole: RoleInfo;
  // notificationForm: FormGroup;
  notification_settings_data: NotificationSettingViewModel[] = [];
  private subscription: Subscription;
  notificationRecipientMaster: NotificationRecipientMaster | undefined = undefined;
  notificationMaster: any = [];
  masterModules: any = [];
  accessRoles:any;

  // set table columns
  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'isExpanded',
      header: '',
      cell: (element: NotificationSettingViewModel) => ``,
      sortable: true,
      filterable: true,
      width: '30px',
    },
    {
      columnDef: 'name',
      header: 'Name',
      cell: (element: NotificationSettingViewModel) => ``,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'recipient',
      header: '',
      cell: (element: NotificationSettingViewModel) => ``,
      sortable: true,
      filterable: true,
      width: '20px',
    },
    {
      columnDef: 'dashboard',
      header: 'Dashboard',
      cell: (element: NotificationSettingViewModel) => ``,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'email',
      header: 'Email',
      cell: (element: NotificationSettingViewModel) => ``,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'sms',
      header: 'SMS',
      cell: (element: NotificationSettingViewModel) => ``,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'whatsApp',
      header: 'WhatsApp',
      cell: (element: NotificationSettingViewModel) => ``,
      sortable: true,
      filterable: true,
      width: '100px',
    }
  ];

  /** Whether the number of selected elements matches the total number of rows. */
  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.dataSource.data.length;
    return numSelected === numRows;
  }

  constructor(
    private _liveAnnouncer: LiveAnnouncer,
    public themeService: CustomizerSettingsService,
    public notificationService: NotificationService,
    private dialog: MatDialog,
    private fb: FormBuilder,
    private cd: ChangeDetectorRef,
    private authService: AuthService,
    private rolesBasedAuthService: RolesBasedAuthService
  ) {
  }

  toggleTheme() {
    this.themeService.toggleTheme();
  }

  @ViewChild(MatSort) sort: MatSort;
  @ViewChild(MatPaginator) paginator: MatPaginator;

  ngOnInit() {
    // this.notification_settings_data = this.sortNotifications(this.notification_settings_data);
    this.dataSource = new MatTableDataSource<NotificationSettingViewModel>();
    this.dataSource.sort = this.sort;
    this.dataSource.paginator = this.paginator;
    // this.changeDropDown();

    this.subscription = combineLatest({
      masterModules: this.notificationService.getAllmasterModules(),
      employees: this.notificationService.getAllEmployees(),
      roles: this.notificationService.getAllrolesMaster(),
      notificationMaster: this.notificationService.getAllNotificationMaster(),
      NotificationRecipients: this.notificationService.notificationRecipientMaster$
    }).subscribe(({ masterModules, employees, roles, notificationMaster, NotificationRecipients }) => {

      this.notificationRecipientMaster = NotificationRecipients;
      this.notificationMaster = notificationMaster;
      this.masterModules = masterModules;
      this.userDropDown = employees.map((x): UserInfo => {
        return {
          userId: x['uid'],
          userImage: 'assets/img/user/user12.jpg',
          userName: x['name']
        }
      });

      this.roleDropDown = roles.map((x): RoleInfo => {
        return {
          roleIcon: 'assets/img/user/user12.jpg',
          roleId: x['id'],
          roleName: x['roleName']
        }
      });
      this.updateValueForDropDown();
      this.updateNotificationGrid();
    });
    this.getAccessRoles();

  }

  updateNotificationGrid(){

    //reset all checkbox
    this.allDashboard = false;
    this.allEmail = false;
    this.allSMS = false;
    this.allWhatsApp = false;

    this.notification_settings_data = [];

    this.notification_settings_data.push(
      {
        notificationId: '-1',
        name: '',
        dashboard: false,
        email: false,
        sms: false,
        whatsApp: false,
        isHeaderRow: true,
        isExpanded: false,
        // parentId: undefined,
        showData: true,
        // sortOrder: 0,
        moduleId: undefined,
        // notificationRecipientId: undefined,
      }
    );

    this.masterModules.forEach((masterModule: any) => {

      // this.notification_settings_data.push({
      //   notificationId: this.notificationService.getDocumentId(),
      //   notificationName: `${masterModule['name']} notification`,
      //   dashboardUsers: [],
      //   dashboardRoles: [],
      //   emailUsers: [],
      //   emailRoles: [],
      //   smsUsers: [],
      //   smsRoles: [],
      //   whatsAppUsers: [],
      //   whatsAppRoles: []
      // });

      // notificationMaster.filter(x => x['moduleId'] == masterModule['id']).forEach(notification_info => {
      let notificationId = this.notificationService.getDocumentId();
      this.notification_settings_data.push({
        notificationId: masterModule['id'],
        name: masterModule['featureName'],
        dashboard: false,
        email: false,
        sms: false,
        whatsApp: false,
        isHeaderRow: false,
        isExpanded: false,
        // parentId: undefined,
        showData: true,
        // sortOrder: this.notificationService.notification_settings_data.length,
        moduleId: undefined,
        // notificationRecipientId: undefined
      });
      let notifications = this.notificationMaster.filter((x: any) => x["moduleId"] == masterModule["id"]);
      notifications.forEach((notification: DocumentData) => {
        if(this.notificationRecipientMaster){
          let notificationRecipient : NotificationRecipient | undefined = undefined;

          // if (this.notificationRecipientMaster && this.notificationRecipientMaster.length > 0) {
          if (this.selectedUserType == 'user') {
            if (this.notificationRecipientMaster.notificationRecipientUsers && this.notificationRecipientMaster.notificationRecipientUsers.length > 0) {
              notificationRecipient = this.notificationRecipientMaster.notificationRecipientUsers.find((notificationRec: any) => notificationRec ['notificationId'] == notification['id'] &&
                notificationRec['userOrRole'] == this.selectedUserType &&
                notificationRec['userIdOrRoleId'] == this.selectedUser.userId)
            }
          } else {
            if (this.notificationRecipientMaster.notificationRecipientRoles && this.notificationRecipientMaster.notificationRecipientRoles.length > 0) {
              notificationRecipient = this.notificationRecipientMaster.notificationRecipientRoles.find((notificationRec: any) => notificationRec['notificationId'] == notification['id'] &&
                notificationRec['userOrRole'] == this.selectedUserType &&
                notificationRec['userIdOrRoleId'] == this.selectedRole.roleId)
            }
          }
          // }
  
          if(notificationRecipient){
            this.notification_settings_data.push({
              notificationId: notification["id"],
              name: notification["notificationName"],
              dashboard: notificationRecipient['allowDashboard'],
              email: notificationRecipient['allowEmail'],
              sms: notificationRecipient['allowSMS'],
              whatsApp: notificationRecipient['allowWhatsApp'],
              isHeaderRow: false,
              isExpanded: false,
              // parentId: undefined,
              showData: false,
              // sortOrder: this.notificationService.notification_settings_data.length,
              moduleId: notification["moduleId"],
              // notificationRecipientId: notificationRecipient['id']
            });
          }else{
            this.notification_settings_data.push({
              notificationId: notification["id"],
              name: notification["notificationName"],
              dashboard: false,
              email: false,
              sms: false,
              whatsApp: false,
              isHeaderRow: false,
              isExpanded: false,
              // parentId: undefined,
              showData: false,
              // sortOrder: this.notificationService.notification_settings_data.length,
              moduleId: notification["moduleId"],
              // notificationRecipientId: undefined
            });
          } 
        }
      });
      // });

    });

    this.notification_settings_data.filter(x => !x.moduleId).forEach(x => {
      if (x.notificationId != '-1') {
        let childNotificationCountForDashboardChecked = this.notification_settings_data.filter(y => y.dashboard && y.moduleId == x.notificationId).length;
        let childNotificationCountForEmailChecked = this.notification_settings_data.filter(y => y.email && y.moduleId == x.notificationId).length;
        let childNotificationCountForSMSChecked = this.notification_settings_data.filter(y => y.sms && y.moduleId == x.notificationId).length;
        let childNotificationCountForWhatsAppChecked = this.notification_settings_data.filter(y => y.whatsApp && y.moduleId == x.notificationId).length;

        let childNotificationCountForDashboard = this.notification_settings_data.filter(y => y.moduleId == x.notificationId).length;
        let childNotificationCountForEmail = this.notification_settings_data.filter(y => y.moduleId == x.notificationId).length;
        let childNotificationCountForSMS = this.notification_settings_data.filter(y => y.moduleId == x.notificationId).length;
        let childNotificationCountForWhatsApp = this.notification_settings_data.filter(y => y.moduleId == x.notificationId).length;

        if (childNotificationCountForDashboard == childNotificationCountForDashboardChecked
          && childNotificationCountForDashboard > 0
        ) {
          x.dashboard = true;
        }

        if (childNotificationCountForEmailChecked == childNotificationCountForEmail
          && childNotificationCountForDashboard > 0
        ) {
          x.email = true;
        }

        if (childNotificationCountForSMSChecked == childNotificationCountForSMS
          && childNotificationCountForSMS > 0
        ) {
          x.sms = true;
        }

        if (childNotificationCountForWhatsAppChecked == childNotificationCountForWhatsApp
          && childNotificationCountForWhatsApp > 0
        ) {
          x.whatsApp = true;
        }
      }
    });

    // this.notification_settings_data.forEach(x => {
    //   if (x.notificationId == '-1') {
    //     let totalNotificationCountForDashboardChecked = this.notification_settings_data.filter(y => y.dashboard && y.notificationId != '-1').length;
    //     let totalNotificationCountForEmailChecked = this.notification_settings_data.filter(y => y.email && y.notificationId != '-1').length;
    //     let totalNotificationCountForSMSChecked = this.notification_settings_data.filter(y => y.sms && y.notificationId != '-1').length;
    //     let totalNotificationCountForWhatsAppChecked = this.notification_settings_data.filter(y => y.whatsApp && y.notificationId != '-1').length;

    //     let totalNotificationCountForDashboard = this.notification_settings_data.filter(y => y.notificationId != '-1').length;
    //     let totalNotificationCountForEmail = this.notification_settings_data.filter(y => y.notificationId != '-1').length;
    //     let totalNotificationCountForSMS = this.notification_settings_data.filter(y => y.notificationId != '-1').length;
    //     let totalNotificationCountForWhatsApp = this.notification_settings_data.filter(y => y.notificationId != '-1').length;

    //     if (totalNotificationCountForDashboardChecked == totalNotificationCountForDashboard) {
    //       x.dashboard = true;
    //       this.allDashboard = true;
    //     }

    //     if (totalNotificationCountForEmailChecked == totalNotificationCountForEmail) {
    //       x.email = true;
    //       this.allEmail = true;
    //     }

    //     if (totalNotificationCountForSMSChecked == totalNotificationCountForSMS) {
    //       x.sms = true;
    //       this.allSMS = true;
    //     }

    //     if (totalNotificationCountForWhatsAppChecked == totalNotificationCountForWhatsApp) {
    //       x.whatsApp = true;
    //       this.allWhatsApp = true;
    //     }
    //   }
    // });
    console.log("notification_settings_data",this.notification_settings_data);
    this.dataSource = new MatTableDataSource<NotificationSettingViewModel>(this.notification_settings_data);
  }

  updateNotifications() {
    if (this.notificationRecipientMaster) {

        this.notification_settings_data.filter(notification_setting_data => notification_setting_data.moduleId).forEach(notification_setting_data => {
          if(this.selectedUserType == 'user'){
            
            let notificationRecipient: NotificationRecipient | undefined = this.notificationRecipientMaster?.notificationRecipientUsers.find(notification_recipient =>
              notification_setting_data.notificationId == notification_recipient.notificationId &&
              notification_recipient.userIdOrRoleId == this.selectedUser.userId);

            if (notificationRecipient) {
              notificationRecipient.allowDashboard = notification_setting_data.dashboard;
              notificationRecipient.allowEmail = notification_setting_data.email;
              notificationRecipient.allowSMS = notification_setting_data.sms;
              notificationRecipient.allowWhatsApp = notification_setting_data.whatsApp;
            } else {
              let notification_recipient: NotificationRecipient = {
                allowDashboard: notification_setting_data.dashboard,
                allowEmail: notification_setting_data.email,
                allowSMS: notification_setting_data.sms,
                allowWhatsApp: notification_setting_data.whatsApp,
                notificationId: notification_setting_data.notificationId,
                userIdOrRoleId: this.selectedUser.userId,
                userOrRole: this.selectedUserType
              }
              this.notificationRecipientMaster?.notificationRecipientUsers.push(notification_recipient);
            }
          }else{
            
            let notificationRecipient: NotificationRecipient | undefined = this.notificationRecipientMaster?.notificationRecipientRoles.find(notification_recipient =>
              notification_setting_data.notificationId == notification_recipient.notificationId &&
              notification_recipient.userIdOrRoleId == this.selectedRole.roleId);
            
            if (notificationRecipient) {
              notificationRecipient.allowDashboard = notification_setting_data.dashboard;
              notificationRecipient.allowEmail = notification_setting_data.email;
              notificationRecipient.allowSMS = notification_setting_data.sms;
              notificationRecipient.allowWhatsApp = notification_setting_data.whatsApp;
            } else {
              let notification_recipient: NotificationRecipient = {
                allowDashboard: notification_setting_data.dashboard,
                allowEmail: notification_setting_data.email,
                allowSMS: notification_setting_data.sms,
                allowWhatsApp: notification_setting_data.whatsApp,
                notificationId: notification_setting_data.notificationId,
                userIdOrRoleId: this.selectedRole.roleId,
                userOrRole: this.selectedUserType
              }
              this.notificationRecipientMaster?.notificationRecipientRoles.push(notification_recipient);
            }
          }
        })

      if (this.notificationRecipientMaster.id) {
        let notificationRecipientId = this.notificationRecipientMaster.id;
        this.notificationService.removeProperty(this.notificationRecipientMaster, 'id');
        this.notificationService.updateNotificationRecipient(notificationRecipientId, this.notificationRecipientMaster);
      } else {
        this.notificationService.removeProperty(this.notificationRecipientMaster, 'id');
        this.notificationService.createNotificationRecipient(this.notificationRecipientMaster);
      }
    }
  }

  //#region Popup functions
  openNotificationUsagePreviewPane(type: string) {

    let usageType = UsageType.SMS;
    if (type == 'WhatsApp') {
      usageType = UsageType.WhatsApp;
    }

    let enterAnimationDuration: string = '225ms';
    let exitAnimationDuration: string = '225ms';
    // Open the popup when a row is double-clicked
    const dialogRef = this.dialog.open(NotificationCheckUsagePopupComponent, {
      width: '600px',
      enterAnimationDuration,
      exitAnimationDuration,
      data: usageType
    });

    // Example: Handle data returned from the popup
    dialogRef.afterClosed()
    // .subscribe((result: NotificationMaster) => {
    // this.notification_infos.forEach(element => {
    //   if (result.id == element.id) {
    //     if (result.status) {
    //       element.status = NotificationStatus.Read
    //     } else {
    //       element.status = NotificationStatus.New
    //     }
    //   }
    // });
    // this.dataSource = new MatTableDataSource<NotificationMaster>(this.notification_infos);
    // console.log('The dialog was closed', result);
    // Handle any actions after the popup is closed, if needed
    // });
  }

  openNotificationPreviewPane(notification: NotificationSettingViewModel) {
    let enterAnimationDuration: string = '225ms';
    let exitAnimationDuration: string = '225ms';
    // Open the popup when a row is double-clicked
    const dialogRef = this.dialog.open(NotificationAlertPreviewPaneComponent, {
      width: '1000px',
      enterAnimationDuration,
      exitAnimationDuration,
      data: notification
    });

    // Example: Handle data returned from the popup
    dialogRef.afterClosed()
    // .subscribe((result: NotificationMaster) => {
    // this.notification_infos.forEach(element => {
    //   if (result.id == element.id) {
    //     if (result.status) {
    //       element.status = NotificationStatus.Read
    //     } else {
    //       element.status = NotificationStatus.New
    //     }
    //   }
    // });
    // this.dataSource = new MatTableDataSource<NotificationMaster>(this.notification_infos);
    // console.log('The dialog was closed', result);
    // Handle any actions after the popup is closed, if needed
    // });
  }

  openNotificationRecipientPreviewPane(notification: NotificationSettingViewModel) {
    let enterAnimationDuration: string = '225ms';
    let exitAnimationDuration: string = '225ms';
    // Open the popup when a row is double-clicked
    const dialogRef = this.dialog.open(NotificationRecipientInfoComponent, {
      // width: '1000px',
      enterAnimationDuration,
      exitAnimationDuration,
      data: notification
    });

    // Example: Handle data returned from the popup
    dialogRef.afterClosed()
    // .subscribe((result: NotificationMaster) => {
    // this.notification_infos.forEach(element => {
    //   if (result.id == element.id) {
    //     if (result.status) {
    //       element.status = NotificationStatus.Read
    //     } else {
    //       element.status = NotificationStatus.New
    //     }
    //   }
    // });
    // this.dataSource = new MatTableDataSource<NotificationMaster>(this.notification_infos);
    // console.log('The dialog was closed', result);
    // Handle any actions after the popup is closed, if needed
    // });
  }

  //#endregion

  //#region Permission related function
  setPermissionForParentChild(row: NotificationSettingViewModel, notificationType: NotificationType, isChecked: boolean = true) {
    this.notification_settings_data.filter(x => x.moduleId == row.notificationId).forEach(notification_setting => {
      this.setPermissionForNotification(notification_setting, notificationType, isChecked);
    });
    this.setPermissionForNotification(row, notificationType, isChecked);
  }

  setPermissionForNotification(row: NotificationSettingViewModel, notificationType: NotificationType, isChecked: boolean = true) {
    if (notificationType == NotificationType.DashBoard) {
      row.dashboard = isChecked;
    }
    if (notificationType == NotificationType.Email) {
      row.email = isChecked;
    }
    if (notificationType == NotificationType.SMS) {
      row.sms = isChecked;
    }
    if (notificationType == NotificationType.WhatsApp) {
      row.whatsApp = isChecked;
    }
  }

  setPermissionForAllNotification(isChecked: boolean, notificationType: NotificationType) {
    this.notification_settings_data.forEach(x => {
      if (notificationType == NotificationType.AllDashBoard) {
        this.setPermissionForNotification(x, NotificationType.DashBoard, isChecked);
      }
      if (notificationType == NotificationType.AllEmail) {
        this.setPermissionForNotification(x, NotificationType.Email, isChecked);
      }
      if (notificationType == NotificationType.AllSMS) {
        this.setPermissionForNotification(x, NotificationType.SMS, isChecked);
      }
      if (notificationType == NotificationType.AllWhatsApp) {
        this.setPermissionForNotification(x, NotificationType.WhatsApp, isChecked);
      }
    })

    if (notificationType == NotificationType.AllDashBoard) {
      this.allDashboard = isChecked;
    }
    if (notificationType == NotificationType.AllEmail) {
      this.allEmail = isChecked;
    }
    if (notificationType == NotificationType.AllSMS) {
      this.allSMS = isChecked;
    }
    if (notificationType == NotificationType.AllWhatsApp) {
      this.allWhatsApp = isChecked;
    }
  }
  //#endregion

  //#region Common Functions
    // changeDropDown() {
  //   this.userDropDown = USERS;
  //   this.roleDropDown = ROLES;
  // }

  // AddNotification(element: NotificationSettingViewModel) {
  //   let notificationData = {
  //     id: this.notificationService.getDocumentId(),
  //     name: `${element.name} notification ${this.notification_settings_data.filter(x => x.moduleId == element.id).length ?? 1}`,
  //     dashboard: false,
  //     email: false,
  //     sms: false,
  //     whatsApp: false,
  //     isHeaderRow: false,
  //     isExpanded: false,
  //     // parentId: element.id,
  //     showData: true,
  //     // sortOrder: this.notificationService.notification_settings_data.filter(x => x.id == element.id).length ?? 1,
  //     moduleId: element.moduleId
  //   };
  //   // this.notification_settings_data.push(notificationData);
  //   this.notification_settings_data.splice(this.notification_settings_data.findIndex(x => x.id == element.id) + 1, 0, notificationData);
  //   this.dataSource = new MatTableDataSource<NotificationSettingViewModel>(this.notification_settings_data.filter(x => x.showData));

  //   this.notificationService.notification_recipient_view.push({
  //     notificationId: notificationData.id,
  //     notificationName: notificationData.name,
  //     dashboardUsers: [],
  //     dashboardRoles: [],
  //     emailUsers: [],
  //     emailRoles: [],
  //     smsUsers: [],
  //     smsRoles: [],
  //     whatsAppUsers: [],
  //     whatsAppRoles: [],
  //     moduleId: notificationData.moduleId!,
  //     NotificationRecipientPermissionId: this.notificationService.getDocumentId()
  //   });
    
  //   this.notificationService.NotificationContentMasterInfo.push({
  //     NotificationContentId: this.notificationService.getDocumentId(),
  //     NotificationId: notificationData.id,
  //     NotificationName: notificationData.name,
  //     NotificationTitle: '',
  //     NotificationMessage: '',
  //     NotificationType: NotificationType.DashBoard,
  //   });

  //   this.notificationService.NotificationContentMasterInfo.push({
  //     NotificationContentId: this.notificationService.getDocumentId(),
  //     NotificationId: notificationData.id,
  //     NotificationName: notificationData.name,
  //     NotificationTitle: '',
  //     NotificationMessage: '',
  //     NotificationType: NotificationType.Email,
  //   });

  //   this.notificationService.NotificationContentMasterInfo.push({
  //     NotificationContentId: this.notificationService.getDocumentId(),
  //     NotificationId: notificationData.id,
  //     NotificationName: notificationData.name,
  //     NotificationTitle: '',
  //     NotificationMessage: '',
  //     NotificationType: NotificationType.SMS,
  //   });
  //   this.notificationService.NotificationContentMasterInfo.push({
  //     NotificationContentId: notificationData.id,
  //     NotificationId: notificationData.id,
  //     NotificationName: notificationData.name,
  //     NotificationTitle: '',
  //     NotificationMessage: '',
  //     NotificationType: NotificationType.WhatsApp,
  //   });
  //   element.isExpanded = false;
  //   this.toggleChildren(element);

  //   let notificationMaster : NotificationMaster = {
  //     id: notificationData.id,
  //     moduleId: element.id,
  //     notificationName: notificationData.name
  //   }
  //   this.notificationService.createNotificationMaster(notificationMaster);
  // }

  sortData(notification_data: NotificationSettingViewModel[]) {
    // notification_data.filter(x => x.parentId == undefined).forEach(x => {
    //   notification_data.splice(notification_data.findIndex(y => y.id == x.id), 0, ...notification_data.filter(y => y.parentId == x.id));
    // })
    // console.log(notification_data);
  }

  // sortData(data: NotificationSettingViewModel[]): NotificationSettingViewModel[] {
  //   let notification_data: NotificationSettingViewModel[] = [];

  //   let headrRow = data.find(x => x.id == '-1');
  //   if(headrRow){
  //     notification_data.push(headrRow);
  //   }

  //   data.filter(x => x.id != '-1').forEach(x => {
  //     if (notification_data.findIndex(a => a.id == x.id) == -1) {
  //       notification_data.push(x);
  //     }
  //     let filteredData = data.filter(y => y.parentId == x.id);
  //     if (filteredData.length > 0) {
  //       filteredData.forEach(a => {
  //         if (notification_data.findIndex(b => b.id == x.id) == -1) {
  //           notification_data.push(a);
  //         }
  //       })
  //     }
  //   })

  //   notification_data.forEach(x => {
  //     x.sortOrder += 1;
  //   })

  //   notification_data.sort((a, b) => a.sortOrder - b.sortOrder);
  //   console.log('notification_data sorted', notification_data);
  //   return notification_data;
  // }

    /** Selects all rows if they are not all selected; otherwise clear selection. */
    toggleAllRows() {
      if (this.isAllSelected()) {
        this.selection.clear();
        return;
      }
      this.selection.select(...this.dataSource.data);
    }
  
    /** The label for the checkbox on the passed row */
    checkboxLabel(row?: NotificationSettingViewModel): string {
      if (!row) {
        return `${this.isAllSelected() ? 'deselect' : 'select'} all`;
      }
      return `${this.selection.isSelected(row) ? 'deselect' : 'select'} row ${row.name + 1
        }`;
    }
  
    applyFilter(event: Event) {
      const filterValue = (event.target as HTMLInputElement).value;
      this.dataSource.filter = filterValue.trim().toLowerCase();
    }
  
    /** Announce the change in sort state for assistive technology. */
    announceSortChange(sortState: Sort) {
      // This example uses English messages. If your application supports
      // multiple language, you would internationalize these strings.
      // Furthermore, you can customize the message to add additional
      // details about the values being sorted.
      if (sortState.direction) {
        this._liveAnnouncer.announce(`Sorted ${sortState.direction}ending`);
      } else {
        this._liveAnnouncer.announce('Sorting cleared');
      }
    }
  
    toggleChildren(row: NotificationSettingViewModel) {
      if (row.isExpanded) {
        row.isExpanded = false;
      } else {
        row.isExpanded = true;
      }
      this.notification_settings_data.filter(x => x.moduleId == row.notificationId).forEach(x => {
        x.showData = row.isExpanded;
      });
      this.dataSource = new MatTableDataSource<NotificationSettingViewModel>(this.notification_settings_data.filter(x => x.showData));
    }
  
    sortNotifications(data: NotificationSettingViewModel[]): NotificationSettingViewModel[] {
      return data.reduce((sorted, notification) => {
        const moduleId = notification.moduleId || ''; // Handle missing parent IDs
        const group = sorted.find(group => group[0].notificationId === moduleId);
  
        if (!group) {
          sorted.push([notification]);
        } else {
          const insertionIndex = group.findIndex(item => notification.notificationId < item.notificationId);
          // Insert at the correct position within the group
          if (insertionIndex > -1) {
            group.splice(insertionIndex, 0, notification);
          } else {
            group.push(notification);
          }
        }
        return sorted;
      }, [] as NotificationSettingViewModel[][]).flat(); // Flatten the nested array
    }
  //#endregion

  updateValueForDropDown() {
    if ((this.selectedUserType == 'user' && !this.selectedUser) ||
      (this.selectedUserType == 'role' && !this.selectedRole)) {
      if (this.selectedUserType == 'user') {
        this.selectedUser = this.userDropDown[0];
      } else {
        this.selectedRole = this.roleDropDown[0];
      }
    } else {
      if (this.selectedUser) {
        this.selectedUser = this.userDropDown.find(x => x.userId == this.selectedUser.userId) ?? this.userDropDown[0];
      }
      if (this.selectedRole) {
        this.selectedRole = this.roleDropDown.find(x => x.roleId == this.selectedRole.roleId) ?? this.roleDropDown[0];
      }
    }
    this.cd.detectChanges();
    this.updateNotificationGrid();
  }

  async getAccessRoles() {
    try {
      const data: any = await this.rolesBasedAuthService.getRolesBasedAuthorization(
        this.authService.userSubject.getValue()?.uid as string,
        'Notifications',
        'Notification Settings'
      );
  
      if (Array.isArray(data)) {
        let flattenedArray = data.reduce((result: any, currentObject: any) => {
          return { ...result, ...currentObject };
        }, {});
  
        this.accessRoles = flattenedArray;
      } else {
        console.error('Expected data to be an array, but got:', data);
        this.accessRoles = {}; // Default empty object if data is not an array
      }
    } catch (error) {
      console.log('Error while fetching data:', error);
    }
  }
  

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

}
