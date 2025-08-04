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
import { DocumentData } from '@angular/fire/firestore';
import { MatInput } from '@angular/material/input';
import { ServiceCategoryMasterService } from '../../service-category-master/service-category-master.service';
import { InspectionTemplateService } from '../../inspection-template/inspection-template.service';
import { InspectionItemMasterService } from '../../inspection-item-master/inspection-item-master.service';
import { InspectionScheduleService } from '../inspection-schedule.service';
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
import { template } from 'lodash';
import * as moment from 'moment';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { forkJoin, firstValueFrom } from 'rxjs';
import { log } from 'console';

@Component({
  selector: 'app-inspection-form',
  templateUrl: './inspection-form.component.html',
  styleUrls: ['./inspection-form.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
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
  templateListData: any;
  showLoader = false;
  selectedElements: any = [];
  dataSource = new MatTableDataSource<any>();
  selection: any;
  tempData: any = [];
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
  tempDataOption: any[];
  selectedVehicle: any;
  alreadySelectedTemplates: any[] = [];
  dp2: any;

  // itemList: any = [];
  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<ServiceItemMasterFormComponent>,
    public itemMasterService: InspectionItemMasterService,
    public inspectionTemplateService: InspectionTemplateService,
    public inspectionScheduleService: InspectionScheduleService,
    public categoryMasterService: ServiceCategoryMasterService,
    private cdRef: ChangeDetectorRef,
    private validationService: ValidationService,
    public dialog: MatDialog,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any

  ) {
    this.action = this.data.action
    console.log("this.data", this.data);

    // this.categoryMasterService.getAllCategoryMaster().subscribe(data => {
    //   this.categoryData = data;
    // })

    // this.itemMasterService.getAllItemMaster().subscribe(data => {
    //   this.itemListData = data;
    // });

    if (this.data && this.data?.vehicle) {
      console.log('vehicleId', this.data?.vehicle);
      this.selectedVehicle = this.data?.vehicle;
    }
    // this.hasChange = false;
    // this.inspectionTemplateService
    //   .getAllInspectionTemplate("Active")
    //   .subscribe(async (data: any) => {
    //     this.tempData = await data;

    //     if (
    //       this.data &&
    //       this.data?.templateList &&
    //       this.data?.templateList?.length
    //     ) {
    //       this.alreadySelectedTemplates = this.data?.templateList;
    //       this.action = 'edit';
    //     }
    //     console.log(
    //       'templateList',
    //       this.tempData,
    //       this.alreadySelectedTemplates
    //     );
    //     if (this.data && !this.data.data) {
    //       this.templateList = this.tempData.filter((item: any) => {
    //         return !(
    //           this.alreadySelectedTemplates &&
    //           this.alreadySelectedTemplates.some(
    //             (item2: any) => item.id === item2.template
    //           )
    //         );
    //       });
    //     } else {
    //       this.action = 'edit';
    //       this.templateList = this.tempData.filter((item: any) => {
    //         return (
    //           (this.data.data &&
    //             this.data.data.template &&
    //             item.id === this.data.data.template) ||
    //           !(
    //             this.alreadySelectedTemplates &&
    //             this.alreadySelectedTemplates.some(
    //               (item2: any) => item.id === item2.template
    //             )
    //           )
    //         );
    //       });
    //     }
    //   });

    //Create form based on service item interface
    this.maintenanceTemplateForm = this.fb.group({
      templateName: [
        null,
        Validators.compose([
          Validators.required,
          // this.validateTemplate.bind(this),
        ]),
      ],
      lastPerformedDate: [new Date(), Validators.compose([])],
      nextDueDate: [null, Validators.compose([])],
      frequencyInTime: [null, Validators.compose([])],
      frequencyInTimeType: [null, Validators.compose([])],
      frequencyInKm: [null, Validators.compose([])],
      templateItemList: [null, Validators.compose([])],
    });
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  async ngOnInit(): Promise<void> {
    this.initializeData()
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

  async initializeData() {
    forkJoin({
      categoryData: firstValueFrom(this.categoryMasterService.getAllCategoryMaster()),
      itemListData: firstValueFrom(this.itemMasterService.getAllItemMaster()),
      tempData: firstValueFrom(this.inspectionTemplateService.getAllInspectionTemplate("Active")),
      // vehicleTypeMaster: firstValueFrom(this.vtmService.getAllVehicleTypeMaster()),
      // locations: firstValueFrom(this.locationMasterService.getAllLocationMaster())
    }).subscribe(
      (res) => {
        console.log("res123", res);

        this.categoryData = res.categoryData
        this.itemListData = res.itemListData;
        this.tempData = res.tempData;

        if (
          this.data &&
          this.data?.templateList &&
          this.data?.templateList?.length
        ) {
          this.alreadySelectedTemplates = this.data?.templateList;
          this.action = 'edit';
        }

        console.log(
          'templateList',
          this.tempData,
          this.alreadySelectedTemplates
        );

        if (this.data && !this.data.data) {
          this.templateList = this.tempData.filter((item: any) => {
            return !(
              this.alreadySelectedTemplates &&
              this.alreadySelectedTemplates.some(
                (item2: any) => item.id === item2.template
              )
            );
          });
        } else {
          this.action = 'edit';
          this.templateList = this.tempData.filter((item: any) => {
            return (
              (this.data.data &&
                this.data.data.template &&
                item.id === this.data.data.template) ||
              !(
                this.alreadySelectedTemplates &&
                this.alreadySelectedTemplates.some(
                  (item2: any) => item.id === item2.template
                )
              )
            );
          });
        }
      })

    if (this.data && this.data?.data) {
      await this.formatDates(this.data?.data);
      this.getTemplateValue(this.data?.data?.template);
      this.maintenanceTemplateForm.patchValue(this.data?.data);
      this.itemList = this.maintenanceTemplateForm.value.templateItemList
      this.calculateNextDueDate();
      console.log(
        'this.maintenanceTemplateForm',
        this.maintenanceTemplateForm.value
      );
      this.cdRef.detectChanges();
    }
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

  validateTemplate(control: { value: any }) {
    console.log('this.tempData', this.tempData, control);
    if (this.tempData.includes(control.value)) {
      return null;
    }
    const matchingOption = this.tempData.find(
      (option: any) => option['templateName'] === control.value
    );
    return matchingOption ? null : { invalidTemplate: true };
  }

  selectAllText(control: string) {
    this.autoInput1.nativeElement.select();
  }

  formatDates(element: any) {
    if (element!['lastPerformedDate']) {
      element!['lastPerformedDate'] = element!['lastPerformedDate'].toDate();
    }
  }

  getTemplateValue(val: any) {
    console.log('val', val, this.tempData);
    this.inspectionTemplateService
      .getAllInspectionTemplate("Active")
      .subscribe(async (data: any) => {
        this.tempData = await data;
        this.tempData?.map((item: any) => {
          console.log('item', item);
          if (item?.id === val) {
            this.maintenanceTemplateForm.patchValue({ templateName: item });
            console.log(
              'this.maintenanceTemplateForm.',
              this.maintenanceTemplateForm.value
            );
            this.cdRef.detectChanges();
          }
        });
      });
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    if (this.data.action === "create") {
      setTimeout(() => {
        this.autoInput1.nativeElement.focus({ preventScroll: true });
      }, 200);
      this.maintenanceTemplateForm.valueChanges.subscribe(value => {
        this.hasChange = true;
      });
    }
  }

  dateChange(event: any) {
    console.log('event', event);
    this.calculateNextDueDate();
  }

  applyFilter(event: any) {
    this.templateList = this.tempData.filter((x: any) => {
      return (
        x?.templateName?.trim().toLowerCase().includes(event.target.value) &&
        !(
          this.alreadySelectedTemplates &&
          this.alreadySelectedTemplates.some(
            (item2: any) => x.id === item2.template
          )
        )
      );
    });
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

  displayFn(flag: any): string {
    console.log('flag', flag);
    return flag && flag.templateName ? flag.templateName : '';
  }

  async selectValue(event: any) {
    console.log("maintenanceTemplateForm", this.maintenanceTemplateForm.value);

    console.log('option selected', event);
    const template = event.option.value;
    if (template) {
      this.maintenanceTemplateForm.patchValue({
        templateName: template,
        frequencyInKm: template.frequencyInKm ?? null,
        frequencyInTime: template.frequencyInTime ?? null,
        frequencyInTimeType: template.frequencyInTimeType ?? null,
      });
      console.log("maintenanceTemplateForm", this.maintenanceTemplateForm.value);
      this.calculateNextDueDate();

      this.inspectionTemplateService.getInspectionTemplate(template.id).then((data) => {
        this.itemList = data?.['templateItemList']
        console.log('this.itemList', this.itemList);

      })
    }
  }

  calculateNextDueDate(event?: any) {

    if (event) {
      const inputElement = event.target;
      let inputValue = inputElement.value;
      this.validationService.allowNumericWithTwoDecimal(inputElement, inputValue)
    }

    const lastPerformedDate = this.maintenanceTemplateForm && this.maintenanceTemplateForm.get('lastPerformedDate')?.value;
    const frequencyInTime = this.maintenanceTemplateForm.get('frequencyInTime')?.value;
    const frequencyInTimeType = this.maintenanceTemplateForm.get(
      'frequencyInTimeType'
    )?.value;

    if (lastPerformedDate && frequencyInTime && frequencyInTimeType) {
      console.log("lastPerformedDate && frequencyInTime && frequencyInTimeType", lastPerformedDate, frequencyInTime, frequencyInTimeType);

      const date = new Date(lastPerformedDate);
      if (frequencyInTimeType === 'Days') {
        date.setDate(date.getDate() + frequencyInTime);
      } else if (frequencyInTimeType === 'Months') {
        date.setMonth(date.getMonth() + frequencyInTime);
      } else if (frequencyInTimeType === 'Years') {
        date.setFullYear(date.getFullYear() + frequencyInTime);
      }
      this.maintenanceTemplateForm.get('nextDueDate')?.setValue(date);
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

  formatDate(date: Date) {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();
    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;
    // console.log('formatted date:', [day, month, year].join('/'));
    return [day, month, year].join('/');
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
        // const findCategory = this.options.find(
        //   (x: any) => x.category === element.category
        // );
        // if (findCategory) {
        //   findCategory.list.push(element);
        // } else {
        //   this.options.push({
        //     category: element.category,
        //     color: 'primary',
        //     completed: false,
        //     indeterminate: false,
        //     list: [element],
        //   });
        // }

        this.itemList = this.itemList.filter((_: any, x: any) => x !== index);
        console.log("itemList", this.itemList);

        this.cdRef.detectChanges();
      }
    });
  }

  ngAfterViewChecked(): void {
    this.cdRef.detectChanges();
  }

  convertMomentToDate(obj: any) {
    for (const prop in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, prop)) {
        if (obj[prop] instanceof moment) {
          obj[prop] = obj[prop]?.toDate();
        } else if (typeof obj[prop] === 'object') {
          this.convertMomentToDate(obj[prop]);
        }
      }
    }
  }

  async close(status?: string) {
    // await this.convertMomentToDate(this.maintenanceTemplateForm.value);
    console.log(
      'status',
      status,
      this.hasChange,
      this.maintenanceTemplateForm.value
    );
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
    this.maintenanceTemplateForm.value.templateItemList = this.itemList;
    this.convertMomentToDate(this.maintenanceTemplateForm.value)
    console.log('action ', this.action);
    console.log("formData", this.maintenanceTemplateForm.value);

    if (this.action === 'edit') {
      this.update();
    } else {
      this.create();
    }
  }

  create() {
    console.log(
      'this.maintenanceTemplateForm',
      this.maintenanceTemplateForm.value
    );
    const obj: any = {
      vehicle: this.selectedVehicle.id,
      templateList: [
        {
          template: this.maintenanceTemplateForm.value.templateName.id,
          frequencyInTime: this.maintenanceTemplateForm.value.frequencyInTime,
          frequencyInTimeType:
            this.maintenanceTemplateForm.value.frequencyInTimeType,
          frequencyInKm: this.maintenanceTemplateForm.value.frequencyInKm,
          lastPerformedDate:
            this.maintenanceTemplateForm.value.lastPerformedDate,
          nextDueDate: this.maintenanceTemplateForm.value.nextDueDate,
          status: this.maintenanceTemplateForm.value?.status ?? null,
          templateItemList: this.maintenanceTemplateForm.value.templateItemList
        },
      ],
      action: 'create',
    };
    console.log('obj', obj);
    this.inspectionScheduleService
      .createInspectionSchedule(<any>obj)
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.dialogRef.close(success);
          this.resetForm();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  update() {
    if (this.data && this.data.data) {
      const index = this.data.templateList.findIndex(
        (obj: any) => obj.template === this.data.data.template
      );
      const obj = this.maintenanceTemplateForm.value;
      console.log("maintenanceTemplateForm",this.maintenanceTemplateForm.value)
      if (index !== -1) {
        // Replace the object at that index with the new values
        this.data.templateList[index] = {
          template: obj.templateName.id,
          lastPerformedDate: new Date(obj.lastPerformedDate),
          nextDueDate: new Date(obj.nextDueDate),
          frequencyInKm: obj.frequencyInKm,
          frequencyInTime: obj.frequencyInTime,
          frequencyInTimeType: obj.frequencyInTimeType,
          status: obj?.status ?? null,
          templateItemList: this.maintenanceTemplateForm.value.templateItemList
        };
      }
    } else {
      const obj = this.maintenanceTemplateForm.value;
      console.log("maintenanceTemplateForm",this.maintenanceTemplateForm.value)
      const obj3 = {
        template: obj.templateName.id,
        lastPerformedDate: new Date(obj.lastPerformedDate),
        nextDueDate: new Date(obj.nextDueDate),
        frequencyInKm: obj.frequencyInKm,
        frequencyInTime: obj.frequencyInTime,
        frequencyInTimeType: obj.frequencyInTimeType,
        status: obj?.status ?? null,
        templateItemList: this.maintenanceTemplateForm.value.templateItemList
      };
      this.data.templateList.push(obj3);
    }

    const obj2: any = {
      vehicle: this.selectedVehicle.id,
      templateList: this.data.templateList,
      action: 'edit',
    };
    console.log('obj', obj2);
    this.inspectionScheduleService
      .createInspectionSchedule(<any>obj2)
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.dialogRef.close(success);
          this.resetForm();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  resetForm() {
    this.maintenanceTemplateForm.reset();
  }

  checkInvalidDepartment(value: any, data: any) {
    // let value = this.employeeForm.controls['department'].value
    // console.log("data", data);
    if (value) {
      const template = value?.templateName ?? value
      // console.log("template", template);
      // console.log("value", value);
      const isInvalid = this.validationService.checkInvalidData(template, data);
      // console.log("inInvalid", isInvalid);

      if (isInvalid) {
        return true;
      } else {
        return false;
      }
    } else {
      return false;
    }
  }

  truncateTitle(title: string, maxLength: number = 19) {
    // console.log("title", title);
    // let docMaster = this.documentMasterData.filter(data=>data['id'] == title)
    // console.log("docMaster",docMaster[0]?.['title']);
    // let titleValue = docMaster[0]?.['title']
    return title?.length > maxLength ? title?.substring(0, maxLength) + '...' : title;
    // return titleValue
  }
}

