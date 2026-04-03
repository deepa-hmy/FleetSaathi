import { SelectionModel } from '@angular/cdk/collections';
import {
  ChangeDetectionStrategy,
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
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { MaintenanceTemplateService } from '../../maintenance-template/maintenance-template.service';
import { ServiceItemMasterService } from '../../service-item-master/service-item-master.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { EmployeeMasterService } from '../../employee-master/employee-master.service';
import { MaintenanceScheduleService } from '../../maintenance-schedule/maintenance-schedule.service';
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
import * as moment from 'moment';
import { MatInput } from '@angular/material/input';
import { UtilityService } from 'src/app/shared/services/utility.service';
import { ReportIssueEntry } from 'src/app/shared/interfaces/reoprt-issue-entry';
import { ReportIssueEntryService } from '../report-issue-entry.service';
import { ServiceCategoryMasterService } from '../../service-category-master/service-category-master.service';
import { NewFileManagerComponent } from 'src/app/shared/components/file-manager/file-manager.component';
import { IssueTrackerService } from '../../issue-tracker/issue-tracker.service';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { AuthService } from 'src/app/shared/services/auth.service';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { AddEditEntryComponent } from '../add-edit-entry/add-edit-entry.component';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { BackendService } from '@app/shared/services/backend.service';

@Component({
  selector: 'app-report-issue-entry-form',
  templateUrl: './report-issue-entry-form.component.html',
  styleUrls: ['./report-issue-entry-form.component.scss'],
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
export class ReportIssueEntryFormComponent {
  action: string;
  hasChange: boolean;
  @ViewChild(MatInput, { static: false }) firstInput: MatInput;
  @ViewChild('dateReported') dateReported: ElementRef;
  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('autoInput2') autoInput2: ElementRef;
  @ViewChild('autoInput3') autoInput3: ElementRef;
  @ViewChild('filterValue1') filterValue1: any;
  itemMasterForm: FormGroup;
  itemListData: any = [];
  showLoader = false;
  today = new Date();
  selectedElements: any = [];
  selection = new SelectionModel<any>(true, []);
  itemList: any = [];
  tempListData: any = [];
  priorityList: string[] = ['High', 'Medium', 'Low'];
  // statusList: string[] = ['Open', 'Inprogress', 'Resolved', 'Closed'];
  tempVehicleList: any = [];
  vehicleList: any = [];
  empList: any = [];
  tempEmpList: any = [];
  idleVehicles: any = [];
  categoryData: any = [];
  categoryAllData: any = [];
  selectedVehicle: any;
  oldIssueType: any;
  oldVehicle: any;
  isDisabled = false;
  title: any;
  // Employees data
  allEmployees: EmployeeMaster[] = [];
  loggedInUserId: string | undefined = '';
  columnConfigs2: ColumnConfig[] = [];
  entryList: any = [];

  currentactivityObjData: any

  faultData: any = [];
  displayedColumns2: string[] = [
    'category',
    'fault',
    'priorityLevel',
    'description',
    'actions',
  ];
  constructor(
    private backendService: BackendService,
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<ReportIssueEntryFormComponent>,
    public itemMasterService: ServiceItemMasterService,
    public maintenanceTemplateService: MaintenanceTemplateService,
    public maintenanceScheduleService: MaintenanceScheduleService,
    public reportIssueEntryService: ReportIssueEntryService,
    public vehicleMasterService: VehicleRegisterService,
    public empMasterService: EmployeeMasterService,
    public categoryMasterService: ServiceCategoryMasterService,
    public utilityService: UtilityService,
    private cdRef: ChangeDetectorRef,
    public dialog: MatDialog,
    public issueTrackerService: IssueTrackerService,
    public authService: AuthService,
    private vtmService: VehicleTypeMasterService,
    public validationService: ValidationService,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {

    this.vtmService.getAllVehicleTypeMaster();

    console.log("this.data", this.data);

    this.action = 'create';
    this.hasChange = false;

    //Create form based on service item interface
    this.itemMasterForm = this.fb.group({
      refId: [null, Validators.compose([])],
      refDate: [new Date(), Validators.compose([Validators.required])],
      selectedVehicle: [null, Validators.compose([Validators.required])],
      // issueType: [
      //   null,
      //   Validators.compose([
      //     Validators.required,
      //     this.validateIssueType.bind(this),
      //   ]),
      // ],
      // issueDescription: [null, Validators.compose([])],
      // priorityLevel: [
      //   'Low',
      //   Validators.compose([
      //     Validators.required,
      //     this.validatePriorityIssue.bind(this),
      //   ]),
      // ],
      // status: [
      //   'Open',
      //   Validators.compose([
      //     Validators.required,
      //     this.validateStatus.bind(this),
      //   ]),
      // ],
      dateReported: [new Date(), Validators.compose([Validators.required])],
      reportedBy: [null, Validators.compose([Validators.required])],
      // statusRemarks: [null, Validators.compose([])],
      beforeFix: [[], Validators.compose([])],
      afterFix: [[], Validators.compose([])],
      entryList: [[], Validators.compose([])],
    });
    // this.itemMasterForm.get('refId')?.disable();
    // this.vehicleMasterService.getAllVehicleMaster().subscribe(data => {
    //   this.vehicleList = data;
    //   this.idleVehicles = data.filter((x: any) => x?.['vehicleStatus']?.toLowerCase()?.trim() == 'idle')
    // });

    this.categoryMasterService.getAllCategoryMaster().subscribe(data => {
      this.categoryData = data;
    });
    this.reportIssueEntryService.getFaultTypes().subscribe((data: any) => {
      this.faultData = data;
    });
    this.reportIssueEntryService.getAllEmployees().subscribe(res => {
      this.allEmployees = res.filter((x: any) => {
        return x['type'] === 'employee' && x.status === 'Active';
      });
      // this.loggedInUserId = this.allEmployees.find((x: any) => x.uid == this.authService.userSubject.getValue()?.uid)?.id;
      this.loggedInUserId = this.authService.userSubject.getValue()?.uid;
    });
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngOnInit(): void {
    this.columnConfigs2 = [
      {
        columnDef: 'category',
        header: 'Category',
        cell: (element: any) => {
          return `${this.getCategoryName(element)}`;
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'fault',
        header: 'Fault',
        cell: (element: any) => {
          return `${this.getFaultName(element)}`;
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'priorityLevel',
        header: 'Priority Level',
        cell: (element: any) => {
          return `${element.priorityLevel}`;
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'description',
        header: 'Description',
        cell: (element: any) => {
          return `${element.issueDescription}`;
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
    ];
    // this.action = 'create';
    this.title = this.data && this.data.title;
    // this.vehicleMasterService.getAllVehicleMaster().subscribe(data => {
    //   this.tempVehicleList = data;
    // });

    //==
    this.backendService.getAllVehicleMasterOfLoggedInUser("Active").subscribe(data => {
      this.vehicleList = data ?? [];

      //  Filter only Owned vehicles (adjust field name if needed)
      const ownedVehicles = this.vehicleList.filter((x: any) =>
        (x?.ownership || '').toLowerCase().trim() === 'owned'
      );

      this.tempVehicleList = [...ownedVehicles];

      // Keep your existing idle logic but apply on owned vehicles
      this.idleVehicles = ownedVehicles.filter((x: any) =>
        (x?.vehicleStatus || '').toLowerCase().trim() === 'idle'
      );
      console.log(data[0])

      this.cdRef.detectChanges();
    });

    //==

    this.empMasterService.getAllEmployeeMaster('Active').subscribe(data => {
      const uniqueEmployees = this.removeDuplicateEmployees(data);
      this.empList = uniqueEmployees;
      this.tempEmpList = uniqueEmployees;
      this.cdRef.detectChanges();
    });
    if (this.itemMasterForm) {
      // const issueType = this.itemMasterForm.get('issueType');
      // if (issueType) {
      //   // this.categoryMasterService.getAllCategoryMaster().subscribe(data => {
      //   //   this.categoryData = data;
      //   // });
      //   issueType.valueChanges.subscribe(issue => {
      //     this.categoryMasterService.getAllCategoryMaster().subscribe(data => {
      //       this.categoryData = this.filterOptions(data, issue, 'issueType');
      //     });
      //   });
      // }
      const priorityLevel = this.itemMasterForm.get('priorityLevel');
      if (priorityLevel) {
        const list = ['High', 'Medium', 'Low'];
        priorityLevel.valueChanges.subscribe(type => {
          console.log('type', type);
          this.priorityList = this.filterOptions(list, type, 'priorityLevel');
        });
      }
      const reportedBy = this.itemMasterForm.get('reportedBy');
      if (reportedBy) {
        reportedBy.valueChanges.subscribe(value => {
          const isEmployeeId = this.empList?.some(
            (emp: any) => emp.id === value
          );
          if (value && typeof value === 'string' && !isEmployeeId) {
            // user is typing a name
            this.tempEmpList = this.filterOptions(this.empList, value, 'reportedBy');
          } else {
            // selected value OR patched ID
            this.tempEmpList = this.empList;
          }
          this.cdRef.detectChanges();
        });
      }
      // const changeStatus = this.itemMasterForm.get('status');
      // if (changeStatus) {
      //   const status = ['Open', 'Inprogress', 'Resolved', 'Closed'];
      //   changeStatus.valueChanges.subscribe(type => {
      //     this.statusList = this.filterOptions(status, type, 'status');
      //   });
      // }
    }

    if (this.data.action === 'edit') {
      // this.validationService.showLoader = true;
      setTimeout(() => {
        this.currentactivityObjData = this.itemMasterForm.value
      }, 500);
      this.action = 'edit';
      console.log("this.data.refId", this.data.refId);
      this.reportIssueEntryService
        .getReportIssueEntryByRefId(this.data.refId, this.data.selectedVehicle)
        .then((scm: DocumentData | any) => {
          if (!scm) {
            this.toasterService.error('Location not found');
            return;
          }
          const val = scm[0];
          console.log("getReportIssueEntryByRefId", val);
          this.formatDates(val);
          console.log("this.itemMasterForm.value before patch", this.itemMasterForm.value);
          this.itemMasterForm.patchValue({
            ...val,
            selectedVehicle: val?.selectedVehicle ?? null,
            entryList: scm
          });
          this.patchReportedBySafely(val.reportedBy);
          console.log("this.itemMasterForm.value After Patch", this.itemMasterForm.value);
          console.log("EDIT RECORD VEHICLE ID", val.selectedVehicle);
          // Extract the properties for entryList
          // Create the entryList with the desired properties
          // const entryList = [{
          //   faultType: val.faultType,
          //   issueType: val.issueType,
          //   priorityLevel: val.priorityLevel,
          //   issueDescription: val.issueDescription,
          // }];

          // // Prepare the object for patching, excluding entryList
          // const { entryList: _, ...otherValues } = val;

          // this.itemMasterForm.patchValue({
          //   ...otherValues,
          //   entryList: entryList // Patch only the selected properties to entryList
          // });
          // console.log("this.itemMasterForm.value After Patch", this.itemMasterForm.value);


          this.entryList = scm;
          this.entryList = this.entryList.filter(
            (x: any) => x.selectedVehicle === this.itemMasterForm.value.selectedVehicle
          );
          // Initiate change detection manually if required
          this.cdRef.detectChanges();

          this.vehicleMasterService.getAllVehicleMaster().subscribe(data => {
            console.log("getAllVehicleMaster", data);

            if (data) {
              const list = data as any[];

              const vehicleId = val?.selectedVehicle || this.itemMasterForm.value.selectedVehicle;

              this.selectedVehicle = list.find(
                (x: any) => x.id === vehicleId
              );

              console.log("selectedVehicle FOUND", this.selectedVehicle);

              if (this.selectedVehicle) {
                this.itemMasterForm.controls['selectedVehicle'].setValue(
                  this.selectedVehicle.id
                );

                this.oldVehicle = this.selectedVehicle.id;

                // ADD THIS LINE
                this.cdRef.detectChanges();
              }

              this.cdRef.markForCheck();
            }
          });
          console.log('scm', this.entryList, this.itemMasterForm.value);

          // Reset hasChange flag
          this.hasChange = false;
          this.validationService.showLoader = false;
          // this.categoryMasterService
          //   .getAllCategoryMaster()
          //   .subscribe(async data => {
          //     if (data) {
          //       const list = (await data) as any[];
          //       const selectedCategory = list.find(x =>
          //       this.itemMasterForm.value.issueType.includes(x.id)
          //     );
          //     this.itemMasterForm.patchValue({
          //       issueType: selectedCategory.categoryName,
          //     });
          //     this.autoInput1.nativeElement.value =
          //       selectedCategory.categoryName;
          //     this.oldIssueType = selectedCategory.id;
          //     this.itemMasterForm.updateValueAndValidity();
          //     }
          //   });

          //   this.itemMasterForm.patchValue(val as any);
          //   this.itemMasterForm.value.entryList = scm;
          //   this.entryList = scm;
          //   this.cdRef.detectChanges();
          //   this.vehicleMasterService
          //     .getAllVehicleMaster()
          //     .subscribe(async data => {
          //       if (data) {
          //         const list = (await data) as any[];
          //         this.selectedVehicle = list.find(
          //           (x: any) => x.id === val['selectedVehicle']
          //         );
          //         this.itemMasterForm.controls['selectedVehicle'].setValue(
          //           this.selectedVehicle.id
          //         );
          //         this.oldVehicle = this.selectedVehicle.id;
          //         this.cdRef.markForCheck();
          //       }
        });
      //   console.log('scm', this.entryList, this.itemMasterForm.value);
      //   this.hasChange = false;
      // });
    } else if (this.data.action === 'view') {
      // this.validationService.showLoader = true;
      this.action = 'view';
      this.reportIssueEntryService
        .getReportIssueEntryByRefId(this.data.refId)
        .then((scm: DocumentData | null) => {
          if (!scm) {
            this.toasterService.error('Report fault entry data not found');
            return;
          }
          console.log('scm', scm);
          const val = scm[0];

          this.formatDates(val);
          this.itemMasterForm.patchValue(val as any);
          this.itemMasterForm.patchValue(val as any);
          this.patchReportedBySafely(val.reportedBy);
          this.vehicleMasterService
            .getAllVehicleMaster()
            .subscribe(async data => {
              if (data) {
                const list = (await data) as any[];
                this.selectedVehicle = list.find(
                  (x: any) => x.id === val['selectedVehicle']
                );
                this.itemMasterForm.controls['selectedVehicle'].setValue(
                  this.selectedVehicle.id
                );
                this.cdRef.markForCheck();
              }
            });
          this.itemMasterForm.patchValue({
            entryList: scm
          });
          this.entryList = scm;
          this.entryList = this.entryList.filter(
            (x: any) => x.selectedVehicle === this.itemMasterForm.value.selectedVehicle
          );
          this.itemMasterForm.disable();
          this.cdRef.detectChanges();
          // this.categoryMasterService
          //   .getAllCategoryMaster()
          //   .subscribe(async data => {
          //     const selectedCategory: any = data.find((x: any) =>
          //       this.itemMasterForm.value.issueType.includes(x.id)
          //     );
          //     this.itemMasterForm.controls['issueType'].setValue(
          //       selectedCategory.categoryName
          //     );
          //     this.cdRef.markForCheck();
          //   });
          this.hasChange = false;
          this.validationService.showLoader = false;
        });
    } else {
      this.tempListData = [];
      this.selectedElements = [];
      this.selection.clear();
      this.action = 'create';
      if (this.data && this.data.isDisable) {
        this.isDisabled = this.data.isDisable;
        this.vehicleMasterService
          .getAllVehicleMaster()
          .subscribe(async data => {
            if (data) {
              const list = (await data) as any[];
              this.selectedVehicle = list.find(
                (x: any) => x.id === this.data.selectedVehicle
              );
              this.itemMasterForm.controls['selectedVehicle'].setValue(
                this.selectedVehicle.id
              );
              this.cdRef.markForCheck();
            }
          });
      }
    }
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    if (this.action !== 'view' && this.action !== 'edit') {
      // setTimeout(() => {
      //   this.firstInput.focus({ preventScroll: true });
      // }, 200);
    }
    this.itemMasterForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
    if (this.action === 'edit') {
      this.itemMasterForm.valueChanges.subscribe(value => {
        this.entryList = value.entryList;
      });
    }
    this.itemMasterForm.updateValueAndValidity();
  }
  displayEmployee = (id: string): string => {
    if (!id || !this.tempEmpList?.length) return '';
    const emp = this.tempEmpList.find((e: any) => e.id === id);
    return emp ? emp.name : '';
  };
  private removeDuplicateEmployees(list: any[]): any[] {
    const map = new Map<string, any>();

    list.forEach(emp => {
      const key = `${emp.name}_${emp.type}`;
      if (!map.has(key)) {
        map.set(key, emp);
      }
    });

    return Array.from(map.values());
  }

  getCategoryName(element: any) {
    if (this.categoryData) {
      const foundElement = this.categoryData.find((x: any) => {
        return x.id === element.issueType;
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
  private patchReportedBySafely(employeeId: string | null): void {
    if (!employeeId) return;

    const empExists = this.empList?.some(
      (emp: any) => emp.id === employeeId
    );

    this.itemMasterForm.patchValue({
      reportedBy: empExists ? employeeId : null,
    });

    this.cdRef.detectChanges();
  }
  getFaultName(element: any) {
    if (!element?.faultType) return '-';

    const foundElement = this.faultData?.find(
      (x: any) => x.id === element.faultType
    );
    return foundElement?.faultType ?? element.faultType;
  }
  isDropdownClosed = false;

  onDropdownClosed() {
    this.isDropdownClosed = true;
  }

  validateIssueType(control: { value: any }) {
    if (this.categoryData.includes(control.value)) {
      return null;
    }
    const matchingOption = this.categoryData.find(
      (option: any) => option['categoryName'] === control.value
    );
    return matchingOption ? null : { invalidIssueType: true };
  }

  validatePriorityIssue(control: { value: any }) {
    if (this.priorityList.includes(control.value)) {
      return null;
    }
    const matchingOption = this.priorityList.find(
      (option: any) => option === control.value
    );
    return matchingOption ? null : { invalidPriorityLevel: true };
  }

  // validateStatus(control: { value: any }) {
  //   if (this.statusList.includes(control.value)) {
  //     return null;
  //   }
  //   const matchingOption = this.statusList.find(
  //     (option: any) => option === control.value
  //   );
  //   return matchingOption ? null : { invalidStatus: true };
  // }

  selectVehicle(element: any) {
    this.selectedVehicle = element;
    this.itemMasterForm.patchValue({
      selectedVehicle: this.selectedVehicle.id,
    });
    this.tempVehicleList = [];
    if (this.filterValue1) {
      this.filterValue1.nativeElement.value = '';
    }
  }

  filterOptions(options: any[], value: string, control: string): any[] {
    if (!value) return options;
    const filterValue = value.toLowerCase();
    if (control === 'issueType') {
      return options.filter(option =>
        option?.categoryName?.toLowerCase()?.includes(filterValue)
      );
    }
    if (control === 'reportedBy') {
      return options.filter(option =>
        option?.name?.toLowerCase()?.includes(filterValue)
      );
    }
    if (control === 'priorityLevel') {
      return options.filter(option =>
        option?.toLowerCase()?.includes(filterValue)
      );
    }
    return [];
  }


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
    if (element!['dateReported']) {
      element!['dateReported'] = element!['dateReported'].toDate();
    }
    if (element!['refDate']) {
      element!['refDate'] = element!['refDate'].toDate();
    }
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns2,
      event.previousIndex,
      event.currentIndex
    );
  }

  addNewEntry() {
    this.openAddDialog('200ms', '100ms');
  }

  editEntry(data: any) {
    console.log("data edit", data);
    this.openEditDialog('200ms', '100ms', data);
  }


  openEditDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    data: any
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '40vw';
    dialogConfig.maxWidth = '50vw';
    dialogConfig.maxHeight = '80vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      title: 'entry',
      id: data?.id ? data?.id : null,
      data: data,
    };
    const dialogRef = this.dialog.open(AddEditEntryComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`AddEditEntryComponent Dialog result:`, result);
      if (!result) return;
      console.log('result', result);
      if (result?.afterFix || result?.beforeFix) {
        this.itemMasterForm.value.afterFix = result?.afterFix;
        this.itemMasterForm.value.beforeFix = result?.beforeFix;
      }
      // const entryList = this.itemMasterForm.get('entryList') as FormArray;
      // entryList.push(this.fb.group(result));
      // this.entryList = entryList.value;
      console.log("this.itemMasterForm", this.itemMasterForm.value);

      Object.keys(data).forEach(key => {
        if (result[key]) {
          data[key] = result[key];
        }
      });

      // this.itemMasterForm.patchValue({
      //   entryList: [...this.itemMasterForm.value.entryList, result],
      // });
      const entryList = this.itemMasterForm.value.entryList || [];
      const index = entryList.findIndex(
        (x: any) => x?.id === result?.id
      );
      if (index !== -1) {
        // this.itemMasterForm.value.entryList[index] = result;
        const updatedEntryList = entryList.map((val: any, i: any) => (i === index ? result : val));
        this.itemMasterForm.patchValue({
          entryList: updatedEntryList,
        });
        // this.itemMasterForm.patchValue({
        //   entryList: this.itemMasterForm.value.entryList.map(
        //     (val: any, i: any) => (i === index ? result : val)
        //   ),
        // }); previous commented code
      }
      console.log("this.itemMasterForm after", this.itemMasterForm.value);
      this.entryList = [...this.itemMasterForm.value.entryList];
      this.cdRef.detectChanges();
      console.log('this.itemMasterForm.value', this.itemMasterForm.value);
    });
  }

  openAddDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '60vw';
    dialogConfig.maxWidth = '50vw';
    dialogConfig.maxHeight = '80vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      title: 'entry',
    };
    const dialogRef = this.dialog.open(AddEditEntryComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`AddEditEntryComponent Dialog result:`, result);
      if (!result) return;
      if (result?.afterFix || result?.beforeFix) {
        this.itemMasterForm.value.afterFix = result?.afterFix;
        this.itemMasterForm.value.beforeFix = result?.beforeFix;
      }
      console.log('result', result);
      // const entryList = this.itemMasterForm.get('entryList') as FormArray;
      // entryList.push(this.fb.group(result));
      // this.entryList = entryList.value;
      result.selectedVehicle = this.itemMasterForm.value.selectedVehicle;
      const updatedList = [
        ...(this.itemMasterForm.value.entryList || []),
        result,
      ];

      this.itemMasterForm.patchValue({
        entryList: updatedList,
      });

      this.entryList = updatedList;   // 🔑 NEW reference
      this.cdRef.detectChanges();

      console.log('this.itemMasterForm.value', this.itemMasterForm.value);
    });
  }

  // onOptionSelected(
  //   event: MatAutocompleteSelectedEvent,
  //   controlName: string
  // ): void {
  //   const tempValue = event.option.value;
  //   if (controlName === 'issueType') {
  //     this.itemMasterForm.patchValue({ issueType: tempValue });
  //     // const obj: any = this.categoryData.find(
  //     //   (x: any) => tempValue.toLowerCase() === x.categoryName.toLowerCase()
  //     // );
  //     // this.itemMasterForm.patchValue({ state: obj.state });
  //     // } else if (controlName === 'status') {
  //     //   this.itemMasterForm.patchValue({ status: tempValue });
  //   } else if (controlName === 'priorityLevel') {
  //     this.itemMasterForm.patchValue({ priorityLevel: tempValue });
  //   } else {
  //     this.itemMasterForm.patchValue({ locationType: tempValue });
  //   }
  // }

  // onOptionSelectedpriority(event: any, controlName: string): void {
  //   const tempValue = event.target.value;
  //   console.log('tempvalue ', tempValue);

  //   if (controlName === 'priorityLevel') {
  //     this.itemMasterForm.patchValue({ priorityLevel: tempValue });
  //   }
  //   // else if (controlName === 'status') {
  //   //   this.itemMasterForm.patchValue({ status: tempValue });
  //   // }
  //   else {
  //     this.itemMasterForm.patchValue({ locationType: tempValue });
  //   }
  // }

  // async onInputFocus(flag: string) {
  async onInputFocus(flag: string) {
    if (flag === 'filterValue1') {
      this.tempVehicleList = this.vehicleList;
    }
  }

  onInputBlur(flag: string) {
    if (flag === 'filterValue1') {
      if (this.filterValue1) {
        this.filterValue1.nativeElement.value = '';
      }
    }
  }

  // applyFilter(event: Event, flag: string) {
  onFilterApplied(flag: string) {
    if (flag === 'filterValue1') {
      const filterText = (
        this.filterValue1.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();
      this.tempVehicleList = this.vehicleList.filter((x: any) =>
        (x?.yearOfManufacture?.toString()?.toLowerCase()?.includes(filterText)) ||
        (x?.make?.toLowerCase()?.includes(filterText)) ||
        (x?.model?.toLowerCase()?.includes(filterText)) ||
        (x?.numberPlate?.toLowerCase()?.includes(filterText)) ||
        (x?.vehicleTypeMaster?.toLowerCase()?.includes(filterText))
      );
    }
  }


  getBadgeColor(cellValue: string) {
    // Define different colors for each option
    if (cellValue === 'Open' || cellValue === 'High') {
      return 'text-soft-danger';
    } else if (cellValue === 'Medium' || cellValue === 'Inprogress') {
      return 'text-soft-warning';
    } else if (cellValue === 'Low' || cellValue === 'Resolved') {
      return 'text-soft-success';
    } else {
      return 'text-soft-dark';
    }
  }

  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
    else if (control === 'autoInput2') this.autoInput2.nativeElement.select();
    else if (control === 'autoInput3') this.autoInput3.nativeElement.select();
  }

  /** Whether the number of selected elements matches the total number of rows. */
  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.tempListData && this.tempListData.length;
    return numSelected === numRows;
  }

  changeDate(event: any) {
    this.dateReported.nativeElement.value = moment(event.value);
  }

  validateDate(inputValue: any): any {
    const DATE_FORMAT = 'DD/MM/YYYY';
    const isValid = moment(inputValue, DATE_FORMAT, true).isValid();
    console.log('isValid: ', isValid);
    return !isValid;
  }

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  deleteEntry(element: any, i: any) {
    //show confirmation dialog
    const enterAnimationDuration = '225ms';
    const exitAnimationDuration = '225ms';
    const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '350px',
      enterAnimationDuration,
      exitAnimationDuration,
      data: {
        title: 'Are you sure?',
        message: 'Do you want to delete the record?',
        confirmButtonText: 'Yes',
        cancelButtonText: 'No',
      },
    });
    consfirmDialogRef.afterClosed().subscribe(result => {
      if (result) {
        // this.entryList = this.entryList.filter((x: any) => x !== element);
        // this.itemMasterForm.patchValue({ entryList: this.entryList });
        console.log(
          ': this.entryList :',
          this.entryList,
          this.itemMasterForm.value
        );
        if (result) {
          if (element.id) {
            this.reportIssueEntryService
              .deleteReportIssueEntry(element.id, element.selectedVehicle)
              .then(success => {
                console.log('success', success);
                this.showLoader = false;
                if (success) {
                  this.dialogRef.close(success);
                }
              })
              .catch(() => {
                this.showLoader = false;
              });
          } else {
            this.entryList = this.entryList.filter((x: any) => x !== element);
            this.itemMasterForm.patchValue({ entryList: this.entryList });
            this.cdRef.detectChanges();
          }
        }
        // const index = this.itemMasterForm.value.entryList.findIndex(
        //   (x: any) => x.id === element.id
        // );
        // if (index !== -1) {
        //   this.itemMasterForm.patchValue({ isDelete: true });
        // }
        // // this.entryList = this.itemMasterForm.value.entryList;
        // this.cdRef.detectChanges();

        // this.vehicleServiceEntryService.deleteVehicleIssueEntry(
        //   id,
        //   selectedVehicle
        // );
        // this.entryList = this.entryList.splice(i, 1);
        // this.itemMasterForm.value.entryList = this.entryList;
        // this.itemMasterForm.updateValueAndValidity();
      }
    });
  }

  // In your component.ts
  truncateDescription(description?: string | null): string {
    if (!description) return '-';
    return description.length > 15
      ? description.substring(0, 15) + '...'
      : description;
  }


  deSelectVehicle(element: any) {
    this.selectedVehicle = undefined;
    this.itemMasterForm.patchValue({
      selectedVehicle: null,
    });
    this.tempVehicleList = this.vehicleList;
  }

  triggerFileUpload() {
    this.openUploadFileDialog('200ms', '100ms');
  }

  openUploadFileDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    console.log("this.itemMasterForm.value", this.itemMasterForm.value);
    console.log("this.itemMasterForm issueType", this.itemMasterForm.value.issueType);

    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '60dvw';
    dialogConfig.maxHeight = '90dvh';
    dialogConfig.minWidth = '60dvw';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      object: {
        beforeFix: this.itemMasterForm.value.beforeFix,
        afterFix: this.itemMasterForm.value.afterFix,
      },
      data: {
        module: 'maintenance',
        page: 'vehicleIssueEntry',
        documentId: this.data && this.data.id ? this.data.id : null,
        vehicleId: this.itemMasterForm.value.selectedVehicle,
        uploadedBy: this.loggedInUserId,
        action: this.action,
      },
      tags: [
        'Vehicle Issue Entry',

        this.selectedVehicle?.numberPlate ?? null,
        this.itemMasterForm.value.issueType ? this.itemMasterForm.value.issueType : null,
        new Date(),
      ],
      // defaultTag: [
      //   'Vehicle Issue Entry',
      //   this.selectedVehicle.numberPlate,
      //   this.itemMasterForm.value.issueType,
      //   new Date(),
      // ]
    };
    const dialogRef = this.dialog.open(NewFileManagerComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log("After closed FileManager", result);
      console.log("After closed itemMasterForm", this.itemMasterForm.value);

      this.itemMasterForm.patchValue({
        beforeFix: result.beforeFix ? result.beforeFix : [],
      });
      this.itemMasterForm.patchValue({
        afterFix: result.afterFix ? result.afterFix : [],
      });
      console.log("After closed patch itemMasterForm", this.itemMasterForm.value);
    });
  }

  openFileUploadBYEntryList(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    entryListData: any,
  ): void {
    console.log("entryListData", entryListData);
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '60dvw';
    dialogConfig.maxHeight = '90dvh';
    dialogConfig.minWidth = '60dvw';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      object: {
        beforeFix: entryListData?.beforeFix ?? [],
        afterFix: entryListData?.afterFix ?? [],
      },
      data: {
        module: 'maintenance',
        page: 'vehicleIssueEntry',
        documentId: entryListData && entryListData?.id ? entryListData.id : null,
        vehicleId: this.itemMasterForm.value.selectedVehicle,
        uploadedBy: this.loggedInUserId,
        action: this.data.action,
      },
      tags: [
        'Vehicle Issue Entry',
        this.selectedVehicle?.numberPlate ?? null,
        entryListData?.issueType ? entryListData?.issueType : null,
        new Date(),
      ],
      // defaultTag: [
      //   'Vehicle Issue Entry',
      //   this.selectedVehicle.numberPlate,
      //   this.itemMasterForm.value.issueType,
      //   new Date(),
      // ]
    };
    const dialogRef = this.dialog.open(NewFileManagerComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(async result => {
      console.log("After closed FileManager", result);
      if (result) {
        console.log("After closed itemMasterForm", this.itemMasterForm.value);

        let data: any = {}
        data.beforeFix = result?.beforeFix ?? [];
        data.afterFix = result?.afterFix ?? [];

        entryListData.beforeFix = result?.beforeFix ?? [];
        entryListData.afterFix = result?.afterFix ?? [];

        // this.itemMasterForm.patchValue({
        //   beforeFix: result.beforeFix ? result.beforeFix : [],
        // });
        // this.itemMasterForm.patchValue({
        //   afterFix: result.afterFix ? result.afterFix : [],
        // });
        console.log("After closed patch itemMasterForm", this.itemMasterForm.value);
      }
    });
  }

  checkForTagUpdate() {
    if (
      this.oldIssueType !== this.itemMasterForm.value.issueType ||
      this.oldVehicle !== this.itemMasterForm.value.selectedVehicle
    ) {
      const obj: any[] = [];
      let oldValue1, newValue1, oldValue2, newValue2;
      if (this.oldIssueType !== this.itemMasterForm.value.issueType) {
        newValue1 = this.categoryAllData.find(
          (x: any) => x.id === this.itemMasterForm.value.issueType
        );
        oldValue1 = this.categoryAllData.find(
          (x: any) => x.id === this.oldIssueType
        );
        obj.push({
          newValue: newValue1.categoryName,
          oldValue: oldValue1.categoryName,
        });
      }
      if (this.oldVehicle !== this.itemMasterForm.value.selectedVehicle) {
        newValue2 = this.vehicleList.find(
          (x: any) => x.id === this.itemMasterForm.value.selectedVehicle
        );
        oldValue2 = this.vehicleList.find((x: any) => x.id === this.oldVehicle);
        obj.push({
          oldValue: oldValue2.numberPlate,
          newValue: newValue2.numberPlate,
        });
      }
      const array = [
        ...this.itemMasterForm.value.beforeFix,
        ...this.itemMasterForm.value.afterFix,
      ];
      if (array && array.length) {
        this.reportIssueEntryService.updateTags(array, obj);
      }
    } else {
      console.log('no need to update');
    }
  }

  close(status?: string) {
    if (this.action != 'view' && this.hasChange === true) {
      // show confirmation dialog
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

  async submitForm() {
    let newactivityObjData = this.itemMasterForm.value
    if (
      this.itemMasterForm.value.dateReported &&
      !(this.itemMasterForm.value.dateReported instanceof Date)
    )
      this.itemMasterForm.value.dateReported = Timestamp.fromDate(
        this.itemMasterForm.value.dateReported.toDate()
      );
    if (
      this.itemMasterForm.value.refDate &&
      !(this.itemMasterForm.value.refDate instanceof Date)
    )
      this.itemMasterForm.value.refDate = Timestamp.fromDate(
        this.itemMasterForm.value.refDate.toDate()
      );

    // let employee = this.tempEmpList.find((item: any) => item.name == this.itemMasterForm.value?.reportedBy);
    // this.itemMasterForm.patchValue({ reportedBy: employee.id });
    // this.categoryMasterService.getAllCategoryMaster().subscribe(async data => {
    //   const selectedCategory: any = data.find((x: any) =>
    //     this.itemMasterForm.value.issueType.includes(x.categoryName)
    //   );
    //   this.itemMasterForm.value.issueType = await selectedCategory.id;
    console.log("this.itemMasterForm.value.entryList...", this.itemMasterForm.value.entryList);
    console.log("SUBMIT FORM RAW VALUE", this.itemMasterForm.value);
    console.log("ENTRY LIST COUNT", this.itemMasterForm.value.entryList?.length);
    console.log("ENTRY LIST CONTENT", this.itemMasterForm.value.entryList);
    if (!this.itemMasterForm.value.entryList?.length) {
      this.toasterService.error('Please add at least one fault entry');
      return;
    }
    console.log("SUBMIT FORM RAW VALUE", this.itemMasterForm.value);
    console.log("ENTRY LIST COUNT", this.itemMasterForm.value.entryList?.length);
    console.log("ENTRY LIST CONTENT", this.itemMasterForm.value.entryList);

    if (!this.itemMasterForm.value.entryList?.length) {
      this.toasterService.error('Please add at least one fault entry');
      return;
    }

    for (const element of this.itemMasterForm.value.entryList) {
      console.log("ITERATING ENTRY", element);

      element.refId = this.itemMasterForm.value.refId;
      console.log("ENTRY AFTER refId ASSIGN", element.refId);

      element.refDate = this.itemMasterForm.value.refDate;
       element.selectedVehicle = this.itemMasterForm.value.selectedVehicle;
      element.dateReported = this.itemMasterForm.value.dateReported;
      element.reportedBy = this.itemMasterForm.value.reportedBy;
      element.beforeFix = element.beforeFix ?? [];
      element.afterFix = element.afterFix ?? [];

      if (this.action === 'create') {
        console.log("CALLING CREATE WITH", element);
        await this.create(element);
      } else if (this.action === 'edit') {
        await this.update(element, newactivityObjData);
      }
    }
    console.log('reportedBy final value:', this.itemMasterForm.value.reportedBy);

    this.cdRef.detectChanges();
    this.dialogRef.close();
    this.resetForm();
  }

  create(data: any) {
    console.log("create", data);
    data['faultStatus'] = 'Open';
    console.log("CREATE PAYLOAD SENT TO SERVICE", data);
    this.reportIssueEntryService
      .createReportIssueEntry(<ReportIssueEntry>data)
      .then(async res => {
        console.log("SERVICE CREATE RESPONSE", res);
        console.log("TYPEOF RESPONSE", typeof res);

        if (res && typeof res === 'object' && 'success' in res && res.success) {
          console.log("CREATE SUCCESS ID", res.id);
          await this.createIssueProgressUpdate({
            id: res.id,
            ...data,
          });
        } else {
          console.error("CREATE FAILED OR INVALID RESPONSE", res);
        }


        this.showLoader = false;
      })

      .catch(() => {
        this.showLoader = false;
      });
  }

  update(data: any, newactivityObjData: any) {
    if (
      data.dateReported &&
      !(data.dateReported instanceof Date)
    )
      data.dateReported = Timestamp.fromDate(
        data.dateReported.toDate()
      );
    if (
      data.refDate &&
      !(data.refDate instanceof Date)
    )
      data.refDate = Timestamp.fromDate(
        data.refDate.toDate()
      );
    // this.checkForTagUpdate();
    this.reportIssueEntryService
      .updateReportIssueEntry(data, newactivityObjData, this.currentactivityObjData, data?.id)
      .then(success => {
        this.showLoader = false;
        if (success) {
          // this.resetForm();
          // this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  createIssueProgressUpdate(data: any) {
    const reportedDate =
      data.dateReported instanceof Timestamp
        ? data.dateReported.toDate()
        : data.dateReported;

    const steps = [
      {
        label: `Open - ${this.formatDate(reportedDate)}`,
        content: {
          dateReported: this.formatDate(reportedDate),
        },
      },
    ];

    this.issueTrackerService
      .createIssueProgessUpdates(<any>{
        issueId: data.id,
        progress: steps,
      })

      .then((success: any) => {
        if (success) {
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.dialogRef.close();
      });
  }

  // onOptionSelected(event: any, controlName: string): void {
  //   const tempValue = event.option.value;
  //   console.log("tempValue", tempValue);
  //   console.log("controlName", controlName);
  //   if (controlName == 'reportedBy') {
  //     // let employee = this.tempEmpList.find((item: any) => item.id == tempValue);

  //     // this.itemMasterForm.patchValue({
  //     //   reportedBy: employee ? employee.name : null
  //     // });

  //   }
  // }

  checkInvalidCategory(value: any, data: any) {
    // console.log("value",value);
    // console.log("data123",data);

    if (value && data) {
      const isInvalid = this.validationService.checkInvalidData(value, data);
      // console.log("isInvalid", isInvalid);

      if (isInvalid) {
        return true;
      } else {
        return false;
      }
    } else {
      return false;
    }
  }

  resetForm() {
    this.itemMasterForm.reset();
  }
}
