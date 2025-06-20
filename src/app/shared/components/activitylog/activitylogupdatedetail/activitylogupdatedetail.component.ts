import { SelectionModel } from '@angular/cdk/collections';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ScrollStrategy } from '@angular/cdk/overlay';
import { AfterViewInit, Component, Inject, OnInit, ViewChild } from '@angular/core';
import { FormControl } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { ActivityLog } from 'src/app/shared/interfaces/activitylog';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { ActivityLogService } from 'src/app/shared/services/activitylog.service';
import { ConfirmationDialogComponent } from '../../confirmation-dialog/confirmation-dialog.component';
import { object, push } from '@angular/fire/database';
import { number } from 'echarts';

@Component({
  selector: 'app-activitylogupdatedetail',
  templateUrl: './activitylogupdatedetail.component.html',
  styleUrls: ['./activitylogupdatedetail.component.scss']
})
export class ActivityLogUpdateDetailComponent implements OnInit, AfterViewInit {

  displayedColumns: string[] = [];
  columnFilteringEnabled = false;
  originalData: ActivityLog[] = [];
  dataSource = new MatTableDataSource<ActivityLog>(ELEMENT_DATA);
  selection = new SelectionModel<ActivityLog>(true, []);
  ImagePath: string;
  Image: string;
  currentDate: Date = new Date();


  scrollStrategy: ScrollStrategy;
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  activeFilters: { column: string; values: string[] }[] = [];
  searchValue = '';
  itemListData: any;
  itemListData1: any;
  itemListData2: any;
  page: any;
  field: any;

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }


  hasChange: boolean;
  constructor(
    public dialog: MatDialog,
    public dialogRef: MatDialogRef<ActivityLogUpdateDetailComponent>,
    public activityLog: ActivityLogService,
    @Inject(MAT_DIALOG_DATA) public data: any,
  ) {
    this.hasChange = false;
    this.ImagePath = '/assets/img/user/user13.jpg';
    this.Image = 'data:image/';
  }

  @ViewChild(MatSort) sort: MatSort;
  @ViewChild(MatPaginator) paginator: MatPaginator;

  ngAfterViewInit() {
    this.dataSource.sort = this.sort;
    this.dataSource.paginator = this.paginator;
    this.getUpdateActivityLog();

  }
  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
    this.getUpdateActivityLog();
  }

  isImage(value: string | null | undefined): boolean {
    return !!value && typeof value === 'string' && value.startsWith('data:image/');
  }

  getUpdateActivityLog() {
    this.activityLog.getActivityLogUsingDocId(this.data.docid).subscribe((data: any) => {
      console.log("getActivityLogUsingDocId", data);

      const id = data;
      // console.log(id);
      this.originalData = data as ActivityLog[];

      // console.log("ActivityLog", this.originalData[0].details); 
      // console.log("page",this.originalData[0].page);    
      this.page = this.originalData[0]?.page;
      const differences: any = {};
      const detailObj: any = [];
      // for (const k in this.originalData[0].details) {
      //   console.log(typeof(this.originalData[0].details[k]));
      //   // if(typeof(this.originalData[0].details[k]) === "object"){
      //     this.itemListData = this.originalData[0].details[k].oldValue;
      //     this.itemListData1 = this.originalData[0].details[k].newValue;
      //     if(typeof( this.originalData[0].details[k].oldValue)==='string')
      //     {
      //       detailObj.push({
      //         fieldName:this.originalData[0].details[k].fieldName,
      //         oldValue :this.originalData[0].details[k].oldValue,
      //         newValue :this.originalData[0].details[k].newValue,
      //       })
      //     }
      //      //for grid data
      //     else
      //     {

      //    for (var j = 0; j < this.itemListData.length; j++){

      //     console.log( this.itemListData[j]);  
      //     console.log(this.itemListData1[j]);
      //     console.log(this.itemListData[j].itemName)

      //     for (const key in  this.itemListData[j]) {
      //       if ( this.itemListData[j][key] && this.itemListData1[j][key].toDate instanceof Function) {
      //         if ( this.itemListData[j][key] &&  this.itemListData[j][key].seconds !== this.itemListData1[j][key].seconds) {
      //           detailObj.push({
      //             fieldName: key,
      //             oldValue:  this.itemListData[j][key],
      //             newValue: this.itemListData1[j][key],
      //           });
      //           differences[key] = {
      //             old:  this.itemListData[j][key],
      //             new:  this.itemListData[j][key],
      //           };
      //         }
      //       } else if (key === 'isSample' ) {
      //         console.log('do nothing');
      //       } else if ( this.itemListData[j][key] !== null &&  this.itemListData[j][key] !== this.itemListData1[j][key]) {

      //         if(this.page==='maintenanceTemplate'){

      //         }
      //         detailObj.push({                            
      //           fieldName:this.itemListData[j].itemName  + ':' + key   ,
      //           oldValue: typeof(this.itemListData[j][key]) ==='boolean'? this.itemListData[j][key].toString():this.itemListData[j][key],
      //           newValue: typeof(this.itemListData1[j][key]) ==='boolean'? this.itemListData1[j][key].toString():this.itemListData1[j][key],
      //         });
      //         differences[key] = {
      //           old:  this.itemListData[j][key],
      //           new:  this.itemListData1[j][key],
      //         };
      //       }
      //     }
      //     console.log(detailObj);
      //     console.log(differences); 

      //     }
      //   }
      //     this.dataSource.data=detailObj;       
      //     console.log(differences); 
      //     console.log(this.dataSource.data);
      //   // }
      //   // else { 
      //   //   this.dataSource.data=this.originalData[0].details;
      //   // }

      // }

      // Iterate through each detail in the 'details' property of the first ActivityLog object
      for (const k in this.originalData[0].details) {
        console.log(typeof (this.originalData[0].details[k]));

        const detail = this.originalData[0].details[k];
        const oldValue = detail.oldValue;
        const newValue = detail.newValue;

        // Check if oldValue is a string (typically for non-array data)
        if (typeof oldValue === 'string') {
          // Push simple field changes into detailObj
          detailObj.push({
            fieldName: detail.fieldName,
            oldValue: oldValue,
            newValue: newValue,
          });
        } else if (oldValue && typeof oldValue === 'object' && oldValue.seconds !== undefined) {
          // Handle Firestore Timestamp (date) objects
          try {
            const oldValueDate = new Date(oldValue.seconds * 1000);
            const newValueDate = new Date(newValue.seconds * 1000);

            detailObj.push({
              fieldName: detail.fieldName,
              oldValue: oldValueDate.toLocaleDateString(), // Adjust format as needed
              newValue: newValueDate.toLocaleDateString(), // Adjust format as needed
            });

            differences[detail.fieldName] = {
              old: oldValue,
              new: newValue,
            };
          } catch (error) {
            console.error('Error processing timestamp:', error);
          }
        }
        else if (oldValue && typeof oldValue === 'number' || newValue && typeof newValue === 'number' ||
          oldValue && typeof oldValue === 'boolean' || newValue && typeof newValue === 'boolean') {
          try {
            detailObj.push({
              fieldName: detail.fieldName,
              oldValue: oldValue, // Adjust format as needed
              newValue: newValue, // Adjust format as needed
            });

            differences[detail.fieldName] = {
              old: oldValue,
              new: newValue,
            };
          } catch (error) {
            console.error('Error processing timestamp:', error);
          }
        }
        else if (oldValue === null && newValue !== null) {
          // Handle case where oldValue is null and newValue has a value
          detailObj.push({
            fieldName: detail.fieldName,
            oldValue: oldValue,
            newValue: newValue,
          });

          differences[detail.fieldName] = {
            old: oldValue,
            new: newValue,
          };
        }
      }

      // After processing all details, you can assign detailObj to dataSource.data
      this.dataSource.data = detailObj;
      console.log(this.dataSource.data);



    });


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
  /** Whether the number of selected elements matches the total number of rows. */
  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.dataSource.data.length;
    return numSelected === numRows;
  }



  restoreDefaultColumns() {
    this.displayedColumns = this.defaultColumns.slice();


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







  //set table columns
  defaultColumns: string[] = ['fieldName', 'oldValue', 'newValue'];

  allColumns: string[] = ['fieldName', 'oldValue', 'newValue'];




  // set table columns
  columnConfigs: ColumnConfig[] = [

    {

      columnDef: 'fieldName',
      header: 'Field Name',
      //cell:(element: ActivityLog) => `${element.details}`,  
      cell: (element: ActivityLog) =>
        `${element.details.map(item => {
          return item.fieldName;
        })}`,
      sortable: true,
      filterable: true,
      width: '100px'


    },
    {

      columnDef: 'newValue',
      header: 'New Value',
      cell: (element: ActivityLog) =>
        `${element.details.map(item => {
          return item.newValue;
        })}`,
      sortable: true,
      filterable: true,
      width: '100px'


    },
    {

      columnDef: 'oldValue',
      header: 'Old Value',
      cell: (element: ActivityLog) =>
        `${element.details.map(item => {
          return item.oldValue;
        })}`,
      sortable: true,
      filterable: true,
      width: '100px'


    },

  ];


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
        // console.log(`Dialog result: ${result}`);
        if (result) {
          this.dialogRef.close(status);
        }
      });
    } else {
      this.dialogRef.close(status);
    }
  }
}


const ELEMENT_DATA: ActivityLog[] = [
  // {
  //   name: '',
  //   profileImg: '',
  //   designation: '',
  //   action: 'update',
  //   description: '',
  //   details: ['new'],
  //   module: 'tyre',
  //   page: 'Tyre Entry',
  //   timestamp: new Date('11 November 2023 at 21:09:29 UTC+5:30'),
  // }
]


