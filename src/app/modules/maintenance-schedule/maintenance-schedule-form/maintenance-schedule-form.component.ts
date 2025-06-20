import { SelectionModel } from '@angular/cdk/collections';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  Inject,
  ViewChild,
} from '@angular/core';
import { Timestamp } from 'firebase/firestore';
import { DocumentData } from '@angular/fire/firestore';
import { FormGroup, FormBuilder, Validators } from '@angular/forms';
import {
  MatDialogRef,
  MatDialog,
  MAT_DIALOG_DATA,
  MatDialogConfig,
} from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { MaintenanceTemplateService } from '../../maintenance-template/maintenance-template.service';
import { ServiceItemMasterFormComponent } from '../../service-item-master/service-item-master-form/service-item-master-form.component';
import { ServiceItemMasterService } from '../../service-item-master/service-item-master.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import {
  MaintenanceSchedule,
  MaintenanceScheduleList,
} from 'src/app/shared/interfaces/maintenance-schedule';
import { EmployeeMasterService } from '../../employee-master/employee-master.service';
import { MaintenanceScheduleService } from '../maintenance-schedule.service';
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
import { MatInput } from '@angular/material/input';
import { UtilityService } from 'src/app/shared/services/utility.service';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ServiceCategoryMasterService } from '../../service-category-master/service-category-master.service';
import { MaintenanceServiceFormComponent } from '../maintenance-service-form/maintenance-service-form.component';
import * as moment from 'moment';
import { MatDatepickerInputEvent } from '@angular/material/datepicker';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ValidationService } from 'src/app/shared/services/validation.service';

@Component({
  selector: 'app-maintenance-schedule-form',
  templateUrl: './maintenance-schedule-form.component.html',
  styleUrls: ['./maintenance-schedule-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class MaintenanceScheduleFormComponent {
  action: string;
  hasChange: boolean;
  @ViewChild(MatInput, { static: false }) firstInput: MatInput;
  @ViewChild('lastPerformedDate') lastPerformedDate: ElementRef;
  @ViewChild('lastPerformedKms') lastPerformedKms: ElementRef;
  @ViewChild('frequencyInTime') frequencyInTime: ElementRef;
  @ViewChild('frequencyInTimeType') frequencyInTimeType: any;
  @ViewChild('frequencyInKm') frequencyInKm: ElementRef;
  @ViewChild('nextDueDate') nextDueDate: ElementRef;
  @ViewChild('nextDueKms') nextDueKms: ElementRef;
  // @ViewChild('reminderSetting') reminderSetting: ElementRef;
  // @ViewChild('reminderSettingType') reminderSettingType: any;
  @ViewChild('priorityLevel') priorityLevel: any;
  @ViewChild('filterValue1') filterValue1: any;
  @ViewChild('filterValue2') filterValue2: ElementRef;
  @ViewChild('filterValue3') filterValue3: ElementRef;
  itemMasterForm: FormGroup;
  itemListData: any = [];
  selectTemplateList: boolean;
  showLoader = false;
  selectedElements: any = [];
  dataSource = new MatTableDataSource<any>();
  selection = new SelectionModel<any>(true, []);
  itemList: any = [];
  tempListData: any = [];
  currentactivityObjData: any
  columnConfigs: ColumnConfig[] = [];
  displayedColumns: string[] = [
    'serviceItem',
    'lastPerformedDate',
    'lastPerformedKms',
    'frequencyInTime',
    'frequencyInKm',
    'nextDueDate',
    'nextDueKms',
    // 'reminderSetting',
    'priorityLevel',
    'actions',
  ];
  displayedListColumns: string[] = [
    'itemName',
    'categoryName',
    'description',
    'actions',
  ];
  dummyItemListData: any = [];
  dummyTempListData: any = [];
  maintenanceListData: any = [];
  mainListData: any = [];
  tempVehicleList: any = [];
  vehicleList: any = [];
  // empList: any = [];
  tempEmpList: any = [];
  selectedVehicle: any;
  categoryData: DocumentData[];
  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<ServiceItemMasterFormComponent>,
    public itemMasterService: ServiceItemMasterService,
    public maintenanceTemplateService: MaintenanceTemplateService,
    public maintenanceScheduleService: MaintenanceScheduleService,
    public vehicleMasterService: VehicleRegisterService,
    public backendService: BackendService,
    public empMasterService: EmployeeMasterService,
    public utilityService: UtilityService,
    private cdRef: ChangeDetectorRef,
    private categoryMasterService: ServiceCategoryMasterService,
    private validationService: ValidationService,
    public dialog: MatDialog,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.selectedVehicle = data?.vehicle;
    console.log("this.data", this.data);

    this.action = 'create';
    this.hasChange = false;

    //Create form based on service item interface
    this.itemMasterForm = this.fb.group({
      selectedVehicle: [null, Validators.compose([Validators.required])],
      // empList: [null, Validators.compose([Validators.required])],
      selectedItems: [null, Validators.compose([])],
      status: ["Active", Validators.compose([])],
    });
    this.vehicleMasterService.getAllVehicleMaster().subscribe(data => {
      this.vehicleList = data;
    });
    this.itemMasterService.getAllItemMaster('Active').subscribe(data => {
      this.itemListData = data.map(x => ({ ...x, type: 'Item' }));
      this.mainListData = [
        ...new Set([...this.mainListData, ...this.itemListData]),
      ];
    });
    this.maintenanceTemplateService
      .getAllMaintenanceTemplate("Active")
      .subscribe(data => {
        this.maintenanceListData = data.map(x => ({ ...x, type: 'Template' }));
        this.mainListData = [
          ...new Set([...this.mainListData, ...this.maintenanceListData]),
        ];
      });
    if (this.data.action == 'create') {
      this.itemMasterForm.controls['selectedVehicle'].setValue(
        this.selectedVehicle?.id ?? this.selectedVehicle
      );
    }
  }

  ngOnInit(): void {

    console.log("on NgOninit");


    this.columnConfigs = [
      {
        columnDef: 'serviceItem',
        header: 'Item Name',
        cell: (element: MaintenanceSchedule) => `${element.itemName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'lastPerformedDate',
        header: 'Last Performed Date',
        cell: (element: MaintenanceSchedule) => `${element.lastPerformedDate}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'lastPerformedKms',
        header: 'Last Performed Kms',
        cell: (element: MaintenanceSchedule) => `${element.lastPerformedKms}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'frequencyInTime',
        header: 'Frequency (in Time)',
        cell: (element: MaintenanceSchedule) =>
          `${element.frequencyInTime} ${element.frequencyInTime}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'frequencyInKm',
        header: 'Frequency (in Km)',
        cell: (element: MaintenanceSchedule) => `${element.frequencyInKms}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'nextDueDate',
        header: 'Next Due Date',
        cell: (element: MaintenanceSchedule) => `${element.nextDueDate}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'nextDueKms',
        header: 'Next Due Kms',
        cell: (element: MaintenanceSchedule) => `${element.nextDueKms}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      // {
      //   columnDef: 'reminderSetting',
      //   header: 'Reminder Setting',
      //   cell: (element: MaintenanceSchedule) => `${element.reminderSetting}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'priorityLevel',
        header: 'Priority Level',
        cell: (element: MaintenanceSchedule) => `${element.priorityLevel}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
    ];

    this.backendService.getAllVehicleMasterOfLoggedInUser().subscribe(data => {
      this.tempVehicleList = data;
    });
    this.empMasterService.getAllEmployeeMaster('Active').subscribe(data => {
      this.tempEmpList = data;
    });
    // this.empMasterService.getAllEmployeeMaster().subscribe(data => {
    //   this.empList = data;
    // });
    this.categoryMasterService.getAllCategoryMaster().subscribe(data => {
      this.categoryData = data;
    });

    if (this.data.action === 'edit') {
      console.log("on NgOninit edit condition");
      setTimeout(() => {
        this.currentactivityObjData = this.itemMasterForm.value
      }, 500);
      this.action = 'edit';
      this.maintenanceScheduleService
        .getMaintenanceSchedule(this.data.id)
        .then((scm: DocumentData | any) => {
          if (!scm) {
            this.toasterService.error('Schedule data not found');
            return;
          }
          console.log("scm data", scm);

          this.itemList = scm['selectedItems'];
          console.log("scm this.itemList", this.itemList);
          this.itemList.forEach((element: any) => {
            this.formatDates(element);
          });
          // this.itemMasterForm.controls['empList'].setValue(scm['empList']);
          this.backendService
            .getAllVehicleMasterOfLoggedInUser()
            .subscribe(async data => {
              if (data) {
                console.log("getAllVehicleMaster", data);
                const list = (await data) as any[];
                this.selectedVehicle = list.find(
                  (x: any) => x.id === scm['selectedVehicle']
                );
                this.itemMasterForm.controls['selectedVehicle'].setValue(
                  this.selectedVehicle.id
                );
                this.cdRef.markForCheck();
              }
            });
          this.selection.clear();
          this.tempVehicleList = [];
          this.tempListData = [];
          this.selectedElements = [];
          this.hasChange = false;
        });
    } else if (this.data.action === 'view') {
      this.action = 'view';
      this.maintenanceScheduleService
        .getMaintenanceSchedule(this.data.id)
        .then((scm: DocumentData | null) => {
          if (!scm) {
            this.toasterService.error('Schedule data not found');
            return;
          }
          // this.itemMasterForm.controls['empList'].setValue(scm['empList']);
          this.vehicleMasterService
            .getAllVehicleMaster()
            .subscribe(async data => {
              if (data) {
                const list = data as any[];
                this.selectedVehicle = list.find(
                  (x: any) => x.id === scm['selectedVehicle']
                );
                this.itemMasterForm.controls['selectedVehicle'].setValue(
                  this.selectedVehicle.id
                );
              }
            });
          scm['selectedItems'].forEach((element: any) => {
            this.formatDates(element);
          });
          this.itemList = scm['selectedItems'];
          this.selection.clear();
          this.itemMasterForm.disable();
          this.hasChange = false;
        });
    } else {
      this.tempListData = [];
      this.selectedElements = [];
      this.selection.clear();
      this.action = 'create';
    }
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    if (this.action !== 'view' && this.action !== 'edit')
      setTimeout(() => {
        this.firstInput.focus({ preventScroll: true });
      }, 200);
    this.itemMasterForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });

    if (this.data.action === 'create')
      setTimeout(() => {
        this.filterValue2.nativeElement.focus({ preventScroll: true });
      }, 200);
  }

  isDropdownClosed = false;

  onDropdownClosed() {
    this.isDropdownClosed = true;
  }

  checkInvalidCategory(value: any, data: any) {
    if (value) {
      const isInvalid = this.validationService.checkInvalidData(value, data);
      if (isInvalid) {
        return true;
      } else {
        return false;
      }
    } else {
      return false;
    }
  }

  formatDateForInput(date: any): any {
    console.log('date', date);
    // const day = date.getDate().toString().padStart(2, '0');
    // const month = (date.getMonth() + 1).toString().padStart(2, '0');
    // const year = date.getFullYear();

    // return `${year}-${month}-${day}`;
    // return date.toISOString().slice(0, 10);
  }

  selectVehicle(element: any) {
    console.log('element', element);
    this.selectedVehicle = element;
    this.itemMasterForm.patchValue({
      selectedVehicle: this.selectedVehicle.id,
    });
    this.tempVehicleList = [];
    // this.tempVehicleList = [element];
    this.filterValue1.nativeElement.value = '';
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

  // async changeFormat(list: any[]) {
  //   const transformedList = await Promise.all(
  //     list.map(async (element: any) => {
  //       if (element && element.lastPerformedDate) {
  //         const timestampValue = element.lastPerformedDate as Timestamp;
  //         element.lastPerformedDate = timestampValue;
  //       }
  //       console.log('element', element);
  //       return element;
  //     })
  //   );
  //   return transformedList;
  // }

  formatDate(date: Date) {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();
    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;
    return [day, month, year].join('/');
  }

  formatDates(element: any) {
    console.log('lm', element);
    if (element!['lastPerformedDate']) {
      element!['lastPerformedDate'] = element!['lastPerformedDate'].toDate();
    }
    if (element!['nextDueDate']) {
      element!['nextDueDate'] = element!['nextDueDate'].toDate();
    }
  }

  async addToItemList() {
    const uniqueIdsSet = new Set(this.itemList.map((item: any) => item.id));

    this.itemList = [
      ...this.itemList,
      ...this.selectedElements
        .map((element: any) => {
          if (element.type === 'Template') {
            const uniqueTemplateItems = element.templateItemList.filter(
              (item: any) => !uniqueIdsSet.has(item.id)
            );
            return uniqueTemplateItems;
          } else {
            return uniqueIdsSet.has(element.id) ? [] : [element];
          }
        })
        .flat(),
    ];
    const uniqueIdsSet1 = new Set();
    this.itemList = this.itemList.filter((element: any) => {
      if (!uniqueIdsSet1.has(element.id)) {
        uniqueIdsSet1.add(element.id);
        return true;
      }
      return false;
    });
    this.itemList.forEach((item: any) => (item['isEdited'] = false));
    this.tempListData = [];
    this.selectedElements = [];
    this.selection.clear();
    this.filterValue2.nativeElement.value = '';
    this.cdRef.markForCheck();
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  async onInputFocus(flag: string) {
    if (flag === 'filterValue1') {
      console.log('flag', flag);
      this.tempVehicleList = this.vehicleList;
    } else if (flag === 'filterValue3') {
      this.tempEmpList = [];
    } else {
      this.selection.clear();
      this.selectedElements = [];
      this.tempListData = [];
      if (this.itemList && this.itemList.length) {
        const idsToFilter = this.itemList.map((item: any) => item.id);
        this.tempListData = this.mainListData.filter(
          (item: any) => !idsToFilter.includes(item.id).sort((a: any, b: any) => {
            if (a.itemName < b.itemName) return -1;
            if (a.itemName > b.itemName) return 1;

            // If itemName is the same, sort by templateName
            if (a.templateName < b.templateName) return -1;
            if (a.templateName > b.templateName) return 1;

            // If both are the same, maintain order
            return 0;
          })
        );
        console.log("tempListData inside if", this.tempListData);

      } else {
        this.tempListData = this.mainListData.sort((a: any, b: any) => {
          if (a.itemName < b.itemName) return -1;
          if (a.itemName > b.itemName) return 1;

          // If itemName is the same, sort by templateName
          if (a.templateName < b.templateName) return -1;
          if (a.templateName > b.templateName) return 1;

          // If both are the same, maintain order
          return 0;
        });
        console.log("tempListData inside else", this.tempListData);

      }
    }
  }

  onInputBlur(flag: string) {
    if (flag === 'filterValue1') {
      console.log('flag', flag);
      this.filterValue1.nativeElement.value = '';
    } else if (flag === 'filterValue3') {
      this.filterValue3.nativeElement.value = '';
    } else {
      this.selectedElements = [];
      this.filterValue2.nativeElement.value = '';
    }
  }

  applyFilter(event: Event, flag: string) {
    if (flag === 'filterValue1') {
      const filterText = (
        this.filterValue1.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();
      console.log('flag', flag);
      this.tempVehicleList = this.vehicleList.filter(
        (x: any) =>
          x.numberPlate.trim().toLowerCase().includes(filterText) ||
          x.vehicleTypeMaster.trim().toLowerCase().includes(filterText)
      );
    } else if (flag === 'filterValue3') {
      const filterText = (
        this.filterValue3.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();
      console.log('flag', flag);
      // this.tempEmpList = this.empList.filter((x: any) =>
      //   x.name.trim().toLowerCase().includes(filterText)
      // );
    } else {
      const filterText = (
        this.filterValue2.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();
      console.log('filterText', filterText, this.tempListData);
      if (this.itemList && this.itemList.length) {
        const idsToFilter = this.itemList.map((item: any) => item.id);
        this.tempListData = this.mainListData.filter(
          (x: any) =>
            !idsToFilter.includes(x.id) &&
            (x.type === 'Item'
              ? x.itemName.toLowerCase().includes(filterText)
              : x.templateName.toLowerCase().includes(filterText))
        );
      } else {
        this.tempListData = this.mainListData.filter((x: any) =>
          x.type === 'Item'
            ? x.itemName.toLowerCase().includes(filterText)
            : x.templateName.toLowerCase().includes(filterText)
        );
      }
      if (
        this.tempListData.length < 1 &&
        this.filterValue2.nativeElement.value === ''
      ) {
        const idsToFilter = this.itemList.map((item: any) => item.id);
        this.tempListData = this.mainListData.filter(
          (item: any) => !idsToFilter.includes(item.id)
        );
      }
    }
  }

  /** Selects all rows if they are not all selected; otherwise clear selection. */
  toggleAllRows() {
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
  // editItem(i: any) {
  //   console.log("edit Item",i);

  //   // this.lastPerformedDate.nativeElement.value = moment(i.lastPerformedDate);
  //   i.isEdited = true;
  //   // console.log('iiiiiiiiiii', i, this.lastPerformedDate.nativeElement.value);
  //   // this.lastPerformedDate.nativeElement.value = this.formatDate(
  //   //   i.lastPerformedDate
  //   // );
  // }

  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    element: any
  ): void {
    //open maintenance template form dialog
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      maintenanceSerivceData: element,
    };
    const dialogRef = this.dialog.open(
      MaintenanceServiceFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log('MaintenanceTemplateForm Dialog result:', result);

      let formData = result;
      console.log('maintenanceTemplateForm Dialog result FormData:', formData);

      this.itemList.map((x: any) => {
        if (x.id === formData.id) {
          // x.itemName = this.itemName.nativeElement.value;
          x.lastPerformedDate = formData.lastPerformedDate;
          x.lastPerformedKms = formData.lastPerformedKms;
          x.frequencyInTime = formData.frequencyInTime;
          x.frequencyInTimeType = formData.frequencyInTimeType;
          x.frequencyInKm = formData.frequencyInKm;
          x.nextDueDate = formData.nextDueDate;
          x.nextDueKms = formData.nextDueKms;
          x.priorityLevel = formData.priorityLevel;
        }
      });

    });
  }

  changeDate(event: any) {
    console.log('event of date changed', moment(event.value));
    this.lastPerformedDate.nativeElement.value = moment(event.value);
  }

  saveItem(i: any) {
    i.isEdited = false;
    console.log('iiiiiii', i, this.lastPerformedDate.nativeElement.value);
    this.itemList.map((x: any) => {
      if (x.id === i.id) {
        // x.itemName = this.itemName.nativeElement.value;
        x.lastPerformedDate = this.lastPerformedDate.nativeElement.value;
        x.lastPerformedKms = this.lastPerformedKms.nativeElement.value;
        x.frequencyInTime = this.frequencyInTime.nativeElement.value;
        x.frequencyInTimeType = this.frequencyInTimeType.value;
        x.frequencyInKm = this.frequencyInKm.nativeElement.value;
        x.nextDueDate = this.nextDueDate.nativeElement.value;
        x.nextDueKms = this.nextDueKms.nativeElement.value;
        // x.reminderSetting = this.reminderSetting.nativeElement.value;
        // x.reminderSettingType = this.reminderSettingType.value;
        x.priorityLevel = this.priorityLevel.value;
      }
    });
    // this.itemMasterForm.patchValue({
    //   selectedItems: this.itemList,
    // });
  }

  validateDate(inputValue: any): any {
    console.log('inputValue: ', inputValue);
    const DATE_FORMAT = 'DD/MM/YYYY';
    const isValid = moment(inputValue, DATE_FORMAT, true).isValid();
    console.log('isValid: ', isValid);
    return !isValid;
  }
  // validateDate(inputValue: any): any {
  //   console.log('inputValue: ', inputValue);
  //   const DATE_FORMAT = 'DD/MM/YYYY';
  //   // const inputValue = inputValue;
  //   console.log(
  //     'moment(inputValue, DATE_FORMAT, true).isValid()',
  //     moment(inputValue, DATE_FORMAT, true).isValid()
  //   );
  //   if (!moment(inputValue, DATE_FORMAT, true).isValid()) {
  //     return true;
  //   } else {
  //     return false;
  //   }
  // }

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  deleteItem(i: any) {
    i.isEdited = false;
    this.selection.toggle(i);
    this.itemList = this.itemList.filter((item: any) => item.id !== i.id);
    this.tempListData = [];
  }

  deSelectVehicle(element: any) {
    this.selectedVehicle = undefined;
    this.tempVehicleList = this.vehicleList;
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
    let newactivityObjData = this.itemMasterForm.value
    console.log("itemMasterForm", this.itemMasterForm.value);
    console.log("itemMasterForm", this.itemList);

    this.itemList.map((x: any) => {
      console.log('x', x);
      if (
        x.lastPerformedDate &&
        typeof x.lastPerformedDate === 'object' &&
        x.lastPerformedDate.seconds !== undefined &&
        x.lastPerformedDate.nanoseconds !== undefined
      ) {
        console.log('do nothing');
        return x;
      } else {
        if (x.lastPerformedDate && x.lastPerformedDate instanceof Date) {
          const date: any = this.formatDate(x.lastPerformedDate);
          const [day, month, year] = date.split('/').map(Number);
          x.lastPerformedDate = Timestamp.fromDate(
            new Date(year, month - 1, day)
          );
        } else if (x.lastPerformedDate) {
          const parts = x.lastPerformedDate.split('/');
          const day = parseInt(parts[0], 10);
          const month = parseInt(parts[1], 10) - 1; // Months are 0-indexed in JavaScript
          const year = parseInt(parts[2], 10);
          x.lastPerformedDate = Timestamp.fromDate(new Date(year, month, day));
        }
      }
      if (
        x.nextDueDate &&
        typeof x.nextDueDate === 'object' &&
        x.nextDueDate.seconds !== undefined &&
        x.nextDueDate.nanoseconds !== undefined
      ) {
        console.log('do nothing');
        return x;
      } else {
        if (x.nextDueDate && x.nextDueDate instanceof Date) {
          const date: any = this.formatDate(x.nextDueDate);
          const [day, month, year] = date.split('/').map(Number);
          x.nextDueDate = Timestamp.fromDate(new Date(year, month - 1, day));
        } else if (x.nextDueDate) {
          const parts = x.nextDueDate.split('/');
          const day = parseInt(parts[0], 10);
          const month = parseInt(parts[1], 10) - 1; // Months are 0-indexed in JavaScript
          const year = parseInt(parts[2], 10);
          x.nextDueDate = Timestamp.fromDate(new Date(year, month, day));
        }
      }
      return x;
    });
    console.log(
      'itemList',
      this.itemList,
      this.itemMasterForm.value,
      'this.selectedVehicle',
      this.selectedVehicle
    );
    this.itemMasterForm.value.selectedItems = this.itemList;
    // this.itemMasterForm.value.selectedVehicle = this.selectedVehicle;
    if (this.action === 'create') {
      this.create();
    } else if (this.action === 'edit') {
      this.update(newactivityObjData);
    }
  }

  create() {
    console.log("this.itemMasterForm.value", this.itemMasterForm.value);

    this.maintenanceScheduleService
      .createMaintenanceSchedule(
        <MaintenanceScheduleList>this.itemMasterForm.value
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

  update(newactivityObjData: any) {
    this.maintenanceScheduleService
      .updateMaintenanceSchedule(this.data.id,
        <any>this.itemMasterForm.value,
        newactivityObjData, this.currentactivityObjData)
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
    this.itemMasterForm.reset();
  }

  getCategoryName(category: any) {
    if (this.categoryData) {
      const foundElement = this.categoryData.find((x: any) => {
        return x.id === category;
      });
      if (foundElement) {
        return foundElement['categoryName'];
      } else {
        return ' ';
      }
    } else {
      return ' ';
    }
  }

  onFilterApplied(flag: string) {
    if (flag === 'filterValue1') {
      const filterText = (
        this.filterValue1.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();
      this.tempVehicleList = this.vehicleList.filter(
        (x: any) =>
          (x.yearOfManufacture &&
            x.yearOfManufacture
              .toString()
              .trim()
              .toLowerCase()
              .includes(filterText)) ||
          x.make.trim().toLowerCase().includes(filterText) ||
          x.model.trim().toLowerCase().includes(filterText) ||
          x.numberPlate.trim().toLowerCase().includes(filterText) ||
          x.vehicleTypeMaster.trim().toLowerCase().includes(filterText)
      );
    }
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

  getBgColor(cellValue: string): string {
    if (cellValue.toUpperCase() === 'LOW') {
      return 'text-soft-success';
    } else if (cellValue.toUpperCase() === 'HIGH') {
      return 'text-soft-danger';
    } else {
      return 'text-soft-warning';
    }
  }

}

