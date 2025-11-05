import { Component, OnInit, AfterViewInit, ViewChild, Inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatTableDataSource } from '@angular/material/table';
import { SelectionModel } from '@angular/cdk/collections';
import { MatSort, Sort } from '@angular/material/sort';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { MatPaginator } from '@angular/material/paginator';
import { CustomizerSettingsService } from 'src/app/components/customizer-settings/customizer-settings.service';
import { FormControl } from '@angular/forms';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MAT_MOMENT_DATE_ADAPTER_OPTIONS, MomentDateAdapter } from '@angular/material-moment-adapter';
import { ActivityLog } from 'src/app/shared/interfaces/activitylog';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { ActivityLogService } from '../../services/activitylog.service';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { Timestamp, doc } from '@angular/fire/firestore';
import { HtmlParser } from '@angular/compiler';
import {
  NoopScrollStrategy,
  ScrollStrategy,
  ScrollStrategyOptions,
} from '@angular/cdk/overlay';
import {
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
  MAT_DIALOG_DATA,
} from '@angular/material/dialog';
import { ActivityLogUpdateDetailComponent } from './activitylogupdatedetail/activitylogupdatedetail.component';
// import { date } from '@rxweb/reactive-form-validators';
import { DOCUMENT, Time } from '@angular/common';
import { EmployeeMasterService } from 'src/app/modules/employee-master/employee-master.service';
import { AuthService } from '../../services/auth.service';
import { UserProfileService } from 'src/app/modules/user-profile/user-profile.service';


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
  selector: 'app-activitylog',
  templateUrl: './activitylog.component.html',
  styleUrls: ['./activitylog.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class ActivityLogComponent implements OnInit, AfterViewInit {
  employeeDesignation: any;
  constructor(private datePipe: DatePipe,
    private _liveAnnouncer: LiveAnnouncer,
    public themeService: CustomizerSettingsService,
    public activityLog: ActivityLogService,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public employeeMasterService: EmployeeMasterService,
    public dialog: MatDialog,
    private auth: AuthService,
    private users: UserProfileService,
    // @Inject(DOCUMENT) private data: Document
    // @Inject(MAT_DIALOG_DATA) public data: any, 
  ) {
    this.scrollStrategy = this.scrollStrategyOptions.noop();
    this.ImagePath = '/assets/img/user/anonymous.png';
    this.Image = 'data:image/';
    this.employeeMasterService.getAllEmployeeMaster().subscribe(data => {
      const empdata = (data.filter(
        (x: any) =>
          x.uid
      ))
      this.employeeData = empdata;
    });
    ///get login account details
    this.auth.getAccountId().then((data: any) => {
      this.accountDetails = data[0];

    })
    //get user Data
    this.users.getAllUsers().then(userdata => {
      console.log("usedata",userdata);      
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


  public fromdate: Date; today = new Date();
  fiftyYearsAgo = new Date();
  ToDate = new FormControl(new Date());
  FromDate = new FormControl(new Date(new Date().setDate(new Date().getDate() - 7)));
  accountDetails: any;
  userData: any;

  //set table columns
  displayedColumns: string[] = [];

  dataSource = new MatTableDataSource<ActivityLog>(ELEMENT_DATA);
  selection = new SelectionModel<ActivityLog>(true, []);
  originalData: ActivityLog[] = [];
  ImagePath: string;
  Image: string;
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

      cell: (element: ActivityLog) => `${element.userId}`,

      sortable: true,
      filterable: true,
      width: '100px'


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
      //cell: (element: ActivityLog) => `${ element.description.replace(/<(?:.|\n)*?>/gm, ' ').split('.')[0]}`,
      sortable: true,
      filterable: true,
      width: '100px',

    },
    {
      columnDef: 'date',
      header: 'Date & Time',
      // cell: (element: ActivityLog) =>`${moment(new Date(element.timestamp * 1000 )).format('DD-MM-YYYY HH:mm:ss')}`,   
      cell: (element: ActivityLog) => `${this.formatDate((element.timestamp as Timestamp).toDate())}`,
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




  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
    this.fiftyYearsAgo.setFullYear(this.today.getFullYear() - 50);



  }
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  searchValue = '';
  currentDate: Date = new Date();
  fromDate: Date = new Date();

  todate: any = this.datePipe.transform(
    this.currentDate,
    'dd MM yyyy'
  );



  toggleTheme() {
    this.themeService.toggleTheme();
  }



  @ViewChild(MatSort) sort: MatSort;
  @ViewChild(MatPaginator) paginator: MatPaginator;

  ngAfterViewInit() {
    this.dataSource.sort = this.sort;
    this.dataSource.paginator = this.paginator;
    this.getActivityLog();



  }
  getActivityLog() {

    let startDate = this.FromDate.value;
    let EndDate = this.ToDate.value;
    this.activityLog.getActivityLog(startDate, EndDate).subscribe(data => {
      const id = data;
      // console.log(id);  
      this.originalData = data as ActivityLog[];
      this.dataSource.data = data as ActivityLog[];
      // this.applyFilters();
      // console.log(this.originalData);
    });
  }

  OpenActivityLogDetails(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docid: string,

  ) {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '80%';
    dialogConfig.maxWidth = '200vw';
    dialogConfig.height = '80%';
    dialogConfig.maxHeight = '200vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      docid: docid
    };

    const dialogRef = this.dialog.open(
      ActivityLogUpdateDetailComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`ActivityLogUpdateDetail Dialog result: ${result}`);
    });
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


  /** Selects all rows if they are not all selected; otherwise clear selection. */
  toggleAllRows() {
    if (this.isAllSelected()) {
      this.selection.clear();
      return;
    }
    this.selection.select(...this.dataSource.data);
  }

  /** The label for the checkbox on the passed row */
  // checkboxLabel(row?: PeriodicElement): string {
  //     if (!row) {
  //         return `${this.isAllSelected() ? 'deselect' : 'select'} all`;
  //     }
  //     return `${this.selection.isSelected(row) ? 'deselect' : 'select'} row ${row.employee + 1}`;
  // }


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
    }
    else
      return str.charAt(0).toUpperCase() + str.slice(1);
  }

  //get Emp name, designation and profileImg Start
  getEmpName(id: string) {
    //owner account user 
    console.log("this.userData", this.userData)
    console.log("this.auth.userSubject.getValue()?.uid", this.auth.userSubject.getValue()?.uid)

    if (this.accountDetails["userID"] === id) {
      this.empName = (this.userData.filter(
        (x: any) =>
          x.id.includes(id)
      )).map((item: any) => {
        return item?.fullName ?? item?.displayName
      });
      console.log("this.empName 556", this.empName)
    }

    else {
      this.empName = (this.employeeData.filter(
        (x: any) =>
          x.uid.includes(id)
        
      )).map((item: any) => {
        return item.name;
      });
      console.log("this.empName 566", this.empName)
    }
    return this.empName;

  }
  getEmpDesignation(id: string) {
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

  getEmpProfileImg(id: string) {
    //owner account user 
    if (this.accountDetails["userID"] === id) {
      this.empProfileImg = (this.userData.filter(
        (x: any) =>
          x.id.includes(id)
      )).map((item: any) => {
        return item.profileImg;
      });
    }
    else {
      this.empProfileImg = (this.employeeData.filter(
        (x: any) =>
          x.uid.includes(id)
      )).map((item: any) => {
        return item.profileImg

      });
    }

    return this.empProfileImg;

  }

  //End





}







const ELEMENT_DATA: ActivityLog[] = [

];
