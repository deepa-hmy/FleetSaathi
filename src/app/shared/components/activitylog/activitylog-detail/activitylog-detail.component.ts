import { LiveAnnouncer } from '@angular/cdk/a11y';
import { SelectionModel } from '@angular/cdk/collections';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ScrollStrategy } from '@angular/cdk/overlay';
import { DatePipe } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  Inject,
  OnInit,
  ViewChild,
} from '@angular/core';
import { DocumentData, Timestamp } from '@angular/fire/firestore/firebase';
import { FormBuilder, FormControl } from '@angular/forms';
import {
  MAT_MOMENT_DATE_ADAPTER_OPTIONS,
  MomentDateAdapter,
} from '@angular/material-moment-adapter';
import {
  DateAdapter,
  MAT_DATE_FORMATS,
  MAT_DATE_LOCALE,
} from '@angular/material/core';
import {
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
  MAT_DIALOG_DATA,
} from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort, Sort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import * as moment from 'moment';
import { Moment } from 'moment';
import { format } from 'prettier';
import { CustomizerSettingsService } from 'src/app/components/customizer-settings/customizer-settings.service';
import { ActivityLog } from 'src/app/shared/interfaces/activitylog';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { ActivityLogService } from 'src/app/shared/services/activitylog.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { ConfirmationDialogComponent } from '../../confirmation-dialog/confirmation-dialog.component';
import { ActivityLogUpdateDetailComponent } from '../activitylogupdatedetail/activitylogupdatedetail.component';
import { EmployeeMasterService } from 'src/app/modules/employee-master/employee-master.service';
import { UserProfileService } from 'src/app/modules/user-profile/user-profile.service';
import { AuthService } from 'src/app/shared/services/auth.service';

export const MY_FORMATS = {
  parse: {
    dateInput: 'DD-MM-YYYY',
  },
  display: {
    dateInput: 'DD-MM-YYYY', // this is the format showing on the input element
    monthYearLabel: 'MMM YYYY', // this is showing on the calendar
  },
};
@Component({
  selector: 'app-activitylog-detail',
  templateUrl: './activitylog-detail.component.html',
  styleUrls: ['./activitylog-detail.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class ActivityLogDetailComponent implements OnInit, AfterViewInit {
  employeeDesignation: any;
  constructor(
    private datePipe: DatePipe,
    private _liveAnnouncer: LiveAnnouncer,
    public themeService: CustomizerSettingsService,
    public activityLog: ActivityLogService,
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<ActivityLogDetailComponent>,
    public dialog: MatDialog,
    private cdRef: ChangeDetectorRef,
    public employeeMasterService: EmployeeMasterService,
    private auth: AuthService,
    private users: UserProfileService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.hasChange = false;
    this.action = 'Page';
    this.ImagePath = '/assets/img/user/anonymous.png';
    this.Image = 'data:image/';

     ///get login account details
     this.auth.getAccountId().then(async(data: any) => {
      console.log("auth accound data",data);      
      this.accountDetails = await data[0];
    })

    this.employeeMasterService.getAllEmployeeMaster().subscribe(data => {
      const empdata = (data.filter(
        (x: any) =>
          x.userId
      ))
      this.employeeData = empdata;
    });

    //get user Data
    this.users.getAllUsers().subscribe(userdata => {
      this.userData = userdata;
    });

    this.employeeMasterService.employeeDesignation$.subscribe((data: any) => {
      this.employeeDesignation = data;
    })
  }

  scrollStrategy: ScrollStrategy;

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(

      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  accountDetails: any;
  userData: any;
  public fromdate: Date;
  today = new Date();
  fiftyYearsAgo = new Date();
  ToDate = new FormControl(new Date());
  FromDate = new FormControl(
    new Date(new Date().setDate(new Date().getDate() - 7))
  );

  //set table columns
  displayedColumns: string[] = [];

  dataSource = new MatTableDataSource<ActivityLog>(ELEMENT_DATA);
  selection = new SelectionModel<ActivityLog>(true, []);
  originalData: ActivityLog[] = [];
  models: any[] = [];
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  searchValue = '';
  currentDate: Date = new Date();
  fromDate: Date = new Date();

  todate: any = this.datePipe.transform(this.currentDate, 'dd MM yyyy');
  hasChange: boolean;
  action: string;
  ImagePath: string;
  Image: string;
  DateVisible: boolean;
  employeeData: any;
  empName: any;
  empDesignation: any;
  empProfileImg: any;

  //set table columns
  defaultColumns: string[] = [
    'employee',
    'module',
    'page',
    'action',
    'description',
    'date',
  ];

  allColumns: string[] = [
    'employee',
    'module',
    'page',
    'action',
    'description',
    'date',
  ];

  // set table columns
  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'employee',
      header: 'Employee',
      // cell:(element: ActivityLog) => `${element.profileImg,element.name,element.designation}`,
      cell: (element: ActivityLog) => `${element.userId}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'module',
      header: 'Module',
      cell: (element: ActivityLog) => `${element.module}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'page',
      header: 'View',
      cell: (element: ActivityLog) => `${element.page}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },

    {
      columnDef: 'action',
      header: 'Action',
      cell: (element: ActivityLog) => `${element.action}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'description',
      header: 'Description',
      cell: (element: ActivityLog) => `${element.description.split('.')[0]}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'date',
      header: 'Date & Time',
      // cell: (element: ActivityLog) =>`${moment(new Date(element.timestamp * 1000 )).format('DD-MM-YYYY HH:mm:ss')}`,
      cell: (element: ActivityLog) =>
        `${this.formatDate((element.timestamp as Timestamp).toDate())}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

  /** Whether the number of selected elements matches the total number of rows. */
  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.dataSource.data.length;
    return numSelected === numRows;
  }

  formatDate(date: Date) {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();
    const time = d.toLocaleTimeString();

    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;

    return [day, month, year].join('/') + ' ' + time;
  }

  ngAfterViewInit() {
    this.dataSource.sort = this.sort;
    this.dataSource.paginator = this.paginator;


  }
  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
    this.fiftyYearsAgo.setFullYear(this.today.getFullYear() - 50);
    this.getActivityLog();
  }

  selectedFromDateChange() {
    this.FromDate = new FormControl(new Date(this.FromDate.value as Date));

    this.getActivityLog();
  }

  selectedToDateChange() {
    this.ToDate = new FormControl(new Date(this.ToDate.value as Date));
    this.getActivityLog();
  }

  capitalizeFirstLetter(str: string): string {
    if (str.includes('<div>') == true) {
      var n = str.replace(/<(?:.|\n)*?>/gm, ' ');
      //  var n= n.replace("'",'<span>');
      //  var n= n.replace("'",'</span>');
      var n = n.replace("'", '');
      var n = n.replace("'", '');
      return n;
    } else return str.charAt(0).toUpperCase() + str.slice(1);
  }

  getActivityLog() {
    let startDate = this.FromDate.value;
    let EndDate = this.ToDate.value;
    if (this.data.action === 'ListPage') {
      this.DateVisible = true;
      this.activityLog
        .getActivityLogUsingCollection(this.data.Page, startDate, EndDate)
        .subscribe(data => {
          const id = data;
          if (!data) {
            this.toasterService.error('Activity not found');
            return;
          }
          console.log("activity log data",data);
          // console.log(id);
          this.originalData = data as ActivityLog[];
          this.dataSource.data = data as ActivityLog[];
          this.applyFilters();
        });
    } else if (this.data.action === 'EntryPage') {
      this.DateVisible = false;
      this.activityLog
        .getActivityLogUsingIdandCollection(this.data.DocId, this.data.Page, startDate, EndDate)
        .subscribe(data => {
          const id = data;
          if (!data) {
            this.toasterService.error('Activity not found');
            return;
          }
          // console.log(id);
          this.originalData = data as ActivityLog[];
          this.dataSource.data = data as ActivityLog[];
          this.applyFilters();
          // console.log(this.originalData);
        });
    }   
  }

  close(status?: string) {
    if (this.hasChange) {
      //show confirmation dialog
      const enterAnimationDuration = '225ms';
      const exitAnimationDuration = '225ms';
      const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
        width: '350px',
        enterAnimationDuration,
        exitAnimationDuration,
        data: {
          title: 'Are you sure?',
          message: 'Do you want to discard the changes?',
          confirmButtonText: 'Yes',
          cancelButtonText: 'No',
        },
      });
      consfirmDialogRef.afterClosed().subscribe(result => {
        console.log(`Dialog result: ${result}`);
        if (result) {
          this.dialogRef.close(status);
        }
      });
    } else {
      this.dialogRef.close(status);
    }
  }

  toggleTheme() {
    this.themeService.toggleTheme();
  }

  @ViewChild(MatSort) sort: MatSort;
  @ViewChild(MatPaginator) paginator: MatPaginator;

  /** Selects all rows if they are not all selected; otherwise clear selection. */
  toggleAllRows() {
    if (this.isAllSelected()) {
      this.selection.clear();
      return;
    }
    this.selection.select(...this.dataSource.data);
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

  restoreDefaultColumns() {
    this.displayedColumns = this.defaultColumns.slice();
  }

  selectColumn($event: MouseEvent, col: string) {
    // prevent menu from closing
    $event.stopPropagation();
    $event.preventDefault();
    // toggle selected state on clicked column
    const index = this.displayedColumns.indexOf(col);
    if (index > -1) {
      // only splice array when item is found
      this.displayedColumns.splice(index, 1); // 2nd parameter means remove one item only
    } else {
      this.displayedColumns.splice(this.displayedColumns.length - 1, 0, col);
      // this.displayedColumns.push(col);
    }
  }

  applyFilterOnEnter(event: KeyboardEvent, column: string) {
    if (event.key === 'Enter') {
      event.preventDefault();
      const value = (event.target as HTMLInputElement).value;
      // console.log('value', value);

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
      this.dataSource.data = this.originalData;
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
    // this.vtmService.testQuery();
    // this.vtmService.createFilterQuery(this.filters);

    // console.log('activeFilters', activeFilters);

    const searchValue = this.searchValue.trim().toLowerCase();

    if (!searchValue || searchValue === '') {
      this.applySearch();
    }
  }

  applySearch() {
    const searchValue = this.searchValue.trim().toLowerCase();

    if (searchValue !== '') {
      // this.dataSource.data = this.originalData;
      // return;

      const filteredData =
        this.columnFilteringEnabled && this.activeFilters.length > 0
          ? this.dataSource.filteredData
          : this.originalData;

      const filteredAndSearchedData = filteredData.filter(data =>
        Object.values(data).some(value =>
          value.toString().toLowerCase().includes(searchValue)
        )
      );

      this.dataSource.data = filteredAndSearchedData;
    } else {
      this.dataSource.data = this.originalData;
    }
  }

  toggleColumnFiltering() {
    this.resetFilters();
    this.columnFilteringEnabled = !this.columnFilteringEnabled;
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

  OpenActivityLogDetails(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docid: string
  ) {
    console.log("activity log id", docid);
    const dialogConfig = new MatDialogConfig();
    // dialogConfig.width = '50vw';
    dialogConfig.width = '80%';
    dialogConfig.maxWidth = '200vw';
    // dialogConfig.height = '50vh';
    dialogConfig.height = '80%';
    dialogConfig.maxHeight = '200vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      docid: docid,
    };

    const dialogRef = this.dialog.open(
      ActivityLogUpdateDetailComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`ActivityLogUpdateDetail Dialog result: ${result}`);
    });
  }



  //get Emp name, designation and profileImg Start
  getEmpName(id: string) {
    if (!this.accountDetails) {
      console.warn('accountDetails is undefined');
      return; // or return a default image
  }
  
    //owner account user 
    if (this.accountDetails["userID"] === id) {
      this.empName = (this.userData.filter(
        (x: any) =>
          x.id.includes(id)
      )).map((item: any) => {
        return item.fullName != undefined ? item.fullName : item.displayName
      });
    }
    else {
      this.empName = (this.employeeData.filter(
        (x: any) =>
          x.uid.includes(id)

      )).map((item: any) => {
        return item.name;
      });
    }
    return this.empName;

  }
  getEmpDesignation(id: string) {

    if (!this.accountDetails) {
      console.warn('accountDetails is undefined');
      return; // or return a default image
  }

    //owner account user 
    if (this.accountDetails["userID"] === id) {
      this.empDesignation = "Owner";
    }
    else {
      const destid = (this.employeeData.filter(
        (x: any) =>
          x.uid.includes(id)
      )).map((item: any) => {
        return item.designation

      });
      const destdata = this.employeeDesignation.find((value: any) => value?.id === destid.toString());
      if (destdata != undefined) {
        this.empDesignation = destdata.value != undefined || null ? destdata.value : '';
      }
      else {
        this.empDesignation = '';
      }
    }

    return this.empDesignation;

  }

  // getEmpProfileImg(id: string) {
  //   //owner account user 
  //     if (this.accountDetails["userID"] === id) {
  //       this.empProfileImg = (this.userData.filter(
  //         (x: any) =>
  //           x.id.includes(id)
  //       )).map((item: any) => {
  //         return item.profileImg;
  //       });
  //     }
  //     else {
  //       this.empProfileImg = (this.employeeData.filter(
  //         (x: any) =>
  //           x.uid.includes(id)
  //       )).map((item: any) => {
  //         return item.profileImg
  
  //       });
  //     }
  //   return this.empProfileImg;

  // }

  getEmpProfileImg(id: string) {
    // Ensure accountDetails is defined before proceeding
    if (!this.accountDetails) {
        console.warn('accountDetails is undefined');
        return; // or return a default image
    }

    // Now safe to access userID
    if (this.accountDetails["userID"]) {
        if (this.accountDetails["userID"] === id) {
            this.empProfileImg = this.userData.filter(
                (x: any) => x.id.includes(id)
            ).map((item: any) => item.profileImg);
        } else {
            this.empProfileImg = this.employeeData.filter(
                (x: any) => x.uid.includes(id)
            ).map((item: any) => item.profileImg);
        }
    } else {
        console.warn('userID is not present in accountDetails');
        this.empProfileImg = []; // or set it to a default image
    }
    return this.empProfileImg;
}


  //End  



}


const ELEMENT_DATA: ActivityLog[] = [

];
