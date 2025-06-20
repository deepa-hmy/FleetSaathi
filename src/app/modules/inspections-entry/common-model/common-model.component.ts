import { ChangeDetectorRef, Component, Inject } from '@angular/core';
import {
  MatDialog,
  MAT_DIALOG_DATA,
  MatDialogRef,
} from '@angular/material/dialog';
import { MaintenanceScheduleService } from '../../maintenance-schedule/maintenance-schedule.service';
import { SelectionModel } from '@angular/cdk/collections';
import { MaintenanceSchedule } from '../../../shared/interfaces/maintenance-schedule';
import { LabourJobMasterService } from '../../labour-job-master/labour-job-master.service';
import { PartMasterService } from '../../part-master/part-master.service';
import { ReportIssueEntryService } from '../../report-issue-entry/report-issue-entry.service';
import { MY_FORMATS } from '../../employee-master/employee-master.component';
import {
  MomentDateAdapter,
  MAT_MOMENT_DATE_ADAPTER_OPTIONS,
} from '@angular/material-moment-adapter';
import {
  MAT_DATE_LOCALE,
  MAT_DATE_FORMATS,
  DateAdapter,
} from '@angular/material/core';
import { EmployeeMasterService } from '../../employee-master/employee-master.service';
import { ServiceCategoryMasterService } from '../../service-category-master/service-category-master.service';
import { ServiceItemMasterService } from '../../service-item-master/service-item-master.service';
import { InspectionItemMasterService } from '../../inspection-item-master/inspection-item-master.service';
@Component({
  selector: 'app-common-model',
  templateUrl: './common-model.component.html',
  styleUrls: ['./common-model.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class CommonModelComponent {
  itemData: any = [];
  categoryData: any = [];
  selection = new SelectionModel<any>(true, []);
  selectedElements: any = [];
  columnsToDisplay = ['checkbox', 'itemName', 'category'];
  dataSource: any = [];
  constructor(
    public inspectionItemMaster: InspectionItemMasterService,
    public categoryMasterService: ServiceCategoryMasterService,
    public cdRef: ChangeDetectorRef,
    public dialog: MatDialog,
    public dialogRef: MatDialogRef<CommonModelComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    console.log('data in common model', data);
    this.categoryMasterService.getAllCategoryMaster().subscribe(data => {
      this.categoryData = data;
    });
    this.getData();
  }

  getData() {
    console.log('data', this.data);
    // if (this.data && !this.data.vehicleId) {
    //   console.log('There is no vehicle selected');
    // } else {
    this.getInspectionItemData();
    // }
  }

  getCategory(element: any) {
    if (this.categoryData) {
      const foundElement = this.categoryData.find((x: any) => {
        return x.id === element;
      });
      if (foundElement) {
        return foundElement.categoryName;
      } else {
        return '-';
      }
    } else {
      return '-';
    }
  }

  getInspectionItemData() {
    this.inspectionItemMaster.getAllItemMaster().subscribe(data => {
      const newData = this.data.items ? this.data.items : [];
      console.log('data service item master', data, newData);
      if (newData && newData.length) {
        data = data.filter(
          (x: any) => !newData.some((y: any) => y.item === x.id)
        );
      }
      this.itemData = data;
    });
  }

  addToList(row: MaintenanceSchedule, event: any) {
    this.selection.toggle(row);
    if (event.checked === true) {
      this.selectedElements = this.selectedElements.filter(
        (item: any) => item.id !== row.id
      );
      this.selectedElements.push(row);
    } else if (event.checked === false) {
      this.selectedElements = this.selectedElements.filter(
        (item: any) => item.id !== row.id
      );
    }
  }

  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.itemData && this.itemData.length;
    return numSelected === numRows;
  }

  /** Selects all rows if they are not all selected; otherwise clear selection. */
  toggleAllRows() {
    if (this.isAllSelected()) {
      this.selection.clear();
      this.selectedElements = [];
    } else {
      this.selection.select(...this.itemData);
      this.selectedElements = this.itemData.slice();
    }
  }

  saveData() {
    console.log('data', this.selectedElements);
    this.dialogRef.close(this.selectedElements);
  }

  close(status?: string) {
    this.dialogRef.close(status);
  }
}
