import { Component, AfterViewInit, ViewChild, OnDestroy, OnInit } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { SelectionModel } from '@angular/cdk/collections';
import { MatSort, Sort } from '@angular/material/sort';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { MatPaginator } from '@angular/material/paginator';
import { CustomizerSettingsService } from 'src/app/components/customizer-settings/customizer-settings.service';
import { NotificationHistoryViewModel, NotificationStatus } from 'src/app/shared/interfaces/notification-master';
import { NotificationDetailPopupComponent } from '../notification-detail-popup/notification-detail-popup.component';
import { MatDialog } from '@angular/material/dialog';
import { DatePipe } from '@angular/common';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { NotificationService } from 'src/app/shared/components/notification/notification.service';
import { Subscription } from 'rxjs';
import { FormControl } from '@angular/forms';
import { Timestamp } from '@angular/fire/firestore';

@Component({
  selector: 'app-notification-settings-dashboard',
  templateUrl: './notification-settings-dashboard.component.html',
  styleUrls: ['./notification-settings-dashboard.component.scss']
})
export class NotificationSettingsDashboardComponent implements AfterViewInit, OnDestroy, OnInit {

  selection = new SelectionModel<NotificationHistoryViewModel>(true, []);
  selectedMonth: string = 'Today'; // Variable to store selected month
  columnFilteringEnabled = false;
  filters: { [key: string]: string[] } = {};
  activeFilters: { column: string; values: string[] }[] = [];
  searchValue = '';
  dataSource = new MatTableDataSource<NotificationHistoryViewModel>;
  notification_infos: NotificationHistoryViewModel[];
  displayedColumns: string[] = [
    'moduleName',
    'triggeredDate',
    'priority'
  ];
  subscriptions: Array<Subscription> = [];
  ToDate = new FormControl(new Date());
  FromDate = new FormControl(
    new Date(new Date().setDate(new Date().getDate() - 7))
  );
  

  // set table columns
  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'moduleName',
      header: 'Name',
      cell: (element: NotificationHistoryViewModel) => ``,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'triggeredDate',
      header: 'Date',
      cell: (element: NotificationHistoryViewModel) => ``,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'priority',
      header: 'Priority',
      cell: (element: NotificationHistoryViewModel) => ``,
      sortable: true,
      filterable: true,
      width: '100px',
    }
  ];

  //#region Common Functions
  ngOnDestroy(): void {
    if(this.subscriptions && this.subscriptions.length > 0){
      this.subscriptions.forEach(subscription=>{
        subscription.unsubscribe();
      })
    }
  }
  // Function to handle month selection
  selectMonth(month: string) {
    this.selectedMonth = month;

    switch (month) {
      case 'Today':
        let todayData = this.notification_infos.filter(x => (x.triggeredDate as Timestamp).toDate() === new Date());
        this.dataSource = new MatTableDataSource<NotificationHistoryViewModel>(todayData);
        break;
      case 'Last Month':
        let lastMonthData = this.notification_infos.filter(x => (x.triggeredDate as Timestamp).toDate() >= this.getFirstDayOfLastMonth() && (x.triggeredDate as Timestamp).toDate() <= this.getLastDayOfLastMonth());
        this.dataSource = new MatTableDataSource<NotificationHistoryViewModel>(lastMonthData);
        break;
      case 'Last Year':
        let lastYearData = this.notification_infos.filter(x => (x.triggeredDate as Timestamp).toDate() >= this.getFirstDayOfLastYear() && (x.triggeredDate as Timestamp).toDate() <= this.getLastDayOfLastYear());
        this.dataSource = new MatTableDataSource<NotificationHistoryViewModel>(lastYearData);
        break;
      default:
        this.dataSource = new MatTableDataSource<NotificationHistoryViewModel>(this.notification_infos);
        break;
    }
  }

  private getFirstDayOfLastMonth(): Date {
    const today = new Date();
    const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    return lastMonth;
  }

  private getLastDayOfLastMonth(): Date {
    const today = new Date();
    const lastDay = new Date(today.getFullYear(), today.getMonth(), 0);
    return lastDay;
  }

  private getFirstDayOfLastYear(): Date {
    const today = new Date();
    const lastYear = new Date(today.getFullYear() - 1, 0, 1);
    return lastYear;
  }

  private getLastDayOfLastYear(): Date {
    const today = new Date();
    const lastYearLastDay = new Date(today.getFullYear() - 1, 11, 31);
    return lastYearLastDay;
  }

  getNotificationStatus(status: NotificationStatus): string {
    let returnStatus = 'NEW';
    if (status == NotificationStatus.Read) {
      returnStatus = 'READ';
    }
    return returnStatus;
  }

  getUnreadNotificationCount() {
    return this.notification_infos.filter(x => x.status == NotificationStatus.New).length;
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  markAllAsRead() {
    this.notificationService.markAllAsRead();
    // this.dataSource = new MatTableDataSource<NotificationMaster>(this.notification_infos);
  }

  ngOnInit() {
    this.dataSource.sort = this.sort;
    this.dataSource.paginator = this.paginator;
    this.notificationService.getAllNotificationHistory();
    this.subscriptions.push(this.notificationService.notificationInfos$.subscribe(notification_data => {
     if(notification_data){
      let notificationData:any;
     notificationData= notification_data.filter(x=>x.channel==="DashBoard");
     console.log("listing",notificationData)
     let notificationsArray = Array.isArray(notificationData) ? notificationData : notificationData ? [notificationData] : [];  
     console.log("notificationsArray",notificationsArray) 
     this.dataSource = new MatTableDataSource<NotificationHistoryViewModel>(notificationsArray);
      this.notification_infos = notificationsArray;
      this.selectedFromDateChange();
      this.selectedToDateChange();
      this.dataSource.sort = this.sort;
      this.dataSource.paginator = this.paginator;
     }
    }));   
 
  }

  constructor(
    private _liveAnnouncer: LiveAnnouncer,
    public themeService: CustomizerSettingsService,
    private dialog: MatDialog,
    private notificationService: NotificationService
  ) { }

  /** Whether the number of selected elements matches the total number of rows. */
  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.dataSource.data.length;
    return numSelected === numRows;
  }

  toggleTheme() {
    this.themeService.toggleTheme();
  }

  @ViewChild(MatSort) sort: MatSort;
  @ViewChild(MatPaginator) paginator: MatPaginator;

  ngAfterViewInit() {
    this.dataSource.sort = this.sort;
    this.dataSource.paginator = this.paginator;
    this.selectMonth(this.selectedMonth);
  }

  /** Selects all rows if they are not all selected; otherwise clear selection. */
  toggleAllRows() {
    if (this.isAllSelected()) {
      this.selection.clear();
      return;
    }
    this.selection.select(...this.dataSource.data);
  }

  /** The label for the checkbox on the passed row */
  checkboxLabel(row?: NotificationHistoryViewModel): string {
    if (!row) {
      return `${this.isAllSelected() ? 'deselect' : 'select'} all`;
    }
    return `${this.selection.isSelected(row) ? 'deselect' : 'select'} row ${row.moduleName + 1
      }`;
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

  getFormmattedDate(dateValue: Timestamp) {
    // return dateValue.toLocaleDateString();
    return new DatePipe('en-US').transform(dateValue.toDate(), 'dd/MM/yyyy HH:mm:ss');
  }

  //#endregion

  openNotificationDetailPopup(rowData: NotificationHistoryViewModel, enterAnimationDuration: string, exitAnimationDuration: string) {
    // Open the popup when a row is double-clicked
    const dialogRef = this.dialog.open(NotificationDetailPopupComponent, {
      width: '400px',
      enterAnimationDuration,
      exitAnimationDuration,
      data: rowData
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

  //#region Filter Operations And Search
  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }

  removeFilter(column: string, value: string) {
    if (this.filters[column]) {
      const index = this.filters[column].indexOf(value);
      if (index !== -1) {
        this.filters[column].splice(index, 1);
        if (this.filters[column].length === 0) {
          delete this.filters[column];
        }
      }
    }

    this.applyFilters();
  }

  toggleColumnFiltering() {
    this.resetFilters();
    this.columnFilteringEnabled = !this.columnFilteringEnabled;
  }

  applyFilterOnEnter(event: KeyboardEvent, column: string) {
    if (event.key === 'Enter') {
      event.preventDefault();
      const value = (event.target as HTMLInputElement).value;
      console.log('value', value);

      if (value) {
        if (!this.filters[column]) {
          this.filters[column] = [];
        }
        this.filters[column].push(value);
      }

      this.applyFilters();
      // Clear the filter input value
      const inputElement = document.getElementById(
        `filterInput_${column}`
      ) as HTMLInputElement;
      if (inputElement) {
        inputElement.value = '';
      }
    }
  }

  resetFilters() {
    this.filters = {};
    this.applyFilters();
    const inputElements = document.getElementsByClassName(
      'filter-input'
    ) as HTMLCollectionOf<HTMLInputElement>;
    for (let i = 0; i < inputElements.length; i++) {
      inputElements[i].value = '';
    }
  }

  applyFilters() {
    const activeFilters = Object.entries(this.filters).reduce(
      (acc, [column, values]) => {
        if (values.length > 0) {
          acc.push({ column, values });
        }
        return acc;
      },
      [] as { column: string; values: string[] }[]
    );

    this.activeFilters = activeFilters;

    if (activeFilters.length === 0) {
      this.dataSource.filter = '';
      this.dataSource.data = this.notification_infos;
      this.applySearch();
      return;
    }

    this.dataSource.filterPredicate = (data: any, filter: string) => {
      const filters = JSON.parse(filter) as {
        column: string;
        values: string[];
      }[];

      for (const filterItem of filters) {
        const { column, values } = filterItem;
        let found = false;

        for (const value of values) {
          if (data[column].toLowerCase().includes(value.toLowerCase())) {
            found = true;
            break;
          }
        }

        if (!found) {
          return false;
        }
      }

      return true;
    };

    this.dataSource.filter = JSON.stringify(activeFilters);
    console.log('activeFilters', activeFilters);
    const searchValue = this.searchValue.trim().toLowerCase();

    if (!searchValue || searchValue === '') {
      this.applySearch();
    }
  }

  applySearch() {
    const searchValue = this.searchValue.trim().toLowerCase();

    if (searchValue !== '') {
      const filteredData =
        this.columnFilteringEnabled && this.activeFilters.length > 0
          ? this.dataSource.filteredData
          : this.notification_infos;

      const filteredAndSearchedData = filteredData.filter(data =>
        Object.values(data).some(value =>
          value.toString().toLowerCase().includes(searchValue)
        )
      );

      this.dataSource.data = filteredAndSearchedData;
    } else {
      this.dataSource.data = this.notification_infos;
    }
    this.dataSource.sort = this.sort;
    this.dataSource.paginator = this.paginator;
  }

  selectedFromDateChange() {   
    let dateFilteredData =  this.notification_infos.filter(x => { 
      const triggeredDate= new Date((x.triggeredDate as Timestamp).toDate());
    return new Date(triggeredDate) >= new Date(this.FromDate.value as Date)});   
    this.dataSource = new MatTableDataSource<NotificationHistoryViewModel>(dateFilteredData);
    this.FromDate = new FormControl(new Date(this.FromDate.value as Date));
    this.dataSource.sort = this.sort;
    this.dataSource.paginator = this.paginator;
    

  }

  selectedToDateChange() {   
    let dateFilteredData = this.notification_infos.filter(x =>{
      const triggeredDate= new Date((x.triggeredDate as Timestamp).toDate());
      return  new Date( triggeredDate) <= new Date(this.ToDate.value as Date)});
    this.dataSource = new MatTableDataSource<NotificationHistoryViewModel>(dateFilteredData);
    this.ToDate = new FormControl(new Date(this.ToDate.value as Date));  
    this.dataSource.sort = this.sort;
    this.dataSource.paginator = this.paginator; 
  }
  //#endregion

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

}

