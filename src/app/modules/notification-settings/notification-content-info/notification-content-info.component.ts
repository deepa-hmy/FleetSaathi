import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subscription, combineLatest } from 'rxjs';
import { CustomizerSettingsService } from 'src/app/components/customizer-settings/customizer-settings.service';
import { NotificationService } from 'src/app/shared/components/notification/notification.service';
import { NotificationContentMaster, NotificationSettingViewModel, NotificationType } from 'src/app/shared/interfaces/notification-master';
import { EditorChangeContent, EditorChangeSelection } from 'ngx-quill';
import Quill from 'quill';
import { AuthService } from 'src/app/shared/services/auth.service';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';

@Component({
  selector: 'app-notification-content-info',
  templateUrl: './notification-content-info.component.html',
  styleUrls: ['./notification-content-info.component.scss']
})
export class NotificationContentInfoComponent implements OnInit, OnDestroy {
  @Input() notificationData: NotificationSettingViewModel;
  @Input() channelType: NotificationType;
  @Output() cancelClicked = new EventEmitter<void>();

  notificationContentMaster: NotificationContentMaster;
  notificationForm: FormGroup;
  private subscription: Subscription;
  dataId: string;
  initialFormValues: any;

  click = false;
  filterDayList: any = [];
  searchDay: any = '';
  filterDateList: any = [];
  dateList :any[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31];
  searchDate: any = '';
  dayList: any[] = [
    { value: 'monday', title: 'Monday' },
    { value: 'tuesday', title: 'Tuesday' },
    { value: 'wednesday', title: 'Wednesday' },
    { value: 'thursday', title: 'Thursday' },
    { value: 'friday', title: 'Friday' },
    { value: 'saturday', title: 'Saturday' },
    { value: 'sunday', title: 'Sunday' },
  ];

  blurred = false;
  focused = false;
  accessRoles:any;

  constructor(
    private notificationService: NotificationService,
    public themeService: CustomizerSettingsService,
    private fb: FormBuilder,
    private authService: AuthService,
    private rolesBasedAuthService: RolesBasedAuthService
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.loadData();
    this.filterDateList = this.dateList;
    this.filterDayList = this.dayList;
    this.getAccessRoles();
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  initializeForm(): void {
    this.notificationForm = this.fb.group({
      notificationName: [{ value: '', disabled: true }, Validators.required],
      notificationTitle: ['', Validators.required],
      notificationMessage: ['', Validators.required],
      notificationId: [this.notificationData.notificationId],
      notificationType: [this.channelType],
      selectedFeq: ['', Validators.required],
      selectedDay: ['', Validators.required],
      selectedDate: ['', Validators.required],
      selectedTime: ['', Validators.required],
    });
    this.initialFormValues = this.notificationForm.getRawValue();

    this.notificationForm?.get('selectedFeq')?.valueChanges.subscribe((value) => {
      this.onFrequencyChange(value);
    });
  }

  loadData(): void {
    this.subscription = combineLatest({
      notificationData: this.notificationService.getNotificationMaster(this.notificationData.notificationId),
      notificationContentMasterInfo: this.notificationService.getAllNotificationContentMaster(),
    }).subscribe(({ notificationData, notificationContentMasterInfo }) => {
      const notificationContentMaster = notificationContentMasterInfo.find(
        (x: any) => x.notificationId === this.notificationData.notificationId && x.notificationType === this.channelType
      );

      if (notificationData) {
        this.notificationForm.get('notificationName')?.patchValue(notificationData['notificationName']);
      }

      if (notificationContentMaster) {
        this.dataId = notificationContentMaster.id;
        this.notificationForm.patchValue({
          notificationTitle: notificationContentMaster.notificationTitle,
          notificationMessage: notificationContentMaster.notificationMessage,
          notificationId: notificationContentMaster.notificationId,
          selectedFeq: notificationContentMaster.selectedFeq || '',
          selectedDay: notificationContentMaster.selectedDay || [],
          selectedDate: notificationContentMaster.selectedDate || [],
          selectedTime: notificationContentMaster.selectedTime || '',
        });
      }

      this.initialFormValues = this.notificationForm.getRawValue();
    });
  }

  created(event: Quill) { }

  changedEditor(event: EditorChangeContent | EditorChangeSelection) { }

  onFrequencyChange(value: string): void {
    if (value === 'weekly') {
      this.notificationForm?.get('selectedDay')?.setValidators(Validators.required);
    } else {
      this.notificationForm?.get('selectedDay')?.clearValidators();
    }

    if (['monthly', 'quarterly', 'yearly'].includes(value)) {
      this.notificationForm?.get('selectedDate')?.setValidators(Validators.required);
    } else {
      this.notificationForm?.get('selectedDate')?.clearValidators();
    }

    this.notificationForm?.get('selectedDay')?.updateValueAndValidity();
    this.notificationForm?.get('selectedDate')?.updateValueAndValidity();
  }

  filterDay(event: Event): void {
    const search = (event.target as HTMLInputElement).value;
    this.filterDayList = this.dayList.filter(day =>
      day.title.toLowerCase().includes(search.toLowerCase())
    );
  }

  filterDate(event: Event): void {
    const search = (event.target as HTMLInputElement).value;
    this.filterDateList = this.dateList.filter(date =>
      date.toString().includes(search)
    );
  }
  
  filter(value: any, type: string) {
    if (type == 'frequency') {
      this.notificationForm?.get('selectedFeq')?.patchValue(value);
    } else if (type == 'day') {
      this.notificationForm?.get('selectedDay')?.patchValue(value.includes(0) ? value.filter((res:any) =>res!=0) : value);
    } else if (type == 'date') {
      this.notificationForm?.get('selectedDate')?.patchValue(value.includes(0) ? value.filter((res:any) =>res!=0) : value);
    }
  }

  focus($event: any): void {
    this.focused = true;
    this.blurred = false;
  }

  blur($event: any): void {
    this.focused = false;
    this.blurred = true;
  }

  updateData(): void {
    const notificationData: NotificationContentMaster = this.notificationForm.value;
    if (this.dataId) {
      this.notificationService.updateNotificationContentMaster(this.dataId, notificationData);
    } else {
      this.notificationService.createNotificationContentMaster(notificationData);
    }
  }

  cancel(): void {
    this.notificationForm.reset(this.initialFormValues);
    this.notificationForm.controls['notificationName'].disable();
    this.cancelClicked.emit();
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
        this.notificationForm.disable();
      } else {
        this.notificationForm.enable();
      }
    } catch (error) {
      console.log('Error while fetching data:', error);
    }
  }
  
}
