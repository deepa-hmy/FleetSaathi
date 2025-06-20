import { AfterViewInit, Component, Inject, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Subscription } from 'rxjs';
import { NotificationService, NotificationThreshold } from 'src/app/shared/components/notification/notification.service';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { NotificationType } from 'src/app/shared/interfaces/notification-master';
import { AuthService } from 'src/app/shared/services/auth.service';

@Component({
  selector: 'app-notification-check-usage-popup',
  templateUrl: './notification-check-usage-popup.component.html',
  styleUrls: ['./notification-check-usage-popup.component.scss'],
})
export class NotificationCheckUsagePopupComponent implements AfterViewInit, OnInit, OnDestroy {
  constructor(
    public dialogRef: MatDialogRef<NotificationCheckUsagePopupComponent>
    // ,@Inject(MAT_DIALOG_DATA) public data: NotificationMaster
    , private fb: FormBuilder
    ,private notificationService: NotificationService
    ,@Inject(MAT_DIALOG_DATA) public notificationType: NotificationType,
    private authService: AuthService,
    private rolesBasedAuthService: RolesBasedAuthService
  ) { }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  totalUsedPercent: number = 50;
  messagesSent: number = 200;
  totalLimit: number = 500;
  availableLimit: number = 300;
  sendSmsAlert: boolean = false;
  usageThreshold: number = 0;
  sendAlertTo?: string = undefined;
  usageForm: FormGroup;
  uniqueId: string;

  displayedColumns: string[] = ['detail', 'value'];

  usageData: any[] = [
    { detailName: 'No. of Messages Sent', detailValue: this.messagesSent.toString() },
    { detailName: 'Total Limit', detailValue: this.totalLimit.toString() },
    { detailName: 'Available Limit', detailValue: this.availableLimit.toString() },
  ];

  current: number = 100;
  max: number = 100;
  radius: number = 90;
  semicircle: boolean = true;
  color: string = '#45ccce';
  background: string = '#eaeaea';
  subscription: Subscription;
  accessRoles:any;

  increment(amount = 1) {
    this.current += amount;
  }

  getOverlayStyle() {
    const isSemi = this.semicircle;
    const transform = (isSemi ? '' : 'translateY(-50%) ') + 'translateX(-50%)';

    return {
      top: isSemi ? 'auto' : '50%',
      bottom: isSemi ? '5%' : 'auto',
      left: '50%',
      transform,
      'font-size': this.radius / 3.5 + 'px',
    };
  }

  close() {
    this.dialogRef.close();
  }

  bar: ProgressBarElement | null = document.getElementById("bar");

  setProgress(percent: number): void {
    if (!this.bar) {
      this.bar = document.getElementById("bar");
    };

    if (this.bar) {
      const p = 180 - (percent / 100) * 180;
      this.bar.style.transform = `rotate(-${p}deg)`;
    }
  }

  progress: number = 20;

  ngAfterViewInit() {
    this.setProgress(this.progress);
  }

  // const interval: number = setInterval(() => {
  //   progress += 15;
  //   setProgress(progress);
  //   if (progress > 80) {
  //     clearInterval(interval);
  //   }
  // }, 1200);

  ngOnInit(): void {
    this.usageForm = this.fb.group({
      sendAlert: [false],
      usageThreshold: [null, [Validators.required, Validators.min(1)]],
      alertNumber: [null, [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      notificationType: [this.notificationType]
    });

    this.subscription = this.notificationService.getAllNotificationThreshold().subscribe(x => {
      let userThreshold = x.find(y => y['notificationType'] == this.notificationType);
      if (userThreshold) {
        this.usageForm.patchValue({
          sendAlert: userThreshold['sendAlert'],
          usageThreshold: userThreshold['usageThreshold'],
          alertNumber: userThreshold['alertNumber'],
        })
        this.uniqueId = userThreshold['id'];
      }
    })
    this.getAccessRoles();
  }

  updateUsageSettings() {
    if (this.usageForm.valid) {
      // console.log(this.usageForm.value);
      let formData = this.usageForm.value;
      let notificationThreshold: NotificationThreshold = {
        alertNumber: formData.alertNumber,
        notificationType: formData.notificationType,
        sendAlert: formData.sendAlert,
        usageThreshold: formData.usageThreshold
      }
      if (this.uniqueId) {
        this.notificationService.updateNotificationThreshold(this.uniqueId, notificationThreshold);
      } else {
        this.notificationService.createNotificationThreshold(notificationThreshold);
      }
    } else {
      this.usageForm.markAllAsTouched();
    }
  }

  async getAccessRoles() {
    try {
      const data: any = await this.rolesBasedAuthService.getRolesBasedAuthorization(
        this.authService.userSubject.getValue()?.uid as string,
        'Notification',
        ''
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
  
      if (!this.accessRoles?.all && !this.accessRoles?.canEdit) {
        this.usageForm.disable();
      } else {
        this.usageForm.enable();
      }
    } catch (error) {
      console.log('Error while fetching data:', error);
    }
  }  

}


// Interface for the progress bar element
export interface ProgressBarElement {
  style: CSSStyleDeclaration;
}