import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  Inject,
  ViewChild,
} from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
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
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { VendorMasterService } from '../../vendor-master/vendor-master.service';
import * as moment from 'moment';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { MatInput } from '@angular/material/input';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { EmployeeMasterService } from '../../employee-master/employee-master.service';
import { PetroCardService } from '../../petro-card/petro-card.service';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { NewFileManagerComponent } from 'src/app/shared/components/file-manager/file-manager.component';
import {
  InspectionItemEntry,
  InspectionsEntry,
} from 'src/app/shared/interfaces/inspections-entry';
import { InspectionsEntryService } from '../inspections-entry.service';
import { InspectionTemplateService } from '../../inspection-template/inspection-template.service';
import { ServiceCategoryMasterService } from '../../service-category-master/service-category-master.service';
import { InspectionItemMasterService } from '../../inspection-item-master/inspection-item-master.service';
import { InspectionScheduleService } from '../../inspection-schedule/inspection-schedule.service';
import { CommonModelComponent } from '../common-model/common-model.component';
import { ReportIssueEntryService } from '../../report-issue-entry/report-issue-entry.service';
import { IssueTrackerService } from '../../issue-tracker/issue-tracker.service';
import { forkJoin, firstValueFrom } from 'rxjs';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { UploadService } from 'src/app/shared/services/upload.service';
import { ReportService } from 'src/app/shared/services/report.service';
import { AuthService } from 'src/app/shared/services/auth.service';

@Component({
  selector: 'app-inspections-entry-form',
  templateUrl: './inspections-entry-form.component.html',
  styleUrls: ['./inspections-entry-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class InspectionsEntryFormComponent {
  @ViewChild('status') status2: any;
  @ViewChild('commnet') commnet: any;
  @ViewChild('file') file: any;
  @ViewChild(MatInput, { static: false }) firstInput: MatInput;
  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('autoInput2') autoInput2: ElementRef;
  action = 'create';
  showLoader = false;
  inspectionEntryForm: FormGroup;
  faultArray: any[] = [];
  categoryData: any[] = [];
  itemsData: any[] = [];
  fuelItemList: any[] = [];
  faultItemList: any[] = [];
  vehicleItemList: any[] = [];
  petroCards: any[] = [];
  driverList: any[] = [];
  copyDriverList: any[] = [];
  templatesList: any[] = [];
  copytemplatesList: any[] = [];
  totalTemplates: any[] = [];
  vendorData: any[] = [];
  vehicleList: any[] = [];
  vehicleTypeMasterData: any[] = [];
  tempVehicleList: any[] = [];
  fuelStationList: any[] = [];
  currentactivityObjData: any
  selectedVehicle: any;
  @ViewChild('filterValue1') filterValue1: any;
  columnConfigs: ColumnConfig[] = [];
  columnConfigs2: ColumnConfig[] = [];
  displayedColumns: string[] = [
    'category',
    'item',
    'status',
    'comment',
    'file',
    'actions',
  ];
  displayColumns: string[] = [
    'category',
    'faultItem',
    'description',
    'priorityLevel',
  ];
  statusList: any[] = [
    { key: 'Cash', value: 'cash' },
    { key: 'Card', value: 'card' },
    { key: 'Credit', value: 'credit' },
    { key: 'UPI', value: 'upi' },
    { key: 'Net Banking', value: 'netBanking' },
  ];
  paymentModeList: any[];
  vehicleData: any[]
  hasChange: boolean;
  odometerReadingControl: FormControl<any>;
  overview: any;
  checklist: any;
  photos: any;
  faultData: any;
  inspectionItemsList: any;
  vehicleModel: any[] = [];
  vehicleMake: any[] = [];
  faultItems: any[] = [];
  allFaultItems: any[] = [];
  faultItemLists: any;
  loggedInUserId: string | undefined = '';
  faultTypeControl: FormControl;
  onInspectorInput: any;
  constructor(
    public inspectionsEntryService: InspectionsEntryService,
    public toasterService: ToasterService,
    public petroCardService: PetroCardService,
    public dialogRef: MatDialogRef<InspectionsEntryFormComponent>,
    public vendorMasterService: VendorMasterService,
    public vtmService: VehicleTypeMasterService,
    public vehicleRegisterService: VehicleRegisterService,
    public employeeMasterService: EmployeeMasterService,
    public inspectionTemplateService: InspectionTemplateService,
    public categoryMasterService: ServiceCategoryMasterService,
    public inspectionItemMasterService: InspectionItemMasterService,
    public inspectionScheduleService: InspectionScheduleService,
    public reportIssueEntryService: ReportIssueEntryService,
    public issueTrackerService: IssueTrackerService,
    public validationService: ValidationService,
    public uploadService: UploadService,
    public reportService: ReportService,
    public authService: AuthService,
    // public vehicleMasterService: VehicleRegisterService,
    public dialog: MatDialog,
    public cdRef: ChangeDetectorRef,
    private fb: FormBuilder,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    console.log("this.data", data)

    // this.categoryMasterService.getAllCategoryMaster().subscribe(data => {
    //   this.categoryData = data;
    // });
    // this.inspectionItemMasterService.getAllItemMaster().subscribe(data => {
    //   this.itemsData = data;
    // });
    // this.getTemplateList();
    // this.getDriverList();
    // this.getPetroCards();
    // this.getVehicles();

    this.inspectionEntryForm = this.fb.group({
      formType: ['schedule', Validators.compose([Validators.required])],
      inspectionDate: [new Date(), Validators.compose([Validators.required])],
      vehicle: [null, Validators.compose([])],
      inspector: [null, Validators.compose([Validators.required])],
      odometerReading: [null, Validators.compose([])],
      template: [null, Validators.compose([])],
      totalFault: [null, Validators.compose([])],
      result: [null, Validators.compose([])],
      itemList: [[], Validators.compose([])],
      comment: [null, Validators.compose([])],
      // faultList: [[], Validators.compose([])],
      referenceNumber: [null, Validators.compose([])],
      files: [[], Validators.compose([])],
      status: ["Active", Validators.compose([])],
    });


    this.odometerReadingControl = this.inspectionEntryForm.controls['odometerReading'] as FormControl;
    this.loggedInUserId = this.authService.userSubject.getValue()?.uid;
  }



  ngOnInit() {
  //   if (this.data?.action === 'edit' || this.data?.action === 'view') {
  //   this.validationService.showLoader = true;
  // }
    this.initializeData()
    this.columnConfigs2 = [
      {
        columnDef: 'category',
        header: 'Category',
        cell: (element: any) => `${element?.category}`,
        sortable: true,
        filterable: true,
        width: '150px',
      },
      {
        columnDef: 'faultItem',
        header: 'Fault Item',
        cell: (element: any) => `${element?.faultItem}`,
        sortable: true,
        filterable: true,
        width: '150px',
      },
      {
        columnDef: 'description',
        header: 'Description',
        cell: (element: any) => `${element?.description}`,
        sortable: true,
        filterable: true,
        width: '700px',
      },
      {
        columnDef: 'priorityLevel',
        header: 'Priority Level',
        cell: (element: any) => `${element?.priorityLevel}`,
        sortable: true,
        filterable: true,
        width: '150px',
      },
    ];
    this.columnConfigs = [
      {
        columnDef: 'category',
        header: 'Category',
        cell: (element: InspectionItemEntry) => `${element?.category}`,
        sortable: true,
        filterable: true,
        width: '250px',
      },
      {
        columnDef: 'item',
        header: 'Item',
        cell: (element: InspectionItemEntry) => `${element?.item}`,
        sortable: true,
        filterable: true,
        width: '250px',
      },
      {
        columnDef: 'status',
        header: 'Status',
        cell: (element: InspectionItemEntry) => `${element?.status}`,
        sortable: true,
        filterable: true,
        width: '150px',
      },
      {
        columnDef: 'comment',
        header: 'Comment',
        cell: (element: InspectionItemEntry) => `${element?.comment}`,
        sortable: true,
        filterable: true,
        width: '700px',
      },
      {
        columnDef: 'file',
        header: 'File',
        cell: (element: InspectionItemEntry) => `${element?.file}`,
        sortable: true,
        filterable: true,
        width: '250px',
      },
    ];
    // this.vehicleRegisterService.getAllVehicleMaster().subscribe(data => {
    //   this.vehicleData = data;
    //   console.log("this.vehicleData", data);

    // });
    // this.getVehicles();
    if (this.inspectionEntryForm) {
      const inspectorControl = this.inspectionEntryForm.get('inspector');
      const templateControl = this.inspectionEntryForm.get('template');

      if (inspectorControl) {
        inspectorControl.valueChanges.subscribe(value => {
          // this.employeeMasterService.employeeMaster$.subscribe(data => {
          this.driverList = this.filterOptions(this.copyDriverList, value, 'inspector');
          console.log("this.driverList", this.driverList);
          // });
        });
      }

      if (templateControl) {
        templateControl.valueChanges.subscribe(value => {
          this.templatesList = this.filterOptions(this.copytemplatesList, value, 'template');
        });
      }

    }
  }

  filterOptions(options: any[], value: string, control: string): any[] {
    // if (value === null || value === undefined || value === '' && control === 'template') { return this.templatesList };
    if ((value === null || value === undefined || value === '') && control === 'template') {
      return this.copytemplatesList;
    }

    if (value === null || value === undefined || value === '') {
      console.log("return option inpector", options);
      return options
    };
    // if (value === null && control === 'model') { return this.copyTyreModals };

    const filterValue = value?.toLowerCase();
    if (control === 'inspector') {
      console.log("filterValue inspector", filterValue);
      return options?.filter(option =>
        option['name']?.toLowerCase()?.includes(filterValue)
      );
    }
    else if (control === 'template')
      return options?.filter(option =>
        option['templateName']?.toLowerCase()?.includes(filterValue)
      );
    else return [];
  }

  async initializeData() {
    forkJoin({
      categoryData: firstValueFrom(this.categoryMasterService.getAllCategoryMaster()),
      itemListData: firstValueFrom(this.inspectionItemMasterService.getAllItemMaster()),
      driverList: firstValueFrom(this.employeeMasterService.getAllEmployeeMaster('Active', 'employee')),
      petroCards: firstValueFrom(this.petroCardService.getAllPetroCard()),
      vehicleData: firstValueFrom(this.vehicleRegisterService.getAllVehicleMaster()),
      vehicleMake: firstValueFrom(this.vehicleRegisterService.vehicleMakes()),
      vehicleModel: firstValueFrom(this.vehicleRegisterService.vehicleModels()),
      faultItems: firstValueFrom(this.inspectionsEntryService.getFaultAllFaults()),
      vtm: firstValueFrom(this.vtmService.getAllVehicleTypeMaster()),
      inspectionItemsList: firstValueFrom(this.inspectionItemMasterService.getAllItemMaster()),
      totalTemplates: firstValueFrom(this.inspectionTemplateService
        .getAllInspectionTemplate())
    }).subscribe(
      (res) => {
        console.log("res123", res);

        this.categoryData = res.categoryData;
        this.itemsData = res.itemListData;
        this.driverList = res.driverList
        this.petroCards = res.petroCards
        this.vehicleData = res.vehicleData;
        this.totalTemplates = res.totalTemplates
        this.faultItems = res.faultItems
        this.allFaultItems = [...res.faultItems]
        this.inspectionItemsList = res.inspectionItemsList
        this.vehicleMake = res.vehicleMake
        this.vehicleModel = res.vehicleModel
        this.copyDriverList = [...this.driverList];


        if (!res.vehicleData) {
          this.vehicleList = [];
          this.tempVehicleList = [];
          return;
        }
        this.vehicleList = res.vehicleData.filter((vehicle: any) => {
          return res.vtm.some((vtm: any) => {
            return (
              vtm.id === vehicle.vehicleTypeMaster &&
              vtm.fuelType !== 'Electric'
            );
          });
        });

        if (this.data.action === 'edit') {
          setTimeout(() => {
            this.currentactivityObjData = this.inspectionEntryForm.value
          }, 500);
          this.action = 'edit';
          console.log('vehicleList', this.vehicleList);
          setTimeout(async () => {
            this.inspectionsEntryService
              .getInspectionsEntry(this.data.id)
              .then(async (scm: DocumentData | null) => {
                await this.handleFuelEntry(scm);
              });
          }, 500);
        } else if (this.data.action === 'view') {
          this.action = 'view';
          setTimeout(() => {
            this.inspectionsEntryService
              .getInspectionsEntry(this.data.id)
              .then(async (scm: DocumentData | null) => {
                await this.handleFuelEntry(scm);
                this.inspectionEntryForm.disable();
              });
          }, 500);
        } else {
          this.action = 'create';
          this.hasChange = false;
        }
      })
  }
  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    // if (this.firstInput) {
    //   setTimeout(() => {
    //     this.firstInput.focus({ preventScroll: true });
    //   }, 200);
    // }
    this.inspectionEntryForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
  }

  async onTemplateChange(event: any) {
    this.fuelItemList = [];
    console.log('event', event);
    if (event && event.value) {
      console.log("this.templatesList", this.templatesList)
      console.log("this.fuelItemList", this.fuelItemList)
      let data = this.templatesList.find(x => x.id == event.value);
      console.log("filter onTemplate Change", data)

      const existingItems = new Set(
        this.fuelItemList.map((element: any) => element.item)
      );
      console.log("existingItems", existingItems)
      const uniqueNewElements = data.templateItemList?.filter(
        (element: any) => !existingItems.has(element.item)
      );
      console.log("uniqueNewElements", uniqueNewElements)
      this.fuelItemList = [...this.fuelItemList, ...uniqueNewElements];
      console.log('this.fuelItemList', this.fuelItemList);
      this.cdRef.detectChanges();
    }



    // if (event && event.value) {
    //   try {
    //     const data: any =
    //       await this.inspectionTemplateService.getInspectionTemplate(
    //         event.value
    //       );
    //     console.log('data', data);
    //     // this.inspectionEntryForm.patchValue({
    //     //   template: null,
    //     // });
    //     if (data && data.templateItemList) {
    //       const existingItems = new Set(
    //         this.fuelItemList.map((element: any) => element.item)
    //       );
    //       const uniqueNewElements = data.templateItemList.filter(
    //         (element: any) => !existingItems.has(element.item)
    //       );
    //       this.fuelItemList = [...this.fuelItemList, ...uniqueNewElements];
    //       console.log('this.fuelItemList', this.fuelItemList);
    //       this.cdRef.detectChanges();
    //     }
    //   } catch (error) {
    //     console.error(error);
    //   }
    // }
  }

  handleFuelEntry = async (scm: DocumentData | null) => {
    if (!scm) {
      this.toasterService.error('Inspection entry not found');
      return;
    }
    console.log("handleFuelEntry", scm);
    this.formatDates(scm);
    // const vehicle = await this.vehicleRegisterService.getVehicleMaster(scm['vehicle'])
    const vehicle = this.vehicleData.find(x => x.id == scm['vehicle']);
    console.log("vehicle", vehicle);
    this.selectedVehicle = vehicle
    this.inspectionEntryForm.patchValue(scm as any);
    console.log("this.copyDriverList", this.copyDriverList)
    const inspector = this.copyDriverList.find(x => x.id == scm?.['inspector'])?.name
    console.log("inspectorName", inspector)

    const tempOne = this.totalTemplates.find(x => x.id == scm?.['template'])?.templateName
    console.log("templateName", tempOne)
    this.inspectionEntryForm.patchValue({ template: tempOne })

    this.inspectionEntryForm.patchValue({ inspector: inspector })

    // this.inspectionEntryForm.patchValue({ vehicle: this.selectedVehicle?.['id'] });

    this.fuelItemList = this.inspectionEntryForm.value.itemList;
    // let faultList: any[] = [];
    // if (
    //   this.inspectionEntryForm.value.faultList &&
    //   this.inspectionEntryForm.value.faultList.length
    // ) {
    //   faultList = await Promise.all(
    //     this.inspectionEntryForm.value.faultList.map(async (faultRecord: any) => {
    //       const data = await this.reportIssueEntryService.getReportIssueEntry(
    //         faultRecord
    //       );
    //       return { ...data, id: faultRecord };
    //     })
    //   );
    //   await new Promise(resolve => setTimeout(resolve, 500));
    // }
    // this.faultItemList = faultList;
    // this.inspectionEntryForm.value.faultItemList = faultList;
    let faultItemListData = this.fuelItemList.filter(
      (item: any) => item.status === 'fail'
    );

    this.faultItemList = faultItemListData?.map((el: any) => {

      // Create form control first
      const faultTypeControl = new FormControl('');

      // Assign default value if faultItemId exists
      if (el.faultType) {
        const faultData = this.faultItems.find((x: any) => x.id === el.faultType);
        console.log("faultData", faultData);

        faultTypeControl.setValue(faultData?.faultType ?? '');
      }

      // Return the new object
      return {
        ...el,
        faultTypeControl,
        faultOptions: this.getFaultData(el.category),
        filteredFaultOptions: this.getFaultData(el.category)
      };
    });

    console.log("this.faultItemList 539", this.faultItemList)


    this.checkForFaultEntry();

    // this.selectedVehicle =
    //   this.vehicleList.find(
    //     (x: any) => x.id === scm?.['vehicle']
    //   ) || undefined;
    console.log(
      'scm',
      this.inspectionEntryForm.value,
      this.vehicleList,
      this.selectedVehicle
    );
    const flag = this.inspectionEntryForm.value.formType;
    if (flag === 'schedule') {
      this.inspectionScheduleService
        .getInspectionScheduleByVehicle(scm['vehicle'])
        .then((data: any) => {
          console.log("getInspectionScheduleByVehicle", data);
          const templateList = data[0]?.templateList.map((x: any) => {
            const template = this.totalTemplates.find(
              (y: any) => y.id === x?.template
            );
            return template;
          });
          console.log("templateList", templateList);
          // this.templatesList = templateList.filter(x);
          this.templatesList = templateList;
          this.copytemplatesList = [...templateList]
        })
        .catch((err: any) => {
          console.log('err', err);
        });
    } else {
      this.templatesList = this.totalTemplates;
      this.copytemplatesList = [...this.totalTemplates]

    }

    this.cdRef.detectChanges();
    this.hasChange = false;
    this.validationService.showLoader =  false
  };

  formatDates(element: any) {
    console.log('element date hello', element);
    if (element?.['inspectionDate']) {
      element['inspectionDate'] = element?.['inspectionDate'].toDate();
    }
  }

  // getPetroCards() {
  //   this.paymentModeList = this.statusList;
  //   this.petroCardService.getAllPetroCard().subscribe((data: any) => {
  //     this.petroCards = data;
  //   });
  // }

  getCategory(element: any) {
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

  onStatusChange(event: any, element: any) {
    console.log('event', event, element);
    element.status = event.value;
    if (element) {
      this.inspectionItemMasterService
        .getItemMaster(element.item)
        .then((data: any) => {
          console.log('data of single item', data);
          if (event.value === 'pass') {
            element.isComment = data.onPassComment === true;
            element.isFile = data.onPassPhoto === true;
          } else if (event.value === 'fail') {
            element.isComment = data.onFailComment === true;
            element.isFile = data.onFailPhoto === true;
          } else {
            element.isComment = false;
            element.isFile = false;
          }
          // element?.faultItem?['item'] = 'fault1';
          // element?.faultItem?['priorityLevel'] = 'Low';
          this.faultItemList = this.fuelItemList.filter(
            item => item.status === 'fail'
          );
          console.log("fuelItemList", this.fuelItemList)
          console.log("faultItemList", this.faultItemList)
          console.log("this.inspectionEntryForm.value.totalFault", this.inspectionEntryForm.value.totalFault)
          this.checkForFaultEntry();
        });
    }
  }

  getTotalNoOfFaults() {
    const totalFault = this.fuelItemList.filter(
      x => x?.status === 'fail'
    ).length;
    this.inspectionEntryForm.patchValue({
      totalFault: totalFault,
    });
    return totalFault;
  }

  getItems(element: any) {
    // console.log("this.itemsData", this.itemsData);

    if (this.itemsData) {
      const foundElement = this.itemsData.find((x: any) => {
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

  // getDriverList() {
  //   this.employeeMasterService.getAllEmployeeMaster().subscribe(data => {
  //     this.driverList = data.filter(
  //       (element: any) =>
  //         element.status === 'Active' && element.type === 'employee'
  //     );
  //     console.log('emp master active driver data', this.driverList);
  //   });
  // }



  getFuelStation() {
    this.vendorMasterService
      .getServiceCenterVendorMaster('fuel')
      .then((data: any) => {
        this.fuelStationList = data;
        this.vendorData = data;
      })
      .catch((error: any) => {
        console.log('error', error);
      });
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

  getVehicles() {
    this.vtmService.getAllVehicleTypeMaster().subscribe((data1: any) => {
      this.vehicleRegisterService
        .getAllVehicleMaster()
        .subscribe((data2: any) => {
          this.vehicleTypeMasterData = data1;
          if (!data2) {
            this.vehicleList = [];
            this.tempVehicleList = [];
            return;
          }
          this.vehicleList = data2.filter((vehicle: any) => {
            return data1.some((vtm: any) => {
              return (
                vtm.id === vehicle.vehicleTypeMaster &&
                vtm.fuelType !== 'Electric'
              );
            });
          });
          this.inspectionTemplateService
            .getAllInspectionTemplate()
            .subscribe((data: any) => {
              console.log('template data', data);
              this.totalTemplates = data;
              if (this.data.action === 'edit') {
                setTimeout(() => {
                  this.currentactivityObjData = this.inspectionEntryForm.value
                }, 500);
                this.action = 'edit';
                console.log("edit", this.data.action)
                console.log('vehicleList', this.vehicleList);
                setTimeout(async () => {
                  this.inspectionsEntryService
                    .getInspectionsEntry(this.data.id)
                    .then(async (scm: DocumentData | null) => {
                      await this.handleFuelEntry(scm);
                    });
                }, 500);
              } else if (this.data.action === 'view') {
                this.action = 'view';
                setTimeout(() => {
                  this.inspectionsEntryService
                    .getInspectionsEntry(this.data.id)
                    .then(async (scm: DocumentData | null) => {
                      await this.handleFuelEntry(scm);
                      this.inspectionEntryForm.disable();
                    });
                }, 500);
              } else {
                this.action = 'create';
                this.hasChange = false;
              }
            });

        });
    });
  }

  addNewEntry() {
    this.openAddEditDialog('200ms', '100ms');
  }

  openAddEditDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '40vw';
    dialogConfig.maxWidth = '50vw';
    dialogConfig.maxHeight = '80vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      items: this.fuelItemList,
    };
    const dialogRef = this.dialog.open(CommonModelComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`AddEditEntryComponent Dialog result:`, result);
      if (result && result.length) {
        const data = result.map((item: any) => ({
          item: item.id,
          category: item.category,
          description: item.description,
          isComment: false,
          isFile: false,
          priorityLevel: 'Low',
          faultItem: 'fault1',
        }));
        this.fuelItemList = [...this.fuelItemList, ...data];
        this.cdRef.detectChanges();
      }
    });
  }

  editItem(item: any, i: any) {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '40vw';
    dialogConfig.maxWidth = '50vw';
    dialogConfig.maxHeight = '80vh';
    dialogConfig.enterAnimationDuration = '200ms';
    dialogConfig.exitAnimationDuration = '100ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      title: 'entry',
      value: this.inspectionEntryForm.value.formType,
      data: item,
    };
    // const dialogRef = this.dialog.open(AddEditEntryComponent, dialogConfig);
    // dialogRef.afterClosed().subscribe(result => {
    //   console.log('result', result);
    // });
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

  formatDateString(date: Date) {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();
    const time = d.toLocaleTimeString();

    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;

    return [day, month, year].join('/') + ' ' + time;
  }



  deleteItem(item: any, i: any) {
    item.isEdited = false;
    this.fuelItemList = [
      ...this.fuelItemList.slice(0, i),
      ...this.fuelItemList.slice(i + 1),
    ];
    this.faultItemList = this.fuelItemList.filter(
      (item: any) => item.status === 'fail'
    );
    this.checkForFaultEntry();
  }

  applyFilter(event: Event, flag: string) {
    if (flag === 'filterValue1') {
      const filterText = (
        this.filterValue1.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();
      this.tempVehicleList = this.vehicleList.filter((x: any) => {
        return (
          x?.numberPlate?.trim().toLowerCase().includes(filterText) ||
          x?.make?.trim().toLowerCase().includes(filterText) ||
          x?.model?.trim().toLowerCase().includes(filterText) ||
          x?.yearOfManufacture?.toString().toLowerCase().includes(filterText)
        );
      });
    }
  }

  async onInputFocus(flag: string) {
    if (flag === 'filterValue1') {
      this.tempVehicleList = this.vehicleList;
    }
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  onInputBlur(flag: string) {
    if (this.filterValue1 && flag === 'filterValue1') {
      this.filterValue1.nativeElement.value = '';
    }
  }

  deSelectVehicle(element: any) {
    this.selectedVehicle = undefined;
    this.tempVehicleList = this.vehicleList;
    this.templatesList = [];
    this.fuelItemList = [];
    this.inspectionEntryForm.controls['template']?.setValue(null);
  }

  // selectVehicle(vehicle: any) {
  //   // this.getTemplateList()
  //   this.selectedVehicle = vehicle;
  //   this.inspectionEntryForm.patchValue({ vehicle: this.selectedVehicle.id });
  //   const flag = this.inspectionEntryForm.value.formType;
  //   if (flag === 'schedule') {
  //     // this.inspectionScheduleService
  //     //   .getInspectionScheduleByVehicle(this.selectedVehicle.id)
  //     //   .then((data: any) => {
  //     //     const templateList = data[0].templateList.map((x: any) => {
  //     //       console.log("totalTemplates123", this.totalTemplates)
  //     //       console.log("schedules", data)
  //     //       const template = this.totalTemplates.find(
  //     //         (y: any) => y.id === x.template
  //     //       );
  //     //       return template;
  //     //     });
  //     this.inspectionScheduleService
  //       .getInspectionScheduleByVehicle(this.selectedVehicle.id)
  //       .then((data: any) => {
  //         const currentDate = new Date();
  //         const currentMonth = currentDate.getMonth();
  //         const currentYear = currentDate.getFullYear();

  //         const templateList = data[0].templateList
  //           .filter((x: any) => {
  //             if (!x.lastPerformedDate) return false; // Skip if lastPerformedDate is missing

  //             const lastPerformedDate = new Date(
  //               x.lastPerformedDate.seconds * 1000
  //             );

  //             return (
  //               lastPerformedDate.getMonth() === currentMonth &&
  //               lastPerformedDate.getFullYear() === currentYear
  //             );
  //           })
  //           .map((x: any) => {
  //             console.log("totalTemplates123", this.totalTemplates);
  //             console.log("schedules", data);
  //             return this.totalTemplates.find((y: any) => y.id === x.template);
  //           });

  //         // this.templatesList = templateList;
  //         // });

  //         this.templatesList = templateList;
  //       })
  //       .catch((err: any) => {
  //         console.log('err', err);
  //       });
  //   } else {
  //     // this.templatesList = this.totalTemplates;
  //     this.inspectionScheduleService
  //       .getInspectionScheduleByVehicle(this.selectedVehicle.id)
  //       .then((data: any) => {
  //         const currentDate = new Date();
  //         const currentMonth = currentDate.getMonth();
  //         const currentYear = currentDate.getFullYear();

  //         const templateList = data[0].templateList
  //           // .filter((x: any) => {
  //           //   if (!x.lastPerformedDate) return false; // Skip if lastPerformedDate is missing

  //           //   const lastPerformedDate = new Date(
  //           //     x.lastPerformedDate.seconds * 1000
  //           //   );

  //           //   return (
  //           //     lastPerformedDate.getMonth() === currentMonth &&
  //           //     lastPerformedDate.getFullYear() === currentYear
  //           //   );
  //           // })
  //           .map((x: any) => {
  //             console.log("totalTemplates123", this.totalTemplates);
  //             console.log("schedules", data);
  //             return this.totalTemplates.find((y: any) => y.id === x.template);
  //           });

  //         // this.templatesList = templateList;
  //         // });

  //         this.templatesList = templateList;
  //       })
  //       .catch((err: any) => {
  //         console.log('err', err);
  //       });
  //   }
  // }

  selectVehicle(vehicle: any): void {
    console.log("selectVehicle", vehicle);
    this.selectedVehicle = vehicle;
    this.inspectionEntryForm.patchValue({ vehicle: vehicle.id });

    const formType = this.inspectionEntryForm.value.formType;
    this.fetchTemplates(formType);
  }


  // private fetchTemplates(formType: string): void {
  //   if (!this.selectedVehicle) return;

  //   this.inspectionScheduleService
  //     .getInspectionScheduleByVehicle(this.selectedVehicle.id)
  //     .then((data: any) => {
  //       if (!data || !data[0]?.templateList) {
  //         console.warn("No templates found for the selected vehicle.");
  //         this.templatesList = [];
  //         return;
  //       }

  //       const currentDate = new Date();
  //       const currentMonth = currentDate.getMonth();
  //       const currentYear = currentDate.getFullYear();

  //       const filteredTemplates = data[0].templateList
  //         .filter((x: any) => {
  //           if (formType === "schedule" && x.lastPerformedDate) {
  //             const lastPerformedDate = new Date(x.lastPerformedDate.seconds * 1000);
  //             return (
  //               lastPerformedDate.getMonth() === currentMonth &&
  //               lastPerformedDate.getFullYear() === currentYear
  //             );
  //           }
  //           return true; // If not "schedule", return all templates
  //         })
  //         .map((x: any) => {
  //           return this.totalTemplates.find((y: any) => y.id === x.template);
  //         })
  //         .filter(Boolean); // Removes undefined values if no match is found

  //       this.templatesList = filteredTemplates;
  //     })
  //     .catch((err: any) => {
  //       console.error("Error fetching templates:", err);
  //     });
  // }

  private fetchTemplates(formType: string): void {
    console.log("formType", formType);

    if (!this.selectedVehicle) return;

    this.inspectionScheduleService
      .getInspectionScheduleByVehicle(this.selectedVehicle.id)
      .then((data: any) => {
        if (!data || !data[0]?.templateList) {
          console.warn("No templates found for the selected vehicle.");
          this.templatesList = [];
          return;
        }

        const currentDate = new Date();
        const oneMonthLater = new Date();
        oneMonthLater.setMonth(oneMonthLater.getMonth() + 1);

        console.log("getInspectionScheduleByVehicle", data[0]?.templateList);
        console.log("oneMonthLater", oneMonthLater);
        // console.log("this.totalTemplates", this.totalTemplates);

        // const filteredTemplates = data?.[0]?.templateList
        //   .find((x: any) => {
        //     if (formType === "schedule" && x.nextDueDate) {
        //       const nextDueDate = new Date(x.nextDueDate.seconds * 1000);

        //       return nextDueDate >= currentDate && nextDueDate <= oneMonthLater;
        //     }
        //     return true;
        //   })
        //   .map((x: any) => {
        //     console.log("x------------>>>>>>",x)
        //     return this.totalTemplates.find((y: any) => y.id === x.template);
        //   })
        //   .filter(Boolean);

        // console.log("filteredTemplates", filteredTemplates);

        const filteredTemplates = data?.[0]?.templateList
          .filter((x: any) => {
            if (formType === "schedule" && x.nextDueDate) {
              const nextDueDate = new Date(x.nextDueDate.seconds * 1000);
              return ((nextDueDate >= currentDate && nextDueDate <= oneMonthLater) || (nextDueDate <= currentDate));
            }
            return true;
          })
          .map((x: any) => {
            const foundTemplate = this.totalTemplates.find((y: any) => y.id === x.template);
            return foundTemplate
              ? { ...x, id: foundTemplate.id, templateName: foundTemplate.templateName }  // ✅ Merge existing x properties with id & templateName
              : null;
          })
          .filter(Boolean); 

        console.log("filteredTemplates", filteredTemplates);
        this.templatesList = filteredTemplates;
        this.copytemplatesList = [...filteredTemplates];
        console.log("driverList", this.driverList);

        // working on if not schedule then 


      })
      .catch((err: any) => {
        console.error("Error fetching templates:", err);
      });
  }


  getVehicleName(value: any) {
    const matchingVehicle = this.vehicleList.find((x: any) => x.id === value);
    return matchingVehicle ? matchingVehicle.numberPlate : '-';
  }

  getDriverName(value: any) {
    const matchingVehicle = this.driverList.find((x: any) => x.id == value);
    return matchingVehicle ? matchingVehicle.name : '-';
  }

  getTotalValue(column: string): any {
    if (column === 'fuelQty') {
      if (this.inspectionEntryForm.value.formType === 'vehicle') {
        return this.vehicleItemList.reduce(
          (acc: any, curr: any) => acc + Number(curr[column] ?? 0),
          0
        );
      } else {
        return this.fuelItemList.reduce(
          (acc: any, curr: any) => acc + Number(curr[column] ?? 0),
          0
        );
      }
    } else {
      let totalValue = 0;
      if (this.inspectionEntryForm.value.formType === 'vehicle') {
        totalValue = this.vehicleItemList.reduce(
          (acc: any, curr: any) => acc + Number(curr[column] ?? 0),
          0
        );
      } else {
        totalValue = this.fuelItemList.reduce(
          (acc: any, curr: any) => acc + Number(curr[column] ?? 0),
          0
        );
      }
      const indianCurrencyFormatter = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      const formattedValue = indianCurrencyFormatter.format(totalValue);
      return formattedValue.replace('.00', '');
    }
  }

  // filterOptions(options: any[], value: string): any[] {
  //   if (value === null) return options;
  //   const filterValue = value.toLowerCase();
  //   return options.filter(option =>
  //     option['vendorName'].toLowerCase().includes(filterValue)
  //   );
  // }

  validateDate(inputValue: any): any {
    const DATE_FORMAT = 'DD/MM/YYYY';
    const isValid = moment(inputValue, DATE_FORMAT, true).isValid();
    return !isValid;
  }

  // changeFormType(event: any) {
  //   console.log('event', event.value);
  //   const flag = event.value;
  //   this.inspectionEntryForm.reset();
  //   this.fuelItemList = [];
  //   this.inspectionEntryForm.patchValue({ formType: flag });
  //   this.inspectionEntryForm.patchValue({ inspectionDate: new Date() });
  //   console.log('formData', this.inspectionEntryForm);
  //   if (flag === 'schedule') {
  //     // this.inspectionScheduleService
  //     //   .getInspectionScheduleByVehicle(this.selectedVehicle.id)
  //     //   .then((data: any) => {
  //     //     const templateList = data[0].templateList.map((x: any) => {
  //     //       console.log("totalTemplates123", this.totalTemplates)
  //     //       console.log("schedules", data)
  //     //       const template = this.totalTemplates.find(
  //     //         (y: any) => y.id === x.template
  //     //       );
  //     //       return template;
  //     //     });
  //     this.inspectionScheduleService
  //       .getInspectionScheduleByVehicle(this.selectedVehicle.id)
  //       .then((data: any) => {
  //         const currentDate = new Date();
  //         const currentMonth = currentDate.getMonth();
  //         const currentYear = currentDate.getFullYear();

  //         const templateList = data[0].templateList
  //           .filter((x: any) => {
  //             if (!x.lastPerformedDate) return false; // Skip if lastPerformedDate is missing

  //             const lastPerformedDate = new Date(
  //               x.lastPerformedDate.seconds * 1000
  //             );

  //             return (
  //               lastPerformedDate.getMonth() === currentMonth &&
  //               lastPerformedDate.getFullYear() === currentYear
  //             );
  //           })
  //           .map((x: any) => {
  //             console.log("totalTemplates123", this.totalTemplates);
  //             console.log("schedules", data);
  //             return this.totalTemplates.find((y: any) => y.id === x.template);
  //           });

  //         // this.templatesList = templateList;
  //         // });

  //         this.templatesList = templateList;
  //       })
  //       .catch((err: any) => {
  //         console.log('err', err);
  //       });
  //   } else {
  //     // this.templatesList = this.totalTemplates;
  //     this.inspectionScheduleService
  //       .getInspectionScheduleByVehicle(this.selectedVehicle.id)
  //       .then((data: any) => {
  //         const currentDate = new Date();
  //         const currentMonth = currentDate.getMonth();
  //         const currentYear = currentDate.getFullYear();

  //         const templateList = data[0].templateList
  //           // .filter((x: any) => {
  //           //   if (!x.lastPerformedDate) return false; // Skip if lastPerformedDate is missing

  //           //   const lastPerformedDate = new Date(
  //           //     x.lastPerformedDate.seconds * 1000
  //           //   );

  //           //   return (
  //           //     lastPerformedDate.getMonth() === currentMonth &&
  //           //     lastPerformedDate.getFullYear() === currentYear
  //           //   );
  //           // })
  //           .map((x: any) => {
  //             console.log("totalTemplates123", this.totalTemplates);
  //             console.log("schedules", data);
  //             return this.totalTemplates.find((y: any) => y.id === x.template);
  //           });

  //         // this.templatesList = templateList;
  //         // });

  //         this.templatesList = templateList;
  //       })
  //       .catch((err: any) => {
  //         console.log('err', err);
  //       });
  //   }
  //   // if (flag === 'unschedule') {
  //   //   this.inspectionEntryForm.get('template')?.disable()
  //   // } else {
  //   //   this.inspectionEntryForm.get('template')?.enable()
  //   // }
  // }

  changeFormType(event: any): void {
    console.log("driverList", this.driverList);
    console.log("Selected Form Type:", event.value);

    const formType = event.value;
    this.inspectionEntryForm.reset();
    this.fuelItemList = [];
    this.inspectionEntryForm.patchValue({
      formType,
      inspectionDate: new Date()
    });

    this.fetchTemplates(formType);
  }



  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
    if (control === 'autoInput2') this.autoInput2.nativeElement.select();
  }

  // onOptionSelected(event: MatAutocompleteSelectedEvent): void {
  //   const tempValue = event.option.value;
  //   this.inspectionEntryForm.patchValue({ fuelStation: tempValue });
  // }



  convertMomentToDate(obj: any) {
    for (const prop in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, prop)) {
        if (moment.isMoment(obj[prop])) {
          obj[prop] = obj[prop].toDate();
        } else if (typeof obj[prop] === 'object') {
          this.convertMomentToDate(obj[prop]);
        }
      }
    }
  }

  numberWithCommas(x: any) {
    const indianCurrencyFormatter = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const formattedValue = indianCurrencyFormatter.format(x);
    return formattedValue.replace('.00', '');
  }

  inspectionChecklistValidity() {
    return (
      this.fuelItemList.length > 0 &&
      this.fuelItemList.every(
        (item: any) =>
          item?.status &&
          item?.status !== '' &&
          (item?.isComment ? item?.comment?.trim().length > 0 : true) &&
          (item?.isFile ? item?.file?.length > 0 : true)
      )
    );
  }

  onResultChange(event: any) {
    console.log('event', event);
    // this.faultItemList = this.faultItemList.map((item:any) => ({
    //   ...item,
    //   faultTypeControl: new FormControl(null)
    // }));

    this.faultItemList = this.faultItemList.map((el: any) => ({
      ...el,
      faultTypeControl: new FormControl(''),
      faultOptions: this.getFaultData(el.category),        // original data
      filteredFaultOptions: this.getFaultData(el.category) // filtered data
    }));


    console.log('faultItemList', this.faultItemList);

    if (event && event.value === 'repairNeeded') {
      this.checkForFaultEntry();
    }
  }

  onFaultChange(event: any, flag: any, element: any) {
    console.log('event, flag, element', event, flag, element);
    if (flag === 'item') {
      element.faultItem['item'] = event.value;
    }
    if (flag === 'priorityLevel') {
      element.faultItem['priorityLevel'] = event.value;
    }
  }

  onFaultSelected(event: any, element: any) {
    let tempvalue = event;
    console.log("faultType", tempvalue);
    let faultData = this.faultItems.find(x => x.id == tempvalue)
    console.log("faultData", faultData);
    element.faultTypeControl.setValue(faultData?.['faultType']);
    element['faultType'] = faultData?.id ?? null;
    console.log("faultItemList after select", this.faultItemList);
    // this.faultTypeControl?.setValue(faultData?.['faultType']);
  }

  getFaultData(catId: any) {
    return this.faultItems.filter(x => x.categoryId == catId)
  }

  getInputValue(input: string, element: any) {
    const value = input?.toLowerCase()?.trim();
    console.log("getInputValue", value);
    if (value) {
      element.filteredFaultOptions = element?.faultOptions?.filter((item: any) =>
        item?.faultType?.toLowerCase()?.includes(value)
      );
      console.log("getInputValue if", element)
    } else {
      // reset list
      element.filteredFaultOptions = [...element?.faultOptions ?? []];
      console.log("getInputValue else", element)
    }
  }
  onNewFaultAdded(newFault: any) {
    if (!newFault?.id) return;

    const exists = this.faultItems.some(
      (item: any) => item.id === newFault.id
    );

    if (!exists) {
      this.faultItems = [...this.faultItems, newFault];
    }

    // refresh dropdown options
    this.faultItemList = this.faultItemList.map((el: any) => ({
      ...el,
      faultOptions: this.getFaultData(el.category),
      filteredFaultOptions: this.getFaultData(el.category)
    }));

    this.cdRef.detectChanges();
  }


  checkForFaultEntry() {
    if (
      this.inspectionEntryForm.value.result === 'repairNeeded' &&
      this.inspectionEntryForm.value.totalFault > 0
    ) {
      // const filteredArray = this.fuelItemList.filter(
      //   (element: any) => element.status === 'fail'
      // );
      if (this.faultItemList.length > 0) {
        // this.faultArray = [];
        this.faultItemList.map((element: any) => {
          element.faultItem = {
            refDate:
              element?.faultItem?.refDate ??
              this.inspectionEntryForm.value.inspectionDate,
            dateReported:
              element?.faultItem?.dateReported ??
              this.inspectionEntryForm.value.inspectionDate,
            issueDescription: element?.faultItem?.comment
              ? element?.faultItem?.comment
              : element?.comment
                ? element?.comment
                : '',
            issueType: element?.faultItem?.category ?? element?.category,
            selectedVehicle: this.inspectionEntryForm.value.vehicle,
            priorityLevel: element?.faultItem?.priorityLevel ?? 'Low',
            reportedBy: this.inspectionEntryForm.value.inspector,
            beforeFix: element?.faultItem?.beforeFix
              ? element?.faultItem?.beforeFix
              : element?.file
                ? element?.file
                : null,
            item: element?.faultItem?.item ?? 'fault1',
            faultType: element?.faultItem?.faultType ?? null,
            faultItemId: element?.faultItem?.faultItemId ?? null,
          };
          // this.faultArray.push({
          // });
        });

        this.faultItemList = this.faultItemList?.map((el: any) => {

          // Create form control first
          const faultTypeControl = new FormControl('');

          // Assign default value if faultItemId exists
          if (el.faultType) {
            const faultData = this.faultItems.find((x: any) => x.id === el.faultType);
            console.log("faultData", faultData);

            faultTypeControl.setValue(faultData?.faultType ?? '');
          }

          // Return the new object
          return {
            ...el,
            faultTypeControl,
            faultOptions: this.getFaultData(el.category),
            filteredFaultOptions: this.getFaultData(el.category)
          };
        });

        console.log("checkForFaulty Call", this.faultItemList)
      }
      this.cdRef.detectChanges();
    }
  }

  triggerFileUploads(): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '60dvw';
    dialogConfig.maxHeight = '90dvh';
    dialogConfig.minWidth = '60dvw';
    dialogConfig.enterAnimationDuration = '200ms';
    dialogConfig.exitAnimationDuration = '100ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      object: {
        files: this.inspectionEntryForm?.value.files ?? [],
      },
      data: {
        module: 'inspection',
        page: 'inspectionEntry',
        documentId: this.data && this.data.id ? this.data.id : null,
        action: this.action,
        uploadedBy: this.loggedInUserId
      },
    };
    const dialogRef = this.dialog.open(NewFileManagerComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log("result---", result)
      this.inspectionEntryForm.patchValue({
        files: result?.files ?? [],
      });
    });
  }

  triggerFileUpload(index: any) {
    this.openUploadFileDialog('200ms', '100ms', index);
  }

  openUploadFileDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    index: any
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '60dvw';
    dialogConfig.maxHeight = '90dvh';
    dialogConfig.minWidth = '60dvw';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    console.log(
      'this.fuelItemList[index]?.file',
      this.fuelItemList[index]?.file
    );
    dialogConfig.data = {
      object: {
        file: this.fuelItemList[index]?.file ?? [],
      },
      data: {
        module: 'inspection',
        page: 'inspectionEntry',
        documentId: this.data && this.data.id ? this.data.id : this.selectedVehicle?.id,
        action: this.action,
        uploadedBy: this.loggedInUserId
      },
    };
    const dialogRef = this.dialog.open(NewFileManagerComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log('Result', result);
      if (this.fuelItemList[index].file) {
        this.fuelItemList[index].file = this.fuelItemList[index].file.filter(
          (file: any) =>
            !result.file.some((newFile: any) => newFile.id === file.id)
        );
        this.fuelItemList[index].file.push(...result.file);
      } else {
        this.fuelItemList[index].file = result.file;
      }
      console.log('fuelItemList', this.fuelItemList);
    });
  }

  submitForm() {
    console.log("fuelItemList", this.fuelItemList)
    console.log("faultItemList", this.faultItemList);
    console.log("this.inspectionEntryForm.value", this.inspectionEntryForm.value);
    let newactivityObjData = this.inspectionEntryForm.value
    if (this.action === 'create') {
      this.create();
    } else if (this.action === 'edit') {
      this.update(newactivityObjData);
    }
  }

  async update(newactivityObjData: any) {
    if (this.inspectionEntryForm.valid) {
      //  if (this.inspectionEntryForm.valid) {

      let inspectorName = this.inspectionEntryForm.value.inspector;
      let templateName = this.inspectionEntryForm.value.template;

      console.log("inspectorName", inspectorName)
      console.log("templateName", templateName)
      console.log("this.copytemplatesList", this.copytemplatesList)

      const tempOne = this.copytemplatesList.find(x => x.templateName == templateName)?.id
      const inspector = this.copyDriverList.find(x => x.name == inspectorName)?.id

      console.log("tempOne", tempOne)
      this.inspectionEntryForm.patchValue({ inspector: inspector })
      this.inspectionEntryForm.patchValue({ template: tempOne })

      // if (this.inspectionEntryForm.value.formType === 'vehicle')
      //   this.inspectionEntryForm.value.itemList = [...this.vehicleItemList];
      // else
      console.log("this.inspectionEntryForm.value before", this.inspectionEntryForm.value)
      console.log("this.fuelItemList before", this.fuelItemList)
      console.log("this.faultItemList before", this.faultItemList)

      console.log("this.inspectionEntryForm.value after", this.inspectionEntryForm.value)

      // this.inspectionEntryForm.value.itemList.map((item: any) => {
      //   for (const key in item) {
      //     if (item[key] === undefined) {
      //       item[key] = null;
      //     }
      //   }
      //   console.log('item', item);
      //   if (item && item.fuelDate && !(item.fuelDate instanceof Date)) {
      //     item.fuelDate = moment(item.fuelDate, 'DD/MM/YYYY').toDate();
      //     console.log('item date', item);
      //     this.convertMomentToDate(item);
      //   }
      // });

      // if (this.inspectionEntryForm.value.result === 'repairNeeded') {
      //   this.faultItemList.forEach((item: any) => {
      //     if (item && item.faultItem && item.faultItem.dateReported) {
      //       if (item.faultItem.dateReported instanceof Date) {
      //         item.faultItem.dateReported = moment(
      //           item.faultItem.dateReported,
      //           'DD/MM/YYYY'
      //         ).toDate();
      //         // this.convertMomentToDate(item);
      //       } else {
      //         item.faultItem.dateReported =
      //           item.faultItem.dateReported.toDate();
      //       }
      //     }
      //     if (item && item.faultItem && item.faultItem.refDate) {
      //       if (item.faultItem.refDate instanceof Date) {
      //         item.faultItem.refDate = moment(
      //           item.faultItem.refDate,
      //           'DD/MM/YYYY'
      //         ).toDate();
      //         // this.convertMomentToDate(item);
      //       } else {
      //         item.faultItem.refDate = item.faultItem.refDate.toDate();
      //       }
      //     }

      //     if (item?.faultType) {
      //       item.faultItem.faultType = item.faultType;
      //     }

      //     // convert undefined to null
      //     for (const key in item) {
      //       if (item[key] === undefined) {
      //         item[key] = null;
      //       }
      //     }

      //     delete item.faultOptions;
      //     delete item.faultTypeControl;
      //     delete item.filteredFaultOptions;
      //   });

      //   this.inspectionEntryForm.value.itemList = [...this.faultItemList];

      //   console.log('this.inspectionEntryForm.value', this.inspectionEntryForm.value);
      //   console.log('faultItemList', this.faultItemList);

      //   const faultList: any = await Promise.all(
      //     this.faultItemList.map(async (item: any) => {
      //       // Deep clone to avoid losing fields
      //       const deepclone = JSON.parse(JSON.stringify(item));
      //       console.log("his.faultItemList.map", deepclone)
      //       if (item && item?.faultItem?.faultItemId) {
      //         const result: any =
      //           await this.reportIssueEntryService.updateReportIssueEntry(
      //             item.faultItem,
      //             item.faultItem.faultItemId
      //           );
      //         return item?.faultItem || null;
      //       } else {
      //         const result: any =
      //           await this.reportIssueEntryService.createReportIssueEntry(
      //             item.faultItem
      //           );
      //         item.faultItem.id = result;
      //         item.faultItem.faultItemId = result;
      //         return item?.faultItem || null;
      //       }
      //     })
      //   );
      // }

      if (this.inspectionEntryForm.value.result === 'repairNeeded') {

        // STEP 1: CLEAN AND PREPARE DATA
        this.faultItemList = this.faultItemList.map((item: any) => {

          const cleaned = { ...item }; // shallow clone safe for this level
          console.log("cleaned", cleaned)

          // 1. FIX DATES
          if (cleaned.faultItem?.dateReported) {
            cleaned.faultItem.dateReported =
              cleaned.faultItem.dateReported instanceof Date
                ? cleaned.faultItem.dateReported
                : cleaned.faultItem.dateReported.toDate();
          }

          if (cleaned.faultItem?.refDate) {
            cleaned.faultItem.refDate =
              cleaned.faultItem.refDate instanceof Date
                ? cleaned.faultItem.refDate
                : cleaned.faultItem.refDate.toDate();
          }

          // 2. COPY faultType to nested object
          if (cleaned.faultType) {
            cleaned.faultItem.faultType = cleaned.faultType;
          }

          if (cleaned?.faultItem?.reportedBy) {
            item.faultItem.reportedBy = inspector;
          }

          // // 3. Convert undefined → null
          // Object.keys(cleaned).forEach((key) => {
          //   if (cleaned[key] === undefined) cleaned[key] = null;
          // });

          // 4. REMOVE UI-ONLY FIELDS SAFELY
          delete cleaned.faultOptions;
          delete cleaned.faultTypeControl;
          delete cleaned.filteredFaultOptions;

          return cleaned;
        });

        // DEBUG
        console.log("CLEANED faultItemList BEFORE API:", this.faultItemList);

        // STEP 2: PROCESS API CALLS
        const faultList = await Promise.all(
          this.faultItemList.map(async (item: any) => {

            // deep clone to prevent async mutation issues
            // const clonedItem = JSON.parse(JSON.stringify(item));

            const clonedItem = { ...item }; // sahllow clone

            console.log("PROCESSING:", clonedItem);

            if (clonedItem?.faultItem?.dateReported) {
              clonedItem.faultItem.dateReported = new Date(clonedItem.faultItem.dateReported);
            }

            if (clonedItem?.faultItem?.refDate) {
              clonedItem.faultItem.refDate = new Date(clonedItem.faultItem.refDate);
            }

            // UPDATE
            console.log("clonedItem?.faultItem?.faultItemId outside", clonedItem?.faultItem?.faultItemId)
            if (clonedItem?.faultItem?.faultItemId) {
              console.log("clonedItem?.faultItem?.faultItemId inside", clonedItem?.faultItem?.faultItemId)
              // await this.reportIssueEntryService.updateReportIssueEntry(
              //   clonedItem?.faultItem,
              //   clonedItem?.faultItem?.faultItemId
              // );
              await this.validationService.updateSpecificKeyDocumentOfVehicle('vehicleIssueEntry', clonedItem?.faultItem?.faultItemId, clonedItem?.faultItem)
              return clonedItem?.faultItem;
            }


            // CREATE
            const resultId = await this.reportIssueEntryService.createReportIssueEntry(
              clonedItem.faultItem
            );
            console.log("resultId", resultId)
            clonedItem.faultItem.id = resultId;
            clonedItem.faultItem.faultItemId = resultId;

            return clonedItem;
          })
        );

        console.log("FINAL API Result faultList:", faultList);
      }
      else {
        this.faultItemList.forEach((item: any) => {
          delete item.faultOptions;
          delete item.faultTypeControl;
          delete item.filteredFaultOptions;
        });
      }


      // if (faultList && faultList.length) {
      //   faultList.forEach((item: any) => this.createIssueProgressUpdate(item));
      // }
      let filterPassList = this.fuelItemList?.filter(x => x.status != 'fail') ?? [];
      // const merged = [...this.faultItemList, ...filterPassList];
      this.inspectionEntryForm.patchValue({
        itemList: [...this.faultItemList, ...filterPassList]
      });

      // this.inspectionEntryForm.value.itemList = [...this.faultItemList];
      // this.inspectionEntryForm.value.itemList = this.fuelItemList;
      console.log('faultList', this.inspectionEntryForm.value);
      const formData = this.inspectionEntryForm.value;
      // -------------------------------
      console.log('this.inspectionEntryForm.value', this.inspectionEntryForm.value);
      this.inspectionsEntryService
        .updateInspectionsEntry(
          this.data.id,
          <InspectionsEntry>this.inspectionEntryForm.value, newactivityObjData,
          this.currentactivityObjData
        )
        .then(async (success: any) => {
          this.inspectionScheduleService.getInspectionScheduleByVehicle(formData?.vehicle).then(async (data: any) => {
            let inspectionSchedule = data?.[0];
            console.log("getInspectionScheduleByVehicle data", data);
            let templateList = inspectionSchedule?.templateList;
            console.log("getInspectionScheduleByVehicle templateList", templateList);
            console.log("formData.template:", formData?.template);

            // find the template object (this returns a reference to the object inside templateList)
            let filterByTemplate = templateList?.find(
              (x: any) => x?.template && x?.template?.trim() === formData?.template?.trim()
            );
            console.log("filterByTemplate (found)", filterByTemplate);
            if (filterByTemplate) {
              templateList = templateList.map((x: any) => {
                if (x?.template?.trim() === formData?.template?.trim()) {
                  let frequencyInTime = Number(x?.frequencyInTime) || 1;
                  let frequencyInTimeType = (x?.frequencyInTimeType || 'days')
                    .toString()
                    .trim()
                    .toLowerCase();

                  let inspectionDate =
                    formData?.inspectionDate instanceof Timestamp
                      ? formData?.inspectionDate?.toDate()
                      : formData?.inspectionDate;

                  const nextDueDate = moment(inspectionDate)
                    .add(frequencyInTime, frequencyInTimeType)
                    .toDate();

                  return {
                    ...x,
                    nextDueDate,
                    lastPerformedDate: inspectionDate,
                    lastPerformedKms: formData?.odometerReading ?? null,
                  };
                }
                return x;
              });
              // inspectionSchedule.templateList = templateList;
              console.log("Updated templateList:", templateList);
              let data = {
                templateList: templateList
              };
              let success = await this.validationService.updateSpecificKeyDocumentOfVehicle('inspectionSchedule', inspectionSchedule?.id, data);
              this.dialogRef.close();
              console.log("success", success);
            }
          })
          this.showLoader = false;
        })
        .catch(() => {
          this.showLoader = false;
        });
    }
  }

  async create() {
    console.log("this.inspectionEntryForm", this.inspectionEntryForm.value)
    console.log("this.inspectionEntryForm", this.inspectionEntryForm.value.result)
    if (this.inspectionEntryForm.valid) {

      let inspectorName = this.inspectionEntryForm.value.inspector;
      let templateName = this.inspectionEntryForm.value.template;

      console.log("inspectorName", inspectorName)
      console.log("templateName", templateName)
      console.log("this.faultItemList", this.faultItemList)

      const tempOne = this.copytemplatesList.find(x => x.templateName == templateName)?.id
      const inspector = this.copyDriverList.find(x => x.name == inspectorName)?.id

      this.inspectionEntryForm.patchValue({ inspector: inspector })
      this.inspectionEntryForm.patchValue({ template: tempOne })

      if (this.inspectionEntryForm.value.result === 'repairNeeded') {
        this.faultItemList.forEach((item: any) => {
          if (item?.faultItem?.dateReported) {
            item.faultItem.dateReported = moment(
              item.faultItem.dateReported,
              'DD/MM/YYYY'
            ).toDate();
          }

          if (item?.faultItem?.refDate) {
            item.faultItem.refDate = moment(
              item.faultItem.refDate,
              'DD/MM/YYYY'
            ).toDate();
          }

          if (item?.faultType) {
            item.faultItem.faultType = item.faultType;
          }

          if (item?.faultItem?.reportedBy) {
            item.faultItem.reportedBy = inspector;
          }

          // convert undefined to null
          for (const key in item) {
            if (item[key] === undefined) {
              item[key] = null;
            }
          }

          delete item.faultOptions;
          delete item.faultTypeControl;
          delete item.filteredFaultOptions;

        });

        this.inspectionEntryForm.value.itemList = this.faultItemList;
        console.log("this.faultItemList", this.faultItemList)
        console.log("this.inspectionEntryForm.value", this.inspectionEntryForm.value);

        const faultList: any = await Promise.all(
          this.faultItemList.map(async (item: any) => {
            const result: any =
              await this.reportIssueEntryService.createReportIssueEntry(
                item.faultItem
              );
            console.log("createReportIssueEntry", result)
            // item.faultItem.faultItemId = result;
            item.faultItem.id = result;
            item.faultItem.faultItemId = result;
            return item.faultItem || null;
          })
        );
        if (faultList && faultList.length) {
          console.log("faultList", faultList)
          faultList.forEach((item: any) =>
            this.createIssueProgressUpdate(item)
          );
        }
      }
      else {
        this.faultItemList.forEach((item: any) => {
          delete item.faultOptions;
          delete item.faultTypeControl;
          delete item.filteredFaultOptions;
        });
      }
      let filterPassList = this.fuelItemList?.filter(x => x.status != 'fail') ?? [];
      console.log("filterPassList", filterPassList)
      console.log("this.faultItemList", this.faultItemList)
      // const merged = [...this.faultItemList, ...filterPassList];
      this.inspectionEntryForm.patchValue({
        itemList: [...this.faultItemList, ...filterPassList]
      });
      console.log("after this.inspectionEntryForm.value", this.inspectionEntryForm.value);
      this.convertMomentToDate(this.inspectionEntryForm.value);
      let formData = this.inspectionEntryForm.value;
      console.log("formData", formData)

      this.inspectionsEntryService
        .createInspectionsEntry(<InspectionsEntry>this.inspectionEntryForm.value)
        .then(async (success: any) => {
          if (success) {
            this.dialogRef.close();
          }
          this.showLoader = false;
          this.inspectionScheduleService
            .getInspectionScheduleByVehicle(this?.selectedVehicle?.id)
            .then(async (data: any) => {
              let inspectionSchedule = data?.[0];
              console.log("getInspectionScheduleByVehicle data", data);
              let templateList = inspectionSchedule?.templateList;
              console.log("getInspectionScheduleByVehicle templateList", templateList);
              console.log("formData.template:", formData?.template);

              // find the template object (this returns a reference to the object inside templateList)
              let filterByTemplate = templateList?.find(
                (x: any) => x?.template && x?.template?.trim() === formData?.template?.trim()
              );
              console.log("filterByTemplate (found)", filterByTemplate);
              if (filterByTemplate) {
                templateList = templateList.map((x: any) => {
                  if (x?.template?.trim() === formData?.template?.trim()) {
                    let frequencyInTime = Number(x?.frequencyInTime) || 1;
                    let frequencyInTimeType = (x?.frequencyInTimeType || 'days')
                      .toString()
                      .trim()
                      .toLowerCase();

                    let inspectionDate =
                      formData?.inspectionDate instanceof Timestamp
                        ? formData?.inspectionDate?.toDate()
                        : formData?.inspectionDate;

                    const nextDueDate = moment(inspectionDate)
                      .add(frequencyInTime, frequencyInTimeType)
                      .toDate();

                    return {
                      ...x,
                      nextDueDate,
                      lastPerformedDate: inspectionDate,
                      lastPerformedKms: formData?.odometerReading ?? null,
                    };
                  }
                  return x;
                });
                // inspectionSchedule.templateList = templateList;
                console.log("Updated templateList:", templateList);
                let data = {
                  templateList: templateList
                };
                let success = await this.validationService.updateSpecificKeyDocumentOfVehicle('inspectionSchedule', inspectionSchedule?.id, data);

              }
              // this.inspectionScheduleService
              //   .updateInspectionSchedule(inspectionSchedule.id, inspectionSchedule)
              // .then((success) => {
              //   console.log('updateInspectionSchedule success:', success);
              // })
              // .catch((err) => {
              //   console.error('updateInspectionSchedule error:', err);
              // });

              // else {
              //     // Transform form values to match the new structure
              //     const updatedValues = {
              //       docMasterId: formData?.docMasterId ?? null,
              //       lastRenewed: formData?.validityPeriodFromDate ?? null,
              //       nextRenewal: formData?.validityPeriodToDate ?? null,
              //       renewalCost: formData?.renewalCost ?? null,
              //       renewalFrequency: this.docMasterData!['renewalFrequency'] ?? 1,
              //       renewalPeriod: this.docMasterData!['renewalPeriod'] ?? '30',
              //       docStatus: 'COMPLETED',
              //       title: this.docMasterData!['title'] ?? null,
              //       type: this.docMasterData!['type'] ?? null,
              //       status: 'Active',
              //       vehicleId: formValues?.vehicleId ?? null,
              //     };

              //     try {
              //       const data = await this.documentScheduleService.createDocumentSchedule(updatedValues, logDesc);
              //       console.log("createDocumentSchedule", data);

              //       if (data) {
              //         // Assuming resetForm doesn't cause re-subscription
              //         this.resetForm();
              //       }
              //     } catch (error) {
              //       console.error("Create failed", error);
              //     }
              //   }
            });

        })
        .catch(() => {
          this.showLoader = false;
        });
    }
  }

  createIssueProgressUpdate(data: any) {
    // new Date(data.dateReported?.seconds * 1000)
    const steps = [
      {
        label: `Open - ${this.formatDate(data.dateReported)}`,
        content: {
          dateReported: this.formatDate(data.dateReported),
        },
      },
    ];
    this.issueTrackerService
      .createIssueProgessUpdates(<any>{
        issueId: data.id,
        progress: steps,
      })
      .then((success: any) => {
        console.log('success', success);
      })
      .catch(() => {
        this.dialogRef.close();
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
          title: 'Remove ',
          message: 'Are you sure?',
          confirmButtonText: 'Yes',
          cancelButtonText: 'No',
        },
      });
      consfirmDialogRef.afterClosed().subscribe((result: any) => {
        if (result) {
          this.dialogRef.close(status);
        }
      });
    } else {
      this.dialogRef.close(status);
    }
  }

  onOptionSelected(event: any, controlName: string): void {
    const tempValue = event.option.value;
    console.log("tempValue", tempValue);
    console.log("controlName", controlName);
    if (controlName == 'inspector') {
      console.log("copyDriverList", this.copyDriverList);
      let inspector = this.copyDriverList.find((item: any) => item.id == tempValue);
      console.log("inspector", inspector);

      this.inspectionEntryForm.patchValue({ inspector: inspector?.name });
    }
    else if (controlName == 'template') {
      this.fuelItemList = [];
      this.faultItemList = [];
      this.inspectionEntryForm.value.itemList = [];
      this.inspectionEntryForm.controls['result'].setValue(null);
      let driver = this.copytemplatesList.find((item: any) => item.id == tempValue);
      console.log("copytemplatesList Data Of Template", driver);
      this.inspectionEntryForm.patchValue({ template: driver.templateName });
      this.fuelItemList = [...driver?.['templateItemList'], ...this?.fuelItemList];
    }

  }

  downloadAsPDF() {
    const item = this.inspectionEntryForm.value;
    console.log("item", item);
    const promises: any = [
      this.getOverview(item),
      this.getChecklist(item.itemList),
      this.getPhotosPromise(item),
      this.getFaultDetails(item),
    ];
    Promise.all(promises)
      .then(() => {
        this.generatePDF();
      })
      .catch(error => {
        console.log('error', error);
      });
  }

  getOverview(item: any) {
    const matchingVehicle = this.vehicleList.find(
      (x: any) => x.id === item.vehicle
    );
    console.log("matchingVehicle", matchingVehicle)
    const vehicle = matchingVehicle
      ? `${matchingVehicle.numberPlate}, ${matchingVehicle.yearOfManufacture} - ${this.getMake(matchingVehicle.makeListId)} ${this.getModel(matchingVehicle.modelListId)} `
      : '-';
    let inspectionDate = item?.inspectionDate instanceof Date ? item.inspectionDate : item?.inspectionDate?.toDate ? item.inspectionDate.toDate() : item.inspectionDate
    // const driver = this.copyDriverList.find((x: any) => x.id === item.inspector);
    this.overview = {
      // date: item?.inspectionDate
      //   ? new Date(
      //     item?.inspectionDate?.toDate().toISOString().split('T')[0] +
      //     ' ' +
      //     item?.inspectionDate?.toDate().toISOString().split('T')[1]
      //   )
      //   : null,
      date: item?.inspectionDate ? this.formatDate(inspectionDate) : null,
      odometerReading: item.odometerReading,
      formType: item.formType === 'schedule' ? 'Schedule' : 'Unschedule',
      vehicle,
      driver: item?.inspector ?? '-',
      result: item.result === 'repairNeeded' ? 'Repair Needed' : 'Completed',
      totalFaults: item.totalFault,
      referenceNumber: item.referenceNumber,
    };
  }

  getMake(makeId: string) {
    return this.vehicleMake.find(x => x.id == makeId)?.value;
  }

  getModel(modelId: string) {
    return this.vehicleModel.find(x => x.id == modelId)?.value;
  }

  // formatDate(date: Date) {
  //   const d = new Date(date);
  //   let month = '' + (d.getMonth() + 1);
  //   let day = '' + d.getDate();
  //   const year = d.getFullYear();
  //   const time = d.toLocaleTimeString();

  //   if (month.length < 2) month = '0' + month;
  //   if (day.length < 2) day = '0' + day;

  //   return [day, month, year].join('/') + ' ' + time;
  // }

  getChecklist(items: any) {
    const result: any = [];
    items?.forEach((item: any) => {
      const itemListDataItem = this.inspectionItemsList?.find(
        (i: any) => i?.id === item?.item
      );
      const categoryName =
        this.categoryData.find((category: any) => category.id === item.category)
          ?.categoryName || '';
      result.push({
        category: categoryName,
        item: itemListDataItem?.itemName || '',
        status: item.status,
        comment: item.comment,
      });
    });
    result.sort((a: any, b: any) => {
      if (a.category.toLowerCase() < b.category.toLowerCase()) return -1;
      if (a.category.toLowerCase() > b.category.toLowerCase()) return 1;
      if (a.item.toLowerCase() < b.item.toLowerCase()) return -1;
      if (a.item.toLowerCase() > b.item.toLowerCase()) return 1;
      return 0;
    });
    this.checklist = result;
  }

  getPhotosPromise(item: any): Promise<any> {
    const result: any = [];
    item.itemList.forEach((item: any) => {
      const itemListDataItem = this.inspectionItemsList.find(
        (i: any) => i.id === item.item
      );
      if (item.file) {
        item.file.forEach((element: any) => {
          result.push({
            photo: element,
            item: itemListDataItem?.itemName || '',
            status:
              item.status === 'pass'
                ? 'Pass'
                : item.status === 'fail'
                  ? 'Fail'
                  : 'N/A',
          });
        });
      }
    });
    const promises = result.map((item: any) =>
      this.uploadService.getFileUpload(item.photo)
    );
    return Promise.all(promises).then((files: any) => {
      files.forEach(async (file: any, index: any) => {
        result[index].file = await file;
      });
      this.photos = result;
    });
  }

  getFaultDetails(item: any) {

    this.faultItemLists = this.faultItemList.map((item: any) => ({
      issueDescription: item?.item ? this.getItems(item?.item) : '(no item)' + item?.comment ? ' - ' + item?.comment : '',
      issueType: item?.faultItem?.issueType
        ? this.categoryData.find(
          (category: any) => category.id === item?.faultItem?.issueType
        )?.categoryName || ''
        : '',
      //get fault item       
      item: item?.faultItem?.faultType
        ? this.faultItems.find((res: any) => res.id === item?.faultItem?.faultType)?.faultType || ''
        : '',
      priorityLevel: item?.faultItem?.priorityLevel,
    }));
  }

  async generatePDF() {
    const company = this.reportService?.companyDetails[0];
    const obj: any = {
      header: `Inspection Entry`,
      layout: 'portrait',
      companyName: company?.companyName ?? '',
      companyLogo: company?.companyLogo ?? '',
      tempalate: 'inspection-report',
    };
    obj['data'] = {
      overview: this.overview,
      checklist: this.checklist,
      photos: this.photos,
      faultItemList: this.faultItemLists,
    };
    console.log('obj', obj);
    this.reportService.exportAsPDF(obj).subscribe({
      next: data => {
        const dataArray: any = Object.values(data.data);
        try {
          const uint8Array = new Uint8Array(dataArray);
          const blob = new Blob([uint8Array], {
            type: 'application/pdf',
          });
          const url = window.URL.createObjectURL(blob);
          // const scale = 1.3;
          // const pdfUrlWithScale = `${url}#zoom=${scale * 100}`;
          // this.pdfBlobUrl =
          //   this.sanitizer.bypassSecurityTrustResourceUrl(pdfUrlWithScale);
          // this.cdRef.detectChanges();
          const a = document.createElement('a');
          a.href = url;
          a.download = `inspection-report.pdf`;
          a.style.display = 'none';
          document.body.appendChild(a);
          a.click();
          setTimeout(() => {
            window.open(url, '_blank');
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
          }, 0);
        } catch (error) {
          console.error('Error generating PDF:', error);
        }
      },
    });
  }

  // checkForFaultEntry(item: any) {
  //   if (item.result === 'repairNeeded' && item.totalFault > 0) {
  //     if (this.faultItemList.length > 0) {
  //       this.faultItemList.map((element: any) => {
  //         element.faultItem = {
  //           refDate: element?.faultItem?.refDate ?? item?.inspectionDate,
  //           dateReported:
  //             element?.faultItem?.dateReported ?? item?.inspectionDate,
  //           issueDescription: element?.faultItem?.comment
  //             ? element?.faultItem?.comment
  //             : element?.comment
  //               ? element?.comment
  //               : '',
  //           issueType: element?.faultItem?.category ?? element?.category,
  //           selectedVehicle: item?.vehicle,
  //           priorityLevel: element?.faultItem?.priorityLevel ?? 'Low',
  //           reportedBy: item?.inspector,
  //           beforeFix: element?.faultItem?.beforeFix
  //             ? element?.faultItem?.beforeFix
  //             : element?.file
  //               ? element?.file
  //               : null,
  //           item: element?.faultItem?.item ?? 'fault1',
  //           faultItemId: element?.faultItem?.faultItemId ?? null,
  //         };
  //       });
  //     }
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
}
