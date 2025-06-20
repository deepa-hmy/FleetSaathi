import { Component, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { CustomizerSettingsService } from 'src/app/components/customizer-settings/customizer-settings.service';
import { NotificationRecipient, NotificationRecipientMaster, NotificationService } from 'src/app/shared/components/notification/notification.service';
import { NotificationRecipientGridModel, NotificationSettingViewModel, NotificationType, RoleInfo, UserInfo } from 'src/app/shared/interfaces/notification-master';
import { NotificationRecipientInfoComponent } from '../notification-recipient-info/notification-recipient-info.component';
import { combineLatest } from 'rxjs';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'app-notification-add-edit-with-user-roles',
  templateUrl: './notification-add-edit-with-user-roles.component.html',
  styleUrls: ['./notification-add-edit-with-user-roles.component.scss']
})
export class NotificationAddEditWithUserRolesComponent implements OnInit {

  selectedUserType: string = "user";
  userDropDown: UserInfo[] = [];
  roleDropDown: RoleInfo[] = [];
  // selectedUser: UserInfo;
  // selectedRole: RoleInfo;
  selectedChannel: NotificationType;
  NotificationType = NotificationType; // Make enum available to template
  notificationForm: FormGroup;
  notificationDropDown: any = [];
  allowedNotificationTypes: string[] = [
    'DashBoard',
    'Email',
    'SMS',
    'WhatsApp'
  ];
  notificationTypeDropdown: any[] = [];
  notificationRecipientMaster: NotificationRecipientMaster | undefined = undefined;

  constructor(
    private notificationService: NotificationService,
    public dialogRef: MatDialogRef<NotificationRecipientInfoComponent>,
    @Inject(MAT_DIALOG_DATA) public data: NotificationSettingViewModel,
    public themeService: CustomizerSettingsService,
    private fb: FormBuilder
  ) {
    this.notificationForm = this.fb.group({
      selectedNotification: [null, Validators.required],
      selectedUserType: ['user', Validators.required],
      selectedUser: [null],
      selectedRole: [null],
      selectedChannel: [null, Validators.required]
    });
  }

  ngOnInit() {
    this.selectedChannel = NotificationType.Email;
    this.notificationTypeDropdown = this.getFilteredNotificationTypes();

    combineLatest({
      masterModules: this.notificationService.getAllmasterModules(),
      employees: this.notificationService.getAllEmployees(),
      roles: this.notificationService.getAllrolesMaster(),
      notificationMaster: this.notificationService.getAllNotificationMaster(),
      NotificationRecipientMaster: this.notificationService.notificationRecipientMaster$
    }).subscribe(({ masterModules, employees, roles, notificationMaster, NotificationRecipientMaster }) => {
      this.notificationRecipientMaster = NotificationRecipientMaster;
      this.userDropDown = employees.map((x): UserInfo => ({
        userId: x['uid'],
        userImage: x['profileImg'],
        userName: x['name']
      }));

      this.roleDropDown = roles.map((x): RoleInfo => ({
        roleIcon: 'assets/img/user/user12.jpg',
        roleId: x['id'],
        roleName: x['roleName']
      }));

      this.notificationDropDown = notificationMaster.filter(x => x['moduleId'] == this.data.notificationId);

      this.notificationForm.patchValue({
        selectedNotification: this.notificationDropDown[0],
        selectedUser: [this.userDropDown[0]],
        selectedRole: [this.roleDropDown[0]],
        selectedChannel: this.notificationTypeDropdown[0].key // Default channel
      });
    });

    this.notificationForm.get('selectedUserType')?.valueChanges.subscribe(userType => {
      if (userType === 'user') {
        this.notificationForm.get('selectedRole')?.reset();
        // this.notificationForm.get('selectedUser')?.setValue([this.userDropDown[0]]);
      } else if (userType === 'role') {
        this.notificationForm.get('selectedUser')?.reset();
        // this.notificationForm.get('selectedRole')?.setValue([this.roleDropDown[0]]);
      }
    });
  }

  close() {
    this.dialogRef.close();
  }

  updateNotifications() {
    if (this.notificationRecipientMaster) {

      if (this.notificationForm.valid) {
        const formData = this.notificationForm.value;

        if (formData.selectedUserType == 'user' || formData.selectedUserType == 'role') {

          if(formData.selectedUser != null && Array.isArray(formData.selectedUser) && formData.selectedUser.length > 0){
            formData.selectedUser.forEach((user: UserInfo) => {
              formData.selectedNotification.forEach((notification: any) => {
                let notificationRecipientInfo: NotificationRecipient = {
                  allowDashboard: formData.selectedChannel.find((x: any) => x == NotificationType.DashBoard) ? true : false,
                  allowEmail: formData.selectedChannel.find((x: any) => x == NotificationType.Email) ? true : false,
                  allowSMS: formData.selectedChannel.find((x: any) => x == NotificationType.SMS) ? true : false,
                  allowWhatsApp: formData.selectedChannel.find((x: any) => x == NotificationType.WhatsApp) ? true : false,
                  notificationId: notification.id,
                  userIdOrRoleId: user.userId,
                  userOrRole: 'user'
                };
  
                if (notificationRecipientInfo.userOrRole == 'user') {
                  let notificationRecipient: NotificationRecipient | undefined = this.notificationRecipientMaster?.notificationRecipientUsers.find(notification_recipient =>
                    notificationRecipientInfo.notificationId == notification_recipient.notificationId &&
                    notification_recipient.userIdOrRoleId == notificationRecipientInfo.userIdOrRoleId);
  
                  console.log("notificationRecipientInfo",notificationRecipientInfo.allowDashboard);
                  if (notificationRecipient) {
                    // notificationRecipientInfo.notificationId == notification_recipient.notificationId &&
                    // notification_recipient.userIdOrRoleId == notificationRecipientInfo.userIdOrRoleId
                  // this.notificationRecipientMaster?.notificationRecipientUsers.forEach(x=>{
                  //       x.allowDashboard=notificationRecipientInfo?.allowDashboard
                  //       x.allowEmail=notificationRecipientInfo?.allowEmail
                  //       x.allowSMS=notificationRecipientInfo?.allowSMS
                  //       x.allowWhatsApp=notificationRecipientInfo?.allowWhatsApp
                  // })
                    notificationRecipient = notificationRecipientInfo;
                      } else {
                    this.notificationRecipientMaster?.notificationRecipientUsers.push(notificationRecipientInfo);
                  }
                }
  
              })
            })
          }

          if(formData.selectedRole != null && Array.isArray(formData.selectedRole) && formData.selectedRole.length > 0){
            formData.selectedRole.forEach((role: RoleInfo) => {
              formData.selectedNotification.forEach((notification: any) => {
                let notificationRecipientInfo: NotificationRecipient = {
                  allowDashboard: formData.selectedChannel.find((x: any) => x == NotificationType.DashBoard) ? true : false,
                  allowEmail: formData.selectedChannel.find((x: any) => x == NotificationType.Email) ? true : false,
                  allowSMS: formData.selectedChannel.find((x: any) => x == NotificationType.SMS) ? true : false,
                  allowWhatsApp: formData.selectedChannel.find((x: any) => x == NotificationType.WhatsApp) ? true : false,
                  notificationId: notification.id,
                  userIdOrRoleId: role.roleId,
                  userOrRole: 'role'
                };
  
                if (notificationRecipientInfo.userOrRole == 'role') {
                  let notificationRecipient: NotificationRecipient | undefined = this.notificationRecipientMaster?.notificationRecipientUsers.find(notification_recipient =>
                    notificationRecipientInfo.notificationId == notification_recipient.notificationId &&
                    notification_recipient.userIdOrRoleId == notificationRecipientInfo.userIdOrRoleId);
  
                  if (notificationRecipient) {
                    notificationRecipient = notificationRecipientInfo;
                  } else {
                    this.notificationRecipientMaster?.notificationRecipientRoles.push(notificationRecipientInfo);
                  }
                }
  
              })
            })            
          }

        }

      }

      if (this.notificationRecipientMaster.id) {
        let notificationRecipientId = this.notificationRecipientMaster.id;
        this.notificationService.removeProperty(this.notificationRecipientMaster, 'id');
        this.notificationService.updateNotificationRecipient(notificationRecipientId, this.notificationRecipientMaster);
      } else {
        this.notificationService.removeProperty(this.notificationRecipientMaster, 'id');
        this.notificationService.createNotificationRecipient(this.notificationRecipientMaster);
      }
      this.close();
    }
  }

  getFilteredNotificationTypes(): { key: string, value: string }[] {
    return Object.keys(this.NotificationType)
      .filter(key => isNaN(Number(key))) // Filter out numeric keys
      .filter(key => this.allowedNotificationTypes.includes(this.NotificationType[key as keyof typeof NotificationType]))
      .map(key => ({ key, value: this.NotificationType[key as keyof typeof NotificationType] }));
  }
}
