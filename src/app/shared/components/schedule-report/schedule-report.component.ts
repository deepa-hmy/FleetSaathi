import { Component } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { ReportsService } from '../../../modules/report/report.service';
import { Subscription } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import * as moment from 'moment/moment';
import { ScheduleService } from '../../services/schedule.service';

@Component({
  selector: 'app-schedule-report',
  templateUrl: './schedule-report.component.html',
  styleUrls: ['./schedule-report.component.scss'],
})
export class ScheduleReportComponent {
  isDropdownClosed = false;
  options: any[] = [];
  userSub: Subscription;
  searchUser: any = '';
  userName: any = [];
  click = false;
  showLoader = false;
  isSuccess: boolean = false;
  selectedScheduleType: any = 'email';
  searchDay: any = '';
  searchDate: any = '';
  dayList: any[] = [
    {
      value: 'monday',
      title: 'Monday',
    }, {
      value: 'tuesday',
      title: 'Tuesday',
    }, {
      value: 'wednesday',
      title: 'Wednesday',
    }, {
      value: 'thursday',
      title: 'Thursday',
    }, {
      value: 'friday',
      title: 'Friday',
    }, {
      value: 'saturday',
      title: 'Saturday',
    }, {
      value: 'sunday',
      title: 'Sunday',
    },
  ];
  dateList: any[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31];
  filterDayList: any = [];
  filterDateList: any = [];

  constructor(
    public dialogRef: MatDialogRef<ScheduleReportComponent>,
    public reportService: ReportsService,
    private authService: AuthService,
    private scheduleService:ScheduleService
  ) {
    this.filterDayList = this.dayList;
    this.filterDateList = this.dateList;
    this.userSub = this.reportService
      .getAllDocument('employeeMaster')
      .subscribe((data: any) => {
        setTimeout(() => {
          if(data){
          this.options=data.filter((emp:any)=>emp.type==='employee' && emp.uid);         
          console.log(data,this.reportService.selectedUser);
         // this.options = data;
          }
        }, 100);
      });
  }

  filter(value: any, type: string) {
    if (type == 'frequency') {
      this.reportService.frequencyType = value;
    } else if (type == 'day') {
      this.reportService.frequencyDay = value.includes(0) ? value.filter((res: any) => res != 0) : value;
      this.reportService.frequencyDate = [];
    } else if (type == 'date') {
      this.reportService.frequencyDate = value.includes(0) ? value.filter((res: any) => res != 0) : value;
      this.reportService.frequencyDay = [];
    }
  }

  close() {
    this.dialogRef.close();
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
        res.fullName == this.searchUser || res.name == this.searchUser,
    );
  }

  generateUniqueId(): string {
    const timestamp = Date.now();
    const randomNum = Math.floor(Math.random() * 1000);
    return `${timestamp}${randomNum}`;
  }

  scheduleClick() {
    if (
      this.reportService.reportName != '' &&
      this.reportService.reportDes != '' &&
      this.reportService.frequencyTime != '' &&
      this.reportService.frequencyType != '' &&
      ((this.reportService.frequencyType == 'weekly' && this.reportService.frequencyDay != '') ||
        ((this.reportService.frequencyType == 'monthly') &&
          this.reportService.frequencyDate != '') || (this.reportService.frequencyType == 'daily')) &&
      this.reportService.scheduleUsers?.length > 0
    ) {
      let obj: any = {};
      obj.selectedCollection = this.reportService.selectModule;
      obj.selectedColumns = this.reportService.selectedColumns;
      obj.defaultColumns = this.reportService.defaultColumns ? this.reportService.defaultColumns : [];
      obj.selectedModuleName = this.reportService.selectedModuleName;
      obj.groupbyColumn = this.reportService.groupbyColumn;
      obj.allColumns = this.reportService.allColumnData;
      obj.type = this.reportService.reportType;
      obj.userId = this.authService.userSubject.getValue()?.uid;
      obj.activeFilters = this.reportService.activeFilters ? this.reportService.activeFilters : [];
      obj.selectedFilter = this.reportService.selectedFilter ? this.reportService.selectedFilter : '';
      obj.frequencyType = this.reportService.frequencyType ? this.reportService.frequencyType : '';
      obj.frequencyTime = this.reportService.frequencyTime ? this.reportService.frequencyTime : '';
      obj.frequencyDay = this.reportService.frequencyDay ? this.reportService.frequencyDay : [];
      obj.frequencyDate = this.reportService.frequencyDate ? this.reportService.frequencyDate : [];
      obj.reportName = this.reportService.reportName ? this.reportService.reportName : '';
      obj.reportDes = this.reportService.reportDes ? this.reportService.reportDes : '';
      obj.scheduleType = this.reportService.scheduleType ? this.reportService.scheduleType : '';
      obj.selectedUser = this.reportService.selectedUser ? this.reportService.selectedUser : [];
      obj.scheduleUsers = this.reportService.scheduleUsers ? this.reportService.scheduleUsers : [];
      obj.moduleTitle =  this.reportService.moduleTitle ? this.reportService.moduleTitle : '';
      obj.reportHeader =  this.reportService.reportHeader ? this.reportService.reportHeader : '';
      obj.reportFooter =  this.reportService.reportFooter ? this.reportService.reportFooter : '';
      // obj.selectedDate = {
      //     startDate: moment().startOf('month').format('DD/MM/YYYY'),
      //     endDate: moment().format('DD/MM/YYYY'),
      //   };
      obj.selectedDate = [
        { startDate:this.reportService?.selectedDate?.startDate??moment().startOf('month').format('DD/MM/YYYY'),
        endDate: this.reportService?.selectedDate?.endDate??moment().format('DD/MM/YYYY'), 
       }
        ];
      obj.markAsFav = this.reportService.markAsFav
        obj.id = this.reportService.reportId;
        obj.showDateFilter=this.reportService.showDateFilter??'',
        obj.reportModuleName=this.reportService.reportModuleName??'',
        obj.groupByListColumns=this.reportService.groupByListColumns??[];
        obj.path=this.reportService.path??''; 
        obj.isCommonView=this.reportService.isCommonView??true;
        obj.dateFilterField=this.reportService.dateFilterField??true;
        obj.templateName=this.reportService.templateName??'';
        obj.printReport=this.reportService.printReport??true;
        obj.isShowSelectColumns=this.reportService.isShowSelectColumns??true; 
        obj.externalActiveFilters=this.reportService.externalActiveFilters??[];
        obj.showUpComingDate=this.reportService.showUpComingDate??false;
        this.reportService['updateReport'](this.reportService.reportId, obj,'')
          .then((success: any) => {
            this.showLoader = false;
            if (success) {
              // this.dataSource.data = this.originalData;
              // this.dataSource.data = this.originalData;
              this.reportService['triggerOnInit']();
              this.isSuccess = true;
              this.userName = this.options.filter((user) => this.reportService.selectedUser.includes(user.id));
              this.userName = this.userName.map((user: any) => user.fullName ? user.fullName : user.name);
            }
          })
          .catch(() => {
            this.showLoader = false;
          });

        const scheduleObj = {
          refId : this.reportService.reportId,
          usersId:this.reportService.scheduleUsers,
          channel:this.selectedScheduleType,
          lastScheduleDate:'',
          nextScheduleDate:this.getNextScheduleDate(this.reportService.frequencyType,this.reportService.frequencyDay,this.reportService.frequencyDate),
          frequency:this.reportService.frequencyType,
          type:'Report'
        }
        this.scheduleService.createSchedule(scheduleObj)
        
        
    }
    this.click = true;
  }

  getNextScheduleDate(frequencyType:any, frequencyDay:any, frequencyDate:any) {
    const today = moment();

    if (frequencyType.toLowerCase() === 'daily') {
        return today.add(1, 'days').format('YYYY-MM-DD');
    }

    if (frequencyType.toLowerCase() === 'weekly') {
        const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const currentWeekday = today.day();
        const nextDays = frequencyDay.map((day:any) => weekdays.indexOf(day.toLowerCase())).sort();
        
        for (const day of nextDays) {
            if (day > currentWeekday) {
                return today.add(day - currentWeekday, 'days').format('YYYY-MM-DD');
            }
        }
        return today.add(7 + nextDays[0] - currentWeekday, 'days').format('YYYY-MM-DD');
    }

    if (frequencyType.toLowerCase() === 'monthly') {
        const currentDay = today.date();
        const nextDates = frequencyDate.sort((a:any, b:any) => a - b);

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

  changeOption(event: any) {
    this.selectedScheduleType = event?.value;
  }

  filterDay() {
    if (this.searchDay) {
      this.filterDayList = this.dayList.filter((day: any) =>
        day.value
          .toLowerCase()
          .includes(this.searchDay.toLowerCase()),
      );
    } else {
      this.filterDayList = this.dayList;
    }
  }

  filterDate() {
    if (this.searchDate) {
      this.filterDateList = this.dateList.filter((day: any) =>
        day
          .toLowerCase()
          .includes(this.searchDate.toLowerCase()),
      );
    } else {
      this.filterDateList = this.dateList;
    }
  }
}
