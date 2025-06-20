import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  Inject,
  ViewChild,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import {
  MatDialogRef,
  MatDialog,
  MAT_DIALOG_DATA,
  MatDialogConfig,
} from '@angular/material/dialog';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { ServiceItemMasterFormComponent } from '../../service-item-master/service-item-master-form/service-item-master-form.component';
import { ServiceItemMasterService } from '../../service-item-master/service-item-master.service';
import { MaintenanceTemplateService } from '../maintenance-template.service';
import { MatCheckboxChange } from '@angular/material/checkbox';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { MatTableDataSource } from '@angular/material/table';
import { SelectionModel } from '@angular/cdk/collections';
import { MaintenanceTemplate } from 'src/app/shared/interfaces/maintenance-template';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { ServiceItemMaster } from 'src/app/shared/interfaces/service-item-master';
import { DocumentData, documentId, where } from '@angular/fire/firestore';
import { MatInput } from '@angular/material/input';
import { ServiceCategoryMasterService } from '../../service-category-master/service-category-master.service';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ValidationService } from 'src/app/shared/services/validation.service';

@Component({
  selector: 'app-maintenance-form',
  templateUrl: './maintenance-form.component.html',
  styleUrls: ['./maintenance-form.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaintenanceFormComponent {
  action: string;
  hasChange: boolean;
  // @ViewChild(MatInput, { static: false }) templateNameInput: MatInput;
  @ViewChild('templateNameInput') templateNameInput: ElementRef;
  @ViewChild('timeIntervalVal') timeIntervalVal: ElementRef;
  @ViewChild('intervalTypeVal') intervalTypeVal: any = 'days';
  @ViewChild('kmIntervalVal') kmIntervalVal: ElementRef;
  @ViewChild('filterValue') filterValue: ElementRef;
  @ViewChild('reminderSetting') reminderSetting: ElementRef;
  @ViewChild('reminderSettingType') reminderSettingType: any;
  @ViewChild('priorityLevel') priorityLevel: any;
  maintenanceTemplateForm: FormGroup;
  itemListData: any;
  selectTemplateList: boolean;
  showLoader = false;
  selectedElements: any = [];
  dataSource = new MatTableDataSource<any>();
  selection = new SelectionModel<any>(true, []);
  itemList: any = [];
  tempListData: any = [];
  columnConfigs: ColumnConfig[] = [];

  currentactivityObjData: any

  displayedColumns: string[] = [
    'serviceItem',
    'frequencyInTime',
    'frequencyInKm',
    'reminderSetting',
    'priorityLevel',
    'actions',
  ];
  displayedListColumns: string[] = [
    'itemName',
    'categoryName',
    'description',
    'actions',
  ];
  categoryData: any[] = [];
  newactivityObjData: any;
  currentactivityObjCopyData: any[];
  // filterValue = '';
  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<ServiceItemMasterFormComponent>,
    public itemMasterService: ServiceItemMasterService,
    public maintenanceTemplateService: MaintenanceTemplateService,
    public categoryMasterService: ServiceCategoryMasterService,
    private validationService: ValidationService,
    private cdRef: ChangeDetectorRef,
    public dialog: MatDialog,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.action = 'create';
    this.hasChange = false;
    this.categoryMasterService.getAllCategoryMaster('Active').subscribe(data => {
      this.categoryData = data;
    });
    //Create form based on service item interface
    this.maintenanceTemplateForm = this.fb.group({
      templateName: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(50)]),
      ],
      copyTemplate: [false, Validators.compose([])],
      searchItem: [null, Validators.compose([])],
      templateItemList: [null, Validators.compose([])],
      status: ['Active', Validators.compose([Validators.required])],

    });
  }

  ngOnInit(): void {
    // this.action = 'create';
    this.columnConfigs = [
      {
        columnDef: 'serviceItem',
        header: 'Item Name',
        cell: (element: ServiceItemMaster) => `${element.itemName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'frequencyInTime',
        header: 'Frequency (in Time)',
        cell: (element: ServiceItemMaster) =>
          `${element.timeInterval} ${element.intervalType}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'frequencyInKm',
        header: 'Frequency (in Km)',
        cell: (element: ServiceItemMaster) => `${element.kmInterval} km`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'reminderSetting',
        header: 'Reminder Setting',
        cell: (element: ServiceItemMaster) => `${element.reminderSetting}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'priorityLevel',
        header: 'Priority Level',
        cell: (element: ServiceItemMaster) => `${element.priorityLevel}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
    ];
    this.itemMasterService.getAllItemMaster('Active').subscribe(data => {
      this.itemListData = data;
    });
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    if (this.data.action !== 'view' && this.data.action !== 'edit' && this.data.action == 'create') {
      if (this.templateNameInput) {
        setTimeout(() => {
          // this.templateNameInput.nativeElement.focus({ preventScroll: true });
          this.templateNameInput.nativeElement.focus({ preventScroll: true })
        }, 200);
      }
    }
    // if (this.data.action === 'edit') {
    //   this.action = 'edit';
    //   this.maintenanceTemplateService
    //     .getMaintenanceTemplate(this.data.id)
    //     .then((scm: DocumentData | null) => {
    //       if (!scm) {
    //         this.toasterService.error('Template data not found');
    //         return;
    //       }
    //       this.maintenanceTemplateForm.patchValue(scm as any);
    //       this.itemList = this.maintenanceTemplateForm.value.templateItemList;
    //       this.tempListData = [];
    //       this.selectedElements = [];
    //       this.selection.clear();
    //       this.hasChange = false;
    //       this.currentactivityObjData = [...this.maintenanceTemplateForm.value?.templateItemList];
    //       const templateNameObj = { 
    //         templateName: this.maintenanceTemplateForm.controls['templateName']?.value 
    //       };

    //       this.currentactivityObjData = [
    //         ...this.currentactivityObjData,
    //         templateNameObj
    //       ];
    //       console.log("currentactivityObjData this.maintenanceTemplateForm.value", this.currentactivityObjData);
    //     });
    // } 
    if (this.data.action === 'edit') {
      this.action = 'edit';
      this.maintenanceTemplateService
        .getMaintenanceTemplate(this.data.id)
        .then((scm: DocumentData | null) => {
          if (!scm) {
            this.toasterService.error('Template data not found');
            return;
          }
          this.maintenanceTemplateForm.patchValue(scm as any);
          this.itemList = [...this.maintenanceTemplateForm.value.templateItemList];
          let currentactivityObjCopyData = [...this.maintenanceTemplateForm.value.templateItemList];
          this.tempListData = [];
          this.selectedElements = [];
          this.selection.clear();
          this.hasChange = false;

          // Create a shallow copy of the templateItemList
          this.currentactivityObjData = currentactivityObjCopyData;

          const templateNameObj = {
            templateName: this.maintenanceTemplateForm.controls['templateName']?.value
          };

          // Adding templateNameObj to the currentactivityObjCopyData
          this.currentactivityObjData = [
            ...this.currentactivityObjData,
            templateNameObj
          ];
          sessionStorage.setItem('currentactivityObjCopyData', JSON.stringify(this.currentactivityObjData))

          // // Now this is a separate reference from the form's data
          // this.currentactivityObjData =[ ...this.currentactivityObjCopyData];

          // console.log("currentactivityObjCopyData", this.currentactivityObjCopyData);
          console.log("currentactivityObjData", this.currentactivityObjData);
        });
    }

    else if (this.data.action === 'view') {
      this.action = 'view';
      this.maintenanceTemplateService
        .getMaintenanceTemplate(this.data.id)
        .then((scm: DocumentData | null) => {
          if (!scm) {
            this.toasterService.error('Template data not found');
            return;
          }
          this.maintenanceTemplateForm.patchValue(scm as any);
          this.itemList = this.maintenanceTemplateForm.value?.templateItemList;
          this.maintenanceTemplateForm.disable();
          this.displayedColumns = [
            'serviceItem',
            'frequencyInTime',
            'frequencyInKm',
            'reminderSetting',
            'priorityLevel',
          ];
          this.hasChange = false;
        });
    } else {
      this.tempListData = [];
      this.selectedElements = [];
      this.selection.clear();
      this.action = 'create';
      this.cdRef.detectChanges();
    }
    this.maintenanceTemplateForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
  }

  copyTemplate(event: MatCheckboxChange) {
    if (event.checked) {
      this.selectTemplateList = true;
    } else this.selectTemplateList = false;
  }

  getCategoryName(element: ServiceItemMaster) {
    if (this.categoryData) {
      const foundElement = this.categoryData.find((x: any) => {
        return x.id === element.categoryId;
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

  async copyTemplateChanged(event: any) {
    console.log('event', event);
    if (event && event.target.value) {
      const copyTemp: any =
        await this.maintenanceTemplateService.getMaintenanceTemplate(
          event.target.value
        );
      console.log('copyTemp', copyTemp);
      if (copyTemp) {
        this.selection.clear();
        this.tempListData = [];
        this.selectedElements = [];
        this.maintenanceTemplateForm.patchValue({
          templateName: copyTemp.templateName,
        });
        this.itemList = [...copyTemp.templateItemList];
        this.cdRef.detectChanges();
      }
    }
  }

  addToList(row: PeriodicElement, event: any) {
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

  async addToItemList() {
    this.itemList = [...this.itemList, ...this.selectedElements];
    // this.itemList = this.selectedElements;
    this.itemList.forEach((item: any) => (item['isEdited'] = false));
    // this.cdRef.markForCheck();
    // this.tempListData = [];

    // const idsToFilter = this.itemList.map((item: any) => item.id);
    // this.tempListData = await this.itemListData.filter(
    //   (item: any) => !idsToFilter.includes(item.id)
    // );
    this.tempListData = [];
    this.selectedElements = [];
    this.filterValue.nativeElement.value = '';
    // this.cdRef.markForCheck();
    console.log('itemList', this.itemList, 'tempListData', this.tempListData);
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  async onInputFocus(event: any) {
    if (event.target === this.filterValue.nativeElement) {
      const idsToFilter = this.itemList.map((item: any) => item.id);
      this.tempListData = this.itemListData
        .filter((item: any) => !idsToFilter.includes(item.id))
        .sort((a: any, b: any) => a.itemName.localeCompare(b.itemName));
    }
    // this.tempListData = this.itemListData;
  }

  onInputBlur() {
    this.filterValue.nativeElement.value = '';
  }

  applyFilter(event: Event) {
    const filterText = (
      this.filterValue.nativeElement as HTMLInputElement
    ).value
      .trim()
      .toLowerCase();

    console.log("filterText", filterText);


    if (filterText && filterText !== '' && filterText !== null) {
      this.tempListData = this.tempListData.filter((x: any) =>
        x.itemName.trim().toLowerCase().includes(filterText)
      );
    }

    if (
      this.tempListData.length < 1 &&
      this.filterValue.nativeElement.value === ''
    ) {
      const idsToFilter = this.itemList.map((item: any) => item.id);
      this.tempListData = this.itemListData
        .filter((item: any) => !idsToFilter.includes(item.id))
        .sort((a: any, b: any) => a.itemName.localeCompare(b.itemName));
    }
    // this.filterValue = (event.target as HTMLInputElement).value;
    // this.tempListData = this.tempListData.filter((x: any) =>
    //   x.itemName.trim().toLowerCase().includes(this.filterValue)
    // );
    // if (this.tempListData.length < 1) {
    //   const idsToFilter = this.itemList.map((item: any) => item.id);
    //   this.tempListData = this.itemListData.filter(
    //     (item: any) => !idsToFilter.includes(item.id)
    //   );
    // }
    // this.cdRef.detectChanges();
  }

  /** Selects all rows if they are not all selected; otherwise clear selection. */
  toggleAllRows() {
    // console.log('dataSource', this.dataSource);
    if (this.isAllSelected()) {
      this.selection.clear();
      this.selectedElements = [];
    } else {
      this.selection.select(...this.tempListData);
      this.selectedElements = this.tempListData.slice(); // Copy all elements
    }
  }

  /** Whether the number of selected elements matches the total number of rows. */
  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.tempListData && this.tempListData.length;
    return numSelected === numRows;
  }

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  editItem(i: any) {
    i.isEdited = true;
  }

  saveItem(i: any) {
    console.log('item', i, this.itemList, this.intervalTypeVal);
    i.isEdited = false;
    this.itemList.map((x: any) => {
      if (x.id === i.id) {
        x.timeInterval = this.timeIntervalVal.nativeElement.value;
        x.intervalType = this.intervalTypeVal.value;
        x.kmInterval = this.kmIntervalVal.nativeElement.value;
        x.reminderSetting = this.reminderSetting.nativeElement.value;
        x.reminderSettingType = this.reminderSettingType.value;
        x.priorityLevel = this.priorityLevel.value;
      }
    });
  }

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  deleteItem(i: any) {
    i.isEdited = false;
    this.selection.toggle(i);
    this.itemList = this.itemList.filter((item: any) => item.id !== i.id);
    this.tempListData = [];
  }

  close(status?: string) {
    if (this.action != 'view' && this.hasChange === true) {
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
  submitForm() {
    // Log the updated data
    this.maintenanceTemplateForm.value.templateItemList = this.itemList;
    if (this.action === 'create') {
      this.create();
    } else if (this.action === 'edit') {
      this.update();
    }
  }

  create() {
    this.maintenanceTemplateService
      .createMaintenanceTemplate(<any>this.maintenanceTemplateForm.value)
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.resetForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  update() {
    // this.newactivityObjData = this.itemList;
    this.newactivityObjData = this.itemList;
    console.log("before replace newActiveiyData", this.newactivityObjData);
    console.log("before replace itemList", this.itemList);
    // if(this?.itemList){

    // }
    this.currentactivityObjData = JSON.parse(sessionStorage.getItem('currentactivityObjCopyData') as string);




    const templateNameObj = {
      templateName: this.maintenanceTemplateForm.controls['templateName']?.value
    };

    this.newactivityObjData = [
      ...this.newactivityObjData,
      templateNameObj
    ];
    console.log("Updated currentactivityObjData", this.currentactivityObjData);
    console.log("Updated newactivityObjData", this.newactivityObjData);
    console.log("Updated newactivityObjData this.maintenanceTemplateForm.value", this.maintenanceTemplateForm.value);

    this.maintenanceTemplateService
      .updateMaintenanceTemplate(
        this.data.id,
        <MaintenanceTemplate>this.maintenanceTemplateForm.value,
        this.newactivityObjData, this.currentactivityObjData
      )
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.resetForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  resetForm() {
    this.maintenanceTemplateForm.reset();
  }


  OpenActivityLog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string,
    Page: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '80vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.height = '90vh';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'EntryPage',
      DocId: this.data.id,
      Page: Page,
    };
    const dialogRef = this.dialog.open(
      ActivityLogDetailComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`ActivitylogDetail Dialog result: ${result}`);
    });
  }

  async validateTemplateMaster() {
    const templateName = this.maintenanceTemplateForm.controls['templateName']?.value.toUpperCase().trim();
    if (templateName) {

      let query = [where('templateName', '==', templateName), where('status', '==', 'Delete')]
      await this.validationService.validateAndRecover(
        'maintenanceTemplate',
        query,
        'status',
        this.maintenanceTemplateForm.controls['templateName'],
        MaintenanceFormComponent,
        this.data,
        this.dialogRef
      );
      if (this.data.action === 'create') {
        const queries = [where('templateName', '==', templateName)]
        await this.validationService.checkDuplicationOnCreate(
          'maintenanceTemplate',
          'templateName',
          this.maintenanceTemplateForm.controls['templateName'],
          queries
        );;
      }
      if (this.data.action === 'edit') {
        const queries = [where('templateName', '==', templateName), where(documentId(), '!=', this.data?.id)]
        await this.validationService.checkDuplicationWhileUpdate(
          'maintenanceTemplate',
          'templateName',
          this.maintenanceTemplateForm.controls['templateName'],
          queries
        );
      }
    }
  }

}

export interface PeriodicElement {
  id: string;
  itemName: string;
  timeInterval: number;
  kmInterval: number;
  priorityLevel: string;
  reminderSetting: string;
}
