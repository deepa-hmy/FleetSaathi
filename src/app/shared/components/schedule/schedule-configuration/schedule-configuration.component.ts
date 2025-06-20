import { Component } from '@angular/core';
import { AuthService } from 'src/app/shared/services/auth.service';

@Component({
  selector: 'app-schedule-configuration',
  templateUrl: './schedule-configuration.component.html',
  styleUrls: ['./schedule-configuration.component.scss']
})
export class ScheduleConfigurationComponent {
  selectedFeq: any = '';
  selectedDay: any = '';
  selectedDate: any = '';
  selectedTime: Date | any = '';
  isDropdownClosed = false;
  options: any[] = [];
  // userSub: Subscription;
  searchUser: any = '';
  selectedUser: any = '';
  userName: any = [];
  reportName: any = '';
  reportDes: any = '';
  click = false;
  showLoader = false;
  isSuccess: boolean = false;
  selectedScheduleType: any = 'email';

  constructor(
    // public dialogRef: MatDialogRef<ScheduleReportComponent>,
    // private reportService: ReportService,
    private authService: AuthService
  ) {
    // this.reportName = this.reportService.reportName
    // this.reportDes = this.reportService.reportDes
    // this.userSub = this.reportService
    //   .getAllDocument('users')
    //   .subscribe((data: any) => {
    //     setTimeout(() => {
    //       this.options = data;
    //     }, 100);
    //   });
  }

  filter(value: any, type: string) {
    if (type == 'frequency') {
      this.selectedFeq = value;
    } else if (type == 'day') {
      this.selectedDay = value;
    } else if (type == 'date') {
      this.selectedDate = value;
    }
  }

  close() {
    // this.dialogRef.close();
  }

  onDropdownClosed() {
    this.isDropdownClosed = true;
  }

  searchChange(event: any) {
    console.log(event);
  }

  filterUser(event: Event) {
    // if (!event.target.value) {
    //   return;
    // }
    console.log(this.searchUser);
    this.options.filter(
      (res: any) =>
        res.fullName == this.searchUser || res.name == this.searchUser
    );
  }

  generateUniqueId(): string {
    const timestamp = Date.now();
    const randomNum = Math.floor(Math.random() * 1000);
    return `${timestamp}${randomNum}`;
  }

  scheduleClick() {
    if (
      this.reportName != '' &&
      this.reportDes != '' &&
      this.selectedTime != '' &&
      this.selectedFeq != '' &&
      ((this.selectedFeq == 'weakly' && this.selectedDay != '') ||
        ((this.selectedFeq == 'monthly' ||
          this.selectedFeq == 'quarterly' ||
          this.selectedFeq == 'yearly') &&
          this.selectedDate != '') || (this.selectedFeq == 'daily')) &&
      this.selectedUser != ''
    ) {
      // const obj = {
      //   reportName: this.reportName,
      //   reportDes: this.reportDes,
      //   frequencyType: this.selectedFeq,
      //   frequencyTime: this.selectedTime,
      //   frequencyDay: this.selectedDay,
      //   frequencyDate: this.selectedDate,
      //   type: 'custom',
      //   markAsFav: this.reportService.markAsFav,
      //   selectedCollection: this.reportService.selectModule,
      //   selectedColumns: this.reportService.selectedColumns,
      //   selectedModuleName: this.reportService.selectedModuleName,
      //   groupbyColumn: this.reportService.groupbyColumn,
      //   allColumns: this.reportService.allColumnData.map((res: any) => typeof res === 'string' ? res : res.columnDef),
      //   userId: this.authService.userSubject.getValue()?.uid,
      //   id: this.generateUniqueId(),
      //   activeFilters: this.reportService.activeFilters,
      //   scheduleType: this.selectedScheduleType
      // };
      // console.log(obj);
      // this.reportService
      //   .scheduleReport(obj)
      //   .then(success => {
      //     this.showLoader = false;
      //     if (success) {
      //       this.isSuccess = true;
      //       this.userName = this.options.filter((user) => this.selectedUser.includes(user.id));
      //       this.userName = this.userName.map((user: any) => user.fullName ? user.fullName : user.name);
      //     }
      //   })
      //   .catch((error: any) => {
      //     console.log(error);
      //     this.showLoader = false;
      //   });
    }
    this.click = true;
  }

  changeOption(event: any) {
    this.selectedScheduleType = event?.value;
  }
}
