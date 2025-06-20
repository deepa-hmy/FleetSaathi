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
} from '@angular/material/dialog';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { ServiceItemMasterFormComponent } from '../../service-item-master/service-item-master-form/service-item-master-form.component';
import { MatCheckboxChange } from '@angular/material/checkbox';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { MatTableDataSource } from '@angular/material/table';
import { MaintenanceTemplate } from 'src/app/shared/interfaces/maintenance-template';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { ServiceItemMaster } from 'src/app/shared/interfaces/service-item-master';
import { DocumentData, documentId, where } from '@angular/fire/firestore';
import { MatInput } from '@angular/material/input';
import { ServiceCategoryMasterService } from '../../service-category-master/service-category-master.service';
import { InspectionTemplateService } from '../inspection-template.service';
import { InspectionItemMasterService } from '../../inspection-item-master/inspection-item-master.service';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { ValidationService } from 'src/app/shared/services/validation.service';

@Component({
  selector: 'app-inspection-form',
  templateUrl: './inspection-form.component.html',
  styleUrls: ['./inspection-form.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InspectionFormComponent {
  @ViewChild('autoInput1') autoInput1: ElementRef;
  action: string;
  hasChange: boolean;
  @ViewChild(MatInput, { static: false }) templateNameInput: MatInput;
  @ViewChild('timeIntervalVal') timeIntervalVal: ElementRef;
  @ViewChild('copyTemplates') copyTemplates: ElementRef;
  @ViewChild('intervalTypeVal') intervalTypeVal: any = 'days';
  @ViewChild('kmIntervalVal') kmIntervalVal: ElementRef;
  @ViewChild('filterValue') filterValue: ElementRef;
  @ViewChild('reminderSetting') reminderSetting: ElementRef;
  @ViewChild('reminderSettingType') reminderSettingType: any;
  @ViewChild('priorityLevel') priorityLevel: any;
  maintenanceTemplateForm: FormGroup;
  itemListData: any;
  selectTemplateList: boolean;
  templateList: any;
  showLoader = false;
  selectedElements: any = [];
  dataSource = new MatTableDataSource<any>();
  selection: any;
  itemList: any = [];
  tempListData: any = [];
  columnConfigs: ColumnConfig[] = [];
  displayedColumns: string[] = [
    'categoryName',
    'itemName',
    'itemDesc',
    'actions',
  ];
  categoryData: any[] = [];
  allComplete = false;
  options: any[];
  tempOptions: any[];
  currentactivityObjData: any
  tempDataOption: any[];
  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<ServiceItemMasterFormComponent>,
    public itemMasterService: InspectionItemMasterService,
    public inspectionTemplateService: InspectionTemplateService,
    public categoryMasterService: ServiceCategoryMasterService,
    private cdRef: ChangeDetectorRef,
    private validationService: ValidationService,
    public dialog: MatDialog,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.action = 'create';
    this.hasChange = false;
    this.inspectionTemplateService
      .getAllInspectionTemplate("Active")
      .subscribe(data => {
        this.templateList = data;
      });
    this.itemMasterService.getAllItemMaster().subscribe(data => {
      this.itemListData = data;
    });
    this.categoryMasterService.getAllCategoryMaster().subscribe(data => {
      this.categoryData = data;
      this.tempOptions = data.map((category: any) => {
        return {
          category: category?.id,
          // categoryName: category?.categoryName,
          color: 'primary',
          completed: false,
          indeterminate: false,
          list: this.itemListData
            .filter((item1: any) => item1?.category === category?.id)
            .map((item2: any) => {
              return {
                item: item2?.id,
                // itemName: item2?.itemName,
                completed: false,
                color: 'accent',
                description: item2?.description,
              };
            }),
        };
      });
      this.tempDataOption = this.tempOptions;
      this.options = this.tempOptions;
    });

    //Create form based on service item interface
    this.maintenanceTemplateForm = this.fb.group({
      templateName: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(50)]),
      ],
      copyTemplate2: [false, Validators.compose([])],
      copyTemplate: [null, Validators.compose([])],
      searchItem: [null, Validators.compose([])],
      frequencyInTime: [null, Validators.compose([])],
      frequencyInTimeType: [null, Validators.compose([])],
      frequencyInKm: [null, Validators.compose([])],
      templateItemList: [null, Validators.compose([])],
      status: ["Active", Validators.compose([])],
    });
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngOnInit(): void {
    // this.action = 'create';
    this.columnConfigs = [
      {
        columnDef: 'categoryName',
        header: 'Item Category',
        cell: (element: any) => `${element.category}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'itemName',
        header: 'Item Name',
        cell: (element: any) => `${element.item}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'itemDesc',
        header: 'Item Description',
        cell: (element: any) => `${element.description}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
    ];
  }

  filterOptions(options: any[], value: string, control: string): any[] {
    if (value === null) return options;
    const filterValue = value.toLowerCase();
    if (control === 'copyTemplate') {
      return options.filter(option =>
        option['templateName'].toLowerCase().includes(filterValue)
      );
    } else {
      const result: any[] = [];
      options.forEach(async (category: any) => {
        if (!category.list || category.list.length === 0) return;
        const categoryName = this.getCategoryName(
          category.category
        ).toLowerCase();
        const searchValue = value.toLowerCase();
        if (categoryName.includes(searchValue)) {
          result.push(category);
        } else {
          const matchedItems = await category.list.filter((item: any) => {
            const itemName = this.getItemName(item.item).toLowerCase();
            return (
              (categoryName.includes(searchValue) ||
                itemName.includes(searchValue)) &&
              item.completed === false
            );
          });
          if (matchedItems.length > 0) {
            category['list'] = matchedItems;
            result.push(category);
          }
        }
      });
      return result;
    }
  }

  selectAllText(control: string) {
    this.autoInput1.nativeElement.select();
  }

  onOptionSelected(event: MatAutocompleteSelectedEvent): void {
    const tempValue = event.option.value;
    this.maintenanceTemplateForm.patchValue({ copyTemplate: null });
    this.copyTemplateChanged(tempValue);
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    if (this.data.action === 'create') {

      setTimeout(() => {
        this.templateNameInput.focus({ preventScroll: true });
      }, 200);
    }
    if (this.data.action === 'edit') {
      setTimeout(() => {
        this.currentactivityObjData = this.maintenanceTemplateForm.value
      }, 500);
      this.action = 'edit';
      this.inspectionTemplateService
        .getInspectionTemplate(this.data.id)
        .then((scm: DocumentData | null) => {
          if (!scm) {
            this.toasterService.error('Template data not found');
            return;
          }
          this.maintenanceTemplateForm.patchValue(scm as any);
          this.itemList = this.maintenanceTemplateForm.value.templateItemList.sort((a: any, b: any) =>
            this.getCategoryName(b.category).localeCompare(this.getCategoryName(a.category)));
          this.tempListData = [];
          this.selectedElements = [];
          // this.selection.clear();
          this.hasChange = false;
        });
    } else if (this.data.action === 'view') {
      this.action = 'view';
      this.inspectionTemplateService
        .getInspectionTemplate(this.data.id)
        .then((scm: DocumentData | null) => {
          if (!scm) {
            this.toasterService.error('Template data not found');
            return;
          }
          this.maintenanceTemplateForm.patchValue(scm as any);
          this.itemList = this.maintenanceTemplateForm.value.templateItemList;
          this.maintenanceTemplateForm.disable();
          this.displayedColumns = ['categoryName', 'itemName', 'itemDesc'];
          this.hasChange = false;
        });
    } else {
      this.tempListData = [];
      this.selectedElements = [];
      this.action = 'create';
      this.cdRef.detectChanges();
    }
    this.maintenanceTemplateForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });

    if (this.maintenanceTemplateForm) {
      const copyTemplate = this.maintenanceTemplateForm.get('copyTemplate');
      if (copyTemplate) {
        copyTemplate.valueChanges.subscribe(issue => {
          this.inspectionTemplateService.inspectionTemplate$.subscribe(
            async data => {
              this.templateList = await this.filterOptions(
                data,
                issue,
                'copyTemplate'
              );
              this.cdRef.detectChanges();
            }
          );
        });
      }
      const searchItem = this.maintenanceTemplateForm.get('searchItem');
      if (searchItem) {
        searchItem.valueChanges.subscribe(async searchText => {
          this.categoryMasterService
            .getAllCategoryMaster()
            .subscribe(async data => {
              this.categoryData = data;
              this.tempOptions = await data.map((category: any) => {
                return {
                  category: category?.id,
                  // categoryName: category?.categoryName,
                  color: 'primary',
                  completed: false,
                  indeterminate: false,
                  list: this.itemListData
                    .filter((item1: any) => item1?.category === category?.id)
                    .map((item2: any) => {
                      return {
                        item: item2?.id,
                        // itemName: item2?.itemName,
                        completed: false,
                        color: 'accent',
                        description: item2?.description,
                      };
                    }),
                };
              });
            });
          this.cdRef.detectChanges();
          const val: any = this.tempOptions
            .map(option => {
              const filteredList = option.list.filter(
                (listItem: any) =>
                  !this.itemList.some(
                    (item: any) =>
                      option.category === item.category &&
                      listItem.item === item.item
                  )
              );
              return {
                ...option,
                list: filteredList,
              };
            })
            .filter(option => option.list.length > 0);
          this.options = await this.filterOptions(
            val,
            searchText,
            'searchItem'
          );
        });
      }
    }
  }

  async applyFilter(event: Event) {
    this.options = await this.options
      .map(option => {
        const filteredList = option.list.filter(
          (listItem: any) =>
            !this.itemList.some(
              (item: any) =>
                option.category === item.category && listItem.item === item.item
            )
        );
        return {
          ...option,
          list: filteredList,
        };
      })
      .filter(option => option.list.length > 0);
    this.cdRef.detectChanges();
  }

  async onInputFocus(event: Event) {
    this.options = await this.options
      .map(option => {
        const filteredList = option.list.filter(
          (listItem: any) =>
            !this.itemList.some(
              (item: any) =>
                option.category === item.category && listItem.item === item.item
            )
        );
        return {
          ...option,
          list: filteredList,
        };
      })
      .filter(option => option.list.length > 0);
    this.cdRef.detectChanges();
  }

  setParent(checked: boolean, element: any): void {
    element.list.forEach((item: any) => {
      item.completed = checked;
    });
    element.completed = checked;
    element.indeterminate = false;
  }

  setChild(checked: boolean, element: any, item: any): void {
    item.completed = checked;
    element.indeterminate = false;
    if (element.list.every((item: any) => item.completed === true)) {
      element.completed = true;
    } else element.completed = false;
  }

  copyTemplate(event: MatCheckboxChange) {
    if (event.checked) {
      this.maintenanceTemplateForm.value.copyTemplate2 = true;
      this.maintenanceTemplateForm.patchValue({
        copyTemplate: null,
      });
      this.selectTemplateList = true;
    } else {
      this.selectTemplateList = false;
      this.maintenanceTemplateForm.value.copyTemplate2 = false;
    }
  }

  getCategoryName(element: ServiceItemMaster) {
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

  getItemName(element: ServiceItemMaster) {
    if (this.itemListData) {
      const foundElement = this.itemListData.find((x: any) => {
        return x.id === element;
      });
      if (foundElement) {
        return foundElement.itemName;
      } else {
        return '-';
      }
    } else {
      return '-';
    }
  }

  truncateTitle(title: string, maxLength: number = 19) {
    console.log("title", title);
    // let docMaster = this.documentMasterData.filter(data=>data['id'] == title)
    // console.log("docMaster",docMaster[0]?.['title']);
    // let titleValue = docMaster[0]?.['title']
    return title?.length > maxLength ? title?.substring(0, maxLength) + '...' : title;
    // return titleValue
  }

  async copyTemplateChanged(event: any) {
    if (event.option.value) {
      this.selectTemplateList = false;
      const copyTemp: any =
        await this.inspectionTemplateService.getInspectionTemplate(
          event.option.value
        );
      if (copyTemp) {
        this.options = this.tempOptions;
        this.options = this.options.filter((x: any) => {
          return !copyTemp.templateItemList.some(
            (y: any) =>
              x.category === y.category &&
              x.list.some((z: any) => z.item === y.item)
          );
        });
        this.maintenanceTemplateForm.patchValue({
          templateName:
            this.maintenanceTemplateForm.value?.templateName ?? null,
          copyTemplate2: false,
          frequencyInTime:
            this.maintenanceTemplateForm.value?.frequencyInTime ??
            copyTemp?.frequencyInTime,
          frequencyInTimeType:
            this.maintenanceTemplateForm.value?.frequencyInTimeType ??
            copyTemp?.frequencyInTimeType,
          frequencyInKm:
            this.maintenanceTemplateForm.value?.frequencyInKm ??
            copyTemp?.frequencyInKm,
        });
        const newItems = copyTemp.templateItemList.filter(
          (x: any) =>
            !this.itemList.some(
              (y: any) => y.item === x.item && y.category === x.category
            )
        );
        this.itemList = [...this.itemList, ...newItems];
        this.cdRef.detectChanges();
      }
    }
  }

  checkForSelection() {
    return (
      this.options &&
      this.options.some(
        (x: any) => x.list && x.list.some((y: any) => y.completed === true)
      )
    );
  }

  async addToItemList() {
    console.log('click add to item list');
    const filterValues: any = [];
    this.options = this.options.filter((x: any) => {
      x.list = x.list.filter((y: any) => {
        if (y.completed) {
          filterValues.push({
            category: x.category,
            item: y.item,
            description: y.description,
          });
          return false;
        }
        return true;
      });
      return x.list.length > 0;
    });
    this.itemList = [...this.itemList, ...filterValues];
    this.maintenanceTemplateForm.patchValue({
      searchItem: null,
    });
    console.log('itemList', this.itemList);
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  toggleOption(option: string): void {
    if (this.selection.isSelected(option)) {
      this.selection.deselect(option);
    } else {
      this.selection.select(option);
    }
  }

  isSelected(option: string): boolean {
    return this.selection.isSelected(option);
  }

  isIndeterminate(option: string): boolean {
    return this.selection.isIndeterminate(option);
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
  deleteItem(element: any, index: any) {
    const enterAnimationDuration = '225ms';
    const exitAnimationDuration = '225ms';
    const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '350px',
      enterAnimationDuration,
      exitAnimationDuration,
      data: {
        title: 'Are you sure? ',
        message: 'Do you want to delete the record?',
        confirmButtonText: 'Yes',
        cancelButtonText: 'No',
      },
    });
    consfirmDialogRef.afterClosed().subscribe(result => {
      if (result) {
        element.checked = false;
        const findCategory = this.options.find(
          (x: any) => x.category === element.category
        );
        if (findCategory) {
          findCategory.list.push(element);
        } else {
          this.options.push({
            category: element.category,
            color: 'primary',
            completed: false,
            indeterminate: false,
            list: [element],
          });
        }
        this.itemList = this.itemList.filter((x: any, j: any) => j !== index);
        this.cdRef.detectChanges();
      }
    });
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
    let newactivityObjData = this.maintenanceTemplateForm.value
    // console.log("formData",this.maintenanceTemplateForm.value);

    // this.maintenanceTemplateForm.value.templateItemList = this.itemList;
    this.maintenanceTemplateForm.controls['templateName'].setValue(this.maintenanceTemplateForm.controls['templateName'].value.toUpperCase().trim())
    this.maintenanceTemplateForm.controls['templateItemList'].setValue(this.itemList)

    if (this.action === 'create') {
      this.create();
    } else if (this.action === 'edit') {
      this.update(newactivityObjData);
    }
  }

  create() {
    this.inspectionTemplateService
      .createInspectionTemplate(<any>this.maintenanceTemplateForm.value)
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

  update(newactivityObjData: any) {
    this.inspectionTemplateService
      .updateInspectionTemplate(
        this.data.id,
        <MaintenanceTemplate>this.maintenanceTemplateForm.value, newactivityObjData,
        this.currentactivityObjData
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

  async validateTemplate() {
    const templateName = this.maintenanceTemplateForm.controls['templateName']?.value.toUpperCase().trim();
    if (templateName) {

      let query = [where('templateName', '==', templateName), where('status', '==', 'Delete')]
      await this.validationService.validateAndRecover(
        'inspectionTemplate',
        query,
        'status',
        this.maintenanceTemplateForm.controls['templateName'],
        InspectionFormComponent,
        this.data,
        this.dialogRef
      );
      if (this.data.action === 'create') {
        const queries = [where('templateName', '==', templateName)]
        await this.validationService.checkDuplicationOnCreate(
          'inspectionTemplate',
          'templateName',
          this.maintenanceTemplateForm.controls['templateName'],
          queries
        );;
      }
      if (this.data.action === 'edit') {
        const queries = [where('templateName', '==', templateName), where(documentId(), '!=', this.data?.id)]
        await this.validationService.checkDuplicationWhileUpdate(
          'inspectionTemplate',
          'templateName',
          this.maintenanceTemplateForm.controls['templateName'],
          queries
        );
      }
    }
  }
}
