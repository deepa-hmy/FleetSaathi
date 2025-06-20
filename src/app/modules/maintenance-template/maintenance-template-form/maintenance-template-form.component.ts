import { ChangeDetectorRef, Component, Inject } from '@angular/core';
import { DocumentData } from '@angular/fire/firestore';
import { FormGroup, FormBuilder, Validators, FormArray } from '@angular/forms';
import {
  MatDialogRef,
  MatDialog,
  MAT_DIALOG_DATA,
} from '@angular/material/dialog';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ServiceItemMaster } from 'src/app/shared/interfaces/service-item-master';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { ServiceCategoryMasterService } from '../../service-category-master/service-category-master.service';
import { ServiceItemMasterFormComponent } from '../../service-item-master/service-item-master-form/service-item-master-form.component';
import { ServiceItemMasterService } from '../../service-item-master/service-item-master.service';
import { SelectionModel } from '@angular/cdk/collections';
import { MatTableDataSource } from '@angular/material/table';
import { MaintenanceTemplateService } from '../maintenance-template.service';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { MaintenanceTemplate } from 'src/app/shared/interfaces/maintenance-template';
import { MatCheckboxChange } from '@angular/material/checkbox';

@Component({
  selector: 'app-maintenance-template-form',
  templateUrl: './maintenance-template-form.component.html',
  styleUrls: ['./maintenance-template-form.component.scss'],
})
export class MaintenanceTemplateFormComponent {
  action: string;
  showLoader = false;
  itemMasterForm: FormGroup;
  hasChange: boolean;
  enableCreateButton = true;
  itemListData: any;
  itemList: any = [];
  tempItemList: any = [];
  columnFilteringEnabled = false;
  filters: { [key: string]: string[] } = {};
  searchValue = '';
  filteredData = [];
  activeFilters: { column: string; values: string[] }[] = [];
  originalData: ServiceItemMaster[] = [];
  selectTemplateList = false;
  itemListForm: FormGroup;
  tempItemArray: FormArray;
  selectedElements: any = [];
  isEdited = false;
  displayedColumns: string[] = [
    'id',
    'serviceItem',
    'frequencyInTime',
    'frequencyInKm',
  ];
  displayedListColumns: string[] = [
    'itemName',
    'categoryName',
    'description',
    'action',
  ];
  // set table columns
  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'itemName',
      header: 'Item Name',
      cell: (element: ServiceItemMaster) => `${element.itemName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'categoryName',
      header: 'Category Name',
      cell: (element: ServiceItemMaster) => `${element.categoryName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'description',
      header: 'Item Description',
      cell: (element: ServiceItemMaster) => `${element.description}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'timeInterval',
      header: 'Interval in Time',
      cell: (element: ServiceItemMaster) => `${element.timeInterval}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'intervalType',
      header: 'Interval Type',
      cell: (element: ServiceItemMaster) => `${element.intervalType}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'kmInterval',
      header: 'Interval in Kms',
      cell: (element: ServiceItemMaster) => `${element.kmInterval}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];
  dataSource = new MatTableDataSource<any>();
  selection = new SelectionModel<any>(true, []);
  itemName: any;
  timeInterval: any;
  intervalType: any;
  kmInterval: any;
  // logsArray: any;
  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<ServiceItemMasterFormComponent>,
    public categoryMasterService: ServiceCategoryMasterService,
    public itemMasterService: ServiceItemMasterService,
    public maintenanceTemplateService: MaintenanceTemplateService,
    private cdRef: ChangeDetectorRef,
    public dialog: MatDialog,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.action = 'create';
    this.hasChange = false;

    this.itemListForm = this.fb.group({
      tempItemArray: this.fb.array([]),
    });

    this.tempItemArray = this.itemListForm.get('tempItemArray') as FormArray;
    // Initialize the form array with your existing data
    // this.tempItemList.forEach((item: any) => this.addItem(item));

    //Create form based on service item interface
    this.itemMasterForm = this.fb.group({
      templateName: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(50)]),
      ],
      copyTemplate: [false, Validators.compose([])],
      templateListName: [null, Validators.compose([])],
      // logsArray: this.fb.array([this.initRows()]),
    });
  }

  ngOnInit(): void {
    this.action = 'create';
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    this.itemMasterForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
    this.itemMasterService.getAllItemMaster().subscribe(data => {
      this.itemListData = data;
      // this.dataSource = this.itemListData;
      console.log('itemListData', this.itemListData);
      this.cdRef.detectChanges();
    });
  }

  /** Whether the number of selected elements matches the total number of rows. */
  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.itemListData && this.itemListData.length;
    return numSelected === numRows;
  }

  /** Selects all rows if they are not all selected; otherwise clear selection. */
  toggleAllRows() {
    console.log('dataSource', this.dataSource);
    if (this.isAllSelected()) {
      this.selection.clear();
      this.selectedElements = [];
    } else {
      this.selection.select(...this.itemListData);
      this.selectedElements = this.itemListData.slice(); // Copy all elements
    }
  }

  checkboxLabel(row?: PeriodicElement): string {
    if (!row) {
      return `${this.isAllSelected() ? 'deselect' : 'select'} all`;
    }
    return `${this.selection.isSelected(row) ? 'deselect' : 'select'} row ${
      row.id
    }`;
  }

  copyTemplate(event: MatCheckboxChange) {
    if (event.checked) this.selectTemplateList = true;
    else this.selectTemplateList = false;
  }

  checkAllRows() {
    console.log('dataSource', this.dataSource);
    this.isAllSelected();
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  applyFilterOnEnter(event: KeyboardEvent, column: string) {
    if (event.key === 'Enter') {
      event.preventDefault();
      const value = (event.target as HTMLInputElement).value;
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
    const searchValue = this.searchValue.trim().toLowerCase();

    if (!searchValue || searchValue === '') {
      this.applySearch();
    }
  }

  toggleColumnFiltering() {
    this.resetFilters();
    this.columnFilteringEnabled = !this.columnFilteringEnabled;
  }

  applySearch() {
    const searchValue = this.searchValue.trim().toLowerCase();
    if (searchValue !== '') {
      const filteredData =
        this.columnFilteringEnabled && this.activeFilters.length > 0
          ? this.dataSource.filteredData
          : this.originalData;

      const filteredAndSearchedData = filteredData.filter(data =>
        Object.values(data).some((value: any) => {
          if (value) {
            return value.toString().toLowerCase().includes(searchValue);
          }
        })
      );
      this.dataSource.data = filteredAndSearchedData;
    } else {
      this.dataSource.data = this.originalData;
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

  // Helper method to create a FormGroup for each item
  async createItem(item: any) {
    return await this.fb.group({
      itemName: [item.itemName ? this.itemName : null],
      timeInterval: [item.timeInterval ? item.timeInterval : null],
      intervalType: [item.intervalType ? item.intervalType : null],
      kmInterval: [item.kmInterval ? item.kmInterval : null],
    });
  }

  // Helper method to add a new item to the form array
  addItem(item: any) {
    this.tempItemArray = this.itemListForm.get('tempItemArray') as FormArray;
    this.tempItemArray.push(this.createItem(item));
  }

  // initRows() {
  //   return this.fb.group({
  //     itemName: [null, Validators.compose([])],
  //     timeInterval: [null, Validators.compose([])],
  //     intervalType: [null, Validators.compose([])],
  //     kmInterval: [null, Validators.compose([])],
  //   });
  // }

  addToList(row: PeriodicElement, event: any) {
    console.log('row', row, event);
    this.selection.toggle(row);
    if (event.checked === true) {
      this.selectedElements.push(row);
    } else if (event.checked === false) {
      this.selectedElements = this.selectedElements.filter(
        (item: any) => item.id !== row.id
      );
    }
    console.log('this.selectedElements', this.selectedElements);
  }

  addToItemList() {
    this.itemList = this.selectedElements;
    this.itemList.forEach((item: any) => (item['isEdited'] = false));
    this.pushItems(this.itemList);
    this.tempItemList = this.itemList;
    // this.createItem(this.tempItemList);
  }

  pushItems(items: any) {
    console.log('items in pushItems', items);
    for (const item of items) {
      this.tempItemArray.push(this.createItem(item));
    }
  }

  checkEditRow(doc: any): void {
    console.log('docId for edit', doc, this.tempItemList);
    doc.isEdited = true;
    // this.tempItemList.
  }

  checkNewChanges(doc: any): void {
    console.log('docId for save', doc);
    doc.isEdited = false;
  }

  deleteItem(docId: any): void {
    console.log('docId for delete', docId);
  }

  editItem(i: any) {
    console.log('item edit', i);
  }

  close(status?: string) {
    if (this.action != 'view') {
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
        if (result) {
          this.dialogRef.close(status);
        }
      });
    } else {
      this.dialogRef.close(status);
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  submitForm() {}
}

export interface PeriodicElement {
  id: string;
  itemName: string;
  timeInterval: number;
  kmInterval: number;
}

// const ELEMENT_DATA: PeriodicElement[] = [
//   { position: 1, name: 'Hydrogen', weight: 1.0079, symbol: 'H' },
//   { position: 2, name: 'Helium', weight: 4.0026, symbol: 'He' },
//   { position: 3, name: 'Lithium', weight: 6.941, symbol: 'Li' },
//   { position: 4, name: 'Beryllium', weight: 9.0122, symbol: 'Be' },
//   { position: 5, name: 'Boron', weight: 10.811, symbol: 'B' },
//   { position: 6, name: 'Carbon', weight: 12.0107, symbol: 'C' },
//   { position: 7, name: 'Nitrogen', weight: 14.0067, symbol: 'N' },
//   { position: 8, name: 'Oxygen', weight: 15.9994, symbol: 'O' },
//   { position: 9, name: 'Fluorine', weight: 18.9984, symbol: 'F' },
//   { position: 10, name: 'Neon', weight: 20.1797, symbol: 'Ne' },
// ];
