import { Component } from '@angular/core';
import { Subscription } from 'rxjs';
import { MatDialogRef } from '@angular/material/dialog';
import { ReportsService } from '../../../modules/report/report.service';
import { AuthService } from '../../services/auth.service';
import * as moment from 'moment';

@Component({
  selector: 'app-report-share',
  templateUrl: './report-share.component.html',
  styleUrls: ['./report-share.component.scss']
})
export class ReportShareComponent {
  isDropdownClosed = false;
  options: any[] = [];
  userSub: Subscription;
  userName: any = [];
  click = false;
  showLoader = false;
  userList:any = []

constructor(public dialogRef: MatDialogRef<ReportShareComponent>,
            public reportService: ReportsService,
            private authService: AuthService,) {

  if (this.userSub) this.userSub?.unsubscribe();
  this.userSub = this.reportService
    .getAllDocument('employeeMaster')
    .subscribe((data: any) => {
      setTimeout(() => {
        if(data){
          this.userList=data.filter((emp:any)=>emp.type==='employee' && emp.uid)
          //this.userList = data;
          console.log(data,this.reportService.selectedUser);
        }
       
      }, 100);
    });
}

  close() {
    this.dialogRef.close();
  }

  filterUser(value: any) {
    this.reportService.selectedUser = value;
  }

  onDropdownClosed() {
    this.isDropdownClosed = true;
  }

  share() {
    let obj: any = {};
    obj.selectedCollection = this.reportService.selectModule;
    obj.selectedColumns = this.reportService.selectedColumns;
    obj.defaultColumns = this.reportService.defaultColumns ? this.reportService.defaultColumns : [];
    obj.selectedModuleName = this.reportService.selectedModuleName;
    obj.groupbyColumn = this.reportService.groupbyColumn;
    obj.allColumns = this.reportService.allColumnData;
    obj.type = this.reportService.reportType;
    obj.userId = this.authService.userSubject.getValue()?.uid;
    obj.selectedUser = this.reportService.selectedUser;
    obj.activeFilters = this.reportService.activeFilters ? this.reportService.activeFilters : [];
    obj.selectedFilter = this.reportService.selectedFilter ? this.reportService.selectedFilter : '';
    obj.frequencyType = this.reportService.frequencyType ? this.reportService.frequencyType : '';
    obj.frequencyTime = this.reportService.frequencyTime ? this.reportService.frequencyTime : '';
    obj.frequencyDay = this.reportService.frequencyDay ? this.reportService.frequencyDay : [];
    obj.frequencyDate = this.reportService.frequencyDate ? this.reportService.frequencyDate : [];
    obj.reportName = this.reportService.reportName ? this.reportService.reportName : '';
    obj.reportDes = this.reportService.reportDes ? this.reportService.reportDes : '';
    obj.scheduleType = this.reportService.scheduleType ? this.reportService.scheduleType : '';
    obj.scheduleUsers = this.reportService.scheduleUsers ? this.reportService.scheduleUsers : [];
    obj.moduleTitle = this.reportService.moduleTitle ? this.reportService.moduleTitle : '';
    obj.reportHeader = this.reportService.reportHeader ? this.reportService.reportHeader : '';
    obj.reportFooter = this.reportService.reportFooter ? this.reportService.reportFooter : '';
    // obj.selectedDate = [
    //   {
    //     startDate: moment().startOf('month').format('DD/MM/YYYY'),
    //     endDate: moment().format('DD/MM/YYYY'),
    //   },
    // ];
     obj.selectedDate = [
     { startDate: this.reportService?.selectedDate?.startDate??moment().startOf('month').format('DD/MM/YYYY'),
     endDate: this.reportService?.selectedDate?.endDate??moment().format('DD/MM/YYYY'), 
    }
     ];
    obj.markAsFav = this.reportService.markAsFav;
    obj.id = this.reportService.reportId;
    obj.showDateFilter=this.reportService.showDateFilter??'',
    obj.reportModuleName=this.reportService.reportModuleName??'',
    obj.groupByListColumns=this.reportService.groupByListColumns??[];   
    obj.path=this.reportService.path??''; 
    obj.isCommonView=this.reportService.isCommonView??true;
    obj.dateFilterField=this.reportService.dateFilterField??'';
    obj.templateName=this.reportService.templateName??'';
    obj.printReport=this.reportService.printReport??true;
    obj.isShowSelectColumns=this.reportService.isShowSelectColumns??true; 
    obj.externalActiveFilters=this.reportService.externalActiveFilters??[];
    obj.showUpComingDate=this.reportService.showUpComingDate??false;
    this.reportService['updateReport'](this.reportService.reportId, obj,'')
      .then((success: any) => {
        this.showLoader = false;
        if (success) {
          this.reportService['triggerOnInit']();
          this.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }
}
