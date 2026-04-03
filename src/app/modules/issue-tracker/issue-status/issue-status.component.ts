import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  Inject,
  ViewChild,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogRef,
} from '@angular/material/dialog';
import { LocationMasterService } from '../../location-master/location-master.service';
import { VendorMasterService } from '../../vendor-master/vendor-master.service';
import { MatSelectChange } from '@angular/material/select';
import { EmployeeMasterService } from '../../employee-master/employee-master.service';
import { PartMasterService } from '../../part-master/part-master.service';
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
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { AuthService } from 'src/app/shared/services/auth.service';
import * as moment from 'moment';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-issue-status',
  templateUrl: './issue-status.component.html',
  styleUrls: ['./issue-status.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class IssueStatusComponent {
  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('autoInput2') autoInput2: ElementRef;
  action: any;
  assignStatusForm: FormGroup;
  awaitingApprovalForm: FormGroup;
  awaitingPartForm: FormGroup;
  inprogressForm: FormGroup;
  reslovedForm: FormGroup;
  closedForm: FormGroup;
  // Getter for Vendor Name field (used for validation)
  get vendorName() {
    return this.awaitingPartForm.get('vendorName');
  }
  tempEmpList: any = [];
  empEmpList: any = [];
  // empData: any = [];
  serviceData: any = [];
  partData: any = [];
  allPartData: any = [];
  copyServiceData: any = [];
  copyEmpEmpList: any = [];
  vendorData: any = [];
  copyVendorData: any = [];
  maintenanceData: any = [];
  serviceProvider: any;
  isDropdownClosed = false;
  currentUser: any = 'qU9porQEhUh6H90OBzt276dH1iI2';
  constructor(
    public cdRef: ChangeDetectorRef,
    private fb: FormBuilder,
    public dialogRef: MatDialogRef<IssueStatusComponent>,
    public empMasterService: EmployeeMasterService,
    public partMasterService: PartMasterService,
    public locationMasterService: LocationMasterService,
    public vendorMasterService: VendorMasterService,
    public dialog: MatDialog,
    public authService: AuthService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.assignStatusForm = this.fb.group({
      assignTo: [
        (this.data && this.data?.content && this.data?.content.assignTo) ??
        null,
        Validators.compose([Validators.required]),
      ],
      assignedBy: [
        (this.data && this.data?.content && this.data?.content.assignedBy) ??
        null,
        Validators.required,
      ],
      assignedDate: [
        (this.data && this.data?.content && this.data?.content.assignedDate) ??
        new Date(),
        Validators.compose([Validators.required]),
      ],
      assignedTime: [
        (this.data && this.data?.content && this.data?.content.assignedTime) ?? this.getCurrentTime(),
        Validators.compose([]),
      ],
      etcDate: [
        (this.data && this.data?.content && this.data?.content.etcDate) ?? null,
        Validators.compose(null),
      ],
      contactPersons: [
        (this.data &&
          this.data?.content &&
          this.data?.content.contactPersons) ??
        null,
        Validators.compose(null),
      ],
      mobile: [
        (this.data && this.data?.content && this.data?.content.mobile) ?? null,
        Validators.compose(null),
      ],
    });
    this.awaitingApprovalForm = this.fb.group({
      approvalFrom: [
        (this.data && this.data?.content && this.data?.content.approvalFrom) ??
        null,
        Validators.compose(null),
      ],
      approvalDate: [
        (this.data && this.data?.content && this.data?.content?.approvalDate) ??
        new Date(),
        Validators.compose([Validators.required]),
      ],
      estimatedCost: [
        (this.data && this.data?.content && this.data?.content.estimatedCost) ??
        null,
        Validators.compose(null),
      ],
      notes: [
        (this.data && this.data?.content && this.data?.content.notes) ?? null,
        Validators.compose(null),
      ],
    });
    this.awaitingPartForm = this.fb.group({
      partName: [
        (this.data && this.data?.content && this.data?.content.partName) ??
        null,
        Validators.compose(null),
      ],
      vendorName: [
        (this.data && this.data?.content && this.data?.content.vendorName) ??
        null,
        Validators.compose([Validators.required]),
      ],
      expectedDate: [
        (this.data && this.data?.content && this.data?.content?.expectedDate) ??
        new Date(),
        Validators.compose([Validators.required]),
      ],
      notes: [
        (this.data && this.data?.content && this.data?.content.notes) ?? null,
        Validators.compose(null),
      ],
    });
    this.inprogressForm = this.fb.group({
      expectedDate: [
        (this.data && this.data?.content && this.data?.content?.expectedDate) ??
        new Date(),
        Validators.compose([Validators.required]),
      ],
      notes: [
        (this.data && this.data?.content && this.data?.content.notes) ?? null,
        Validators.compose(null),
      ],
    });
    this.reslovedForm = this.fb.group({
      against: [
        (this.data && this.data?.content && this.data?.content.against) ?? null,
        Validators.compose([Validators.required]),
      ],
      notes: [
        (this.data && this.data?.content && this.data?.content.notes) ?? null,
        Validators.compose(null),
      ],
      resolvedDate: [
        (this.data && this.data?.content && this.data?.content?.resolvedDate) ??
        new Date(),
        Validators.compose([Validators.required]),
      ],
    });
    this.closedForm = this.fb.group({
      date: [
        (this.data && this.data?.content && this.data?.content?.date) ??
        new Date(),
        Validators.compose([Validators.required]),
      ],
      closedBy: [
        (this.data && this.data?.content && this.data?.content.closedBy) ??
        null,
        Validators.compose([Validators.required]),
      ],
      reason: [
        (this.data && this.data?.content && this.data?.content.reason) ?? null,
        Validators.compose(null),
      ],
      notes: [
        (this.data && this.data?.content && this.data?.content.notes) ?? null,
        Validators.compose(null),
      ],
    });
    console.log("Logged In User Received:", this.data.loggedInUserId);
    console.log('data get in model', data);
    this.action = data.action;
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  async ngOnInit() {
    this.tempEmpList = await firstValueFrom(this.empMasterService.getAllEmployeeMaster('Active', 'employee'));
    this.empEmpList = this.tempEmpList.filter((data: any) => data.type == "employee")
    console.log("this.empEmpList", this.empEmpList);
    this.copyEmpEmpList = JSON.parse(JSON.stringify(this.empEmpList))

    const userId = this.authService.userSubject.getValue()?.uid;
    console.log("this.empEmpList", this.empEmpList);
    let filterData = this.empEmpList.filter((data: any) => data.uid == userId)
    console.log("filterData", filterData);

    if (filterData.length > 0) {
      console.log("filterData[0].name", filterData[0].name);

      // this.assignStatusForm.controls['assignedBy'].setValue(filterData[0].id)
      this.assignStatusForm.controls['assignedBy'].setValue(filterData[0]?.id)
    }

    // ⭐ CLOSED BY — DEFAULT TO LOGGED-IN USER BUT ALLOW DROPDOWN + SEARCH
    const loggedUser = this.data.empData.find((e: any) =>
      e.uid === this.data.loggedInUserId || e.id === this.data.loggedInUserId
    );

    // Set default value (Amit Patel)
    this.closedForm.patchValue({
      closedBy: loggedUser?.id ?? ''
    });

    // Full employee list (used for dropdown)
    this.filteredClosedByList = [...this.data.empData];

    // Detect typing → show filtered results
    this.closedForm.get("closedBy")?.valueChanges.subscribe((value: any) => {
      if (!value || value.trim() === "") {
        this.filteredClosedByList = [...this.data.empData];
      } else {
        const search = value.toLowerCase();
        // this.filteredClosedByList = this.data.empData.filter(emp =>
        //   emp.name.toLowerCase().includes(search)
        this.filteredClosedByList = this.data.empData.filter((emp: any) =>
          emp.name.toLowerCase().includes(search)
        );
      }
    });

    // 
    this.maintenanceData = this.data && this.data?.maintenanceData;


    await this.getAssignData();
    await this.getPartData();
    await this.getVendorData();
    // // ⭐ SET CLOSED BY ONLY AFTER DATA LOADED
    // if (this.data.value === 'Closed') {

    //   const loggedUser = this.data.empData.find((e: any) =>
    //     e.uid === this.data.loggedInUserId || e.id === this.data.loggedInUserId
    //   );

    //   this.closedForm.patchValue({
    //     closedBy: loggedUser?.id ?? ''
    //   });

    //   console.log("CLOSED BY SET TO:", loggedUser?.name);
    // }

    // this.filteredClosedByList = [...this.data.empData];

    if (this.assignStatusForm) {
      const assignTo = this.assignStatusForm.get('assignTo')
      const assignedBy = this.assignStatusForm.get('assignedBy')
      // const 

      if (assignTo) {
        assignTo.valueChanges.subscribe(item => {
          this.serviceData = this.filterOptions(this.copyServiceData, item, 'assignTo')
        })
      }
      if (assignedBy) {
        assignedBy.valueChanges.subscribe(item => {
          this.empEmpList = this.filterOptions(this.copyEmpEmpList, item, 'assignedBy')
        })
      }

    }

    if (this.awaitingApprovalForm) {
      const approvalFrom = this.awaitingApprovalForm.get('approvalFrom')
      // const 

      if (approvalFrom) {
        approvalFrom.valueChanges.subscribe(item => {
          this.tempEmpList = this.filterOptions(this.copyEmpEmpList, item, 'assignedBy')
        })
      }
    }

    if (this.awaitingPartForm) {
      const vendorName = this.awaitingPartForm.get('vendorName')
      // const 

      if (vendorName) {
        vendorName.valueChanges.subscribe(item => {
          this.vendorData = this.filterOptions(this.copyVendorData, item, 'vendor')
        })
      }
      // if (this.data.value === 'Closed') {
      //   this.closedForm.patchValue({
      //     closedBy: this.data.loggedInUserName
      //   });
      // }

    }

  }

  filterOptions(options: any[], value: string, control: string): any[] {
    // console.log("options", options);
    // console.log("value", value);
    // console.log("control", control);
    const filterValue = value ? value?.toLowerCase() : null;

    // Check if value is null and control is 'model'
    // if (value === null && control === 'model') {
    //   console.log("copyModels", options);
    //   return this.copyModels;
    // }
    if (value === null || value === '' || value === undefined) {
      return options;
    }

    console.log("filterValue", filterValue);

    if (control === 'assignTo') {
      return options?.filter((option: { [x: string]: string; }) =>
        option['vendorName']?.toLowerCase()?.includes(filterValue!.toLowerCase()) || option['locationName']?.toLowerCase()?.includes(filterValue!.toLowerCase())
      );
    }
    if (control === 'assignedBy') {
      return options?.filter((option: { [x: string]: string; }) =>
        option['name']?.toLowerCase()?.includes(filterValue!.toLowerCase())
      );
    }
    if (control === 'vendor') {
      return options?.filter((option: { [x: string]: string; }) =>
        option['vendorName']?.toLowerCase()?.includes(filterValue!.toLowerCase())
      );
    }
    if (control === 'location') {
      return options?.filter((option: { [x: string]: string; }) =>
        option['locationName']?.toLowerCase()?.includes(filterValue!.toLowerCase())
      );
    }

    if (control === 'model') {
      console.log("inside modle", options);
      return options?.filter(option =>
        option['value']?.toLowerCase()?.includes(filterValue) // Ensure filterValue is also normalized
      );
    }
    if (control === 'insuranceProviders') {
      return options?.filter((option: { [x: string]: string; }) =>
        option['value']?.toLowerCase()?.includes(filterValue!.toLowerCase())
      );
    }
    if (control === 'financeProvider') {
      return options?.filter((option: { [x: string]: string; }) =>
        option['value']?.toLowerCase()?.includes(filterValue!.toLowerCase())
      );
    }
    else return [];
  }

  getCurrentTime() {
    const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
    const hours = now.getHours() % 12 || 12;
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${String(hours).padStart(2, '0')}:${minutes} ${now.getHours() >= 12 ? 'PM' : 'AM'}`;
  };

  findPart(value: string | null) {
    console.log("value...", value);

    if (value && value.trim() !== '') {
      const filteredList = this.allPartData.filter((option: any) =>
        option?.partName?.replace(/\s+/g, '')?.toLowerCase()?.includes(value.toLowerCase().replace(/\s+/g, ''))
      );

      const selectedPartIds = this.awaitingPartForm.controls['partName']?.value || [];
      const selectedPart = this.allPartData.filter((part: any) =>
        selectedPartIds.includes(part.id)
      );

      //  Merge selected + filtered results without duplicates
      this.partData = [
        ...new Map([...selectedPart, ...filteredList].map(v => [v.id, v])).values()
      ];
    } else {
      // Step 4: If no input, show all parts
      this.partData = [...this.allPartData];
    }
  }
  filteredClosedByList: any[] = [];
  // Display Name from ID
  displayEmp = (id: any) => {
    if (!id) return '';   // prevent crash when null or empty
    const emp = this.data.empData.find((x: any) => x.id === id);
    return emp ? emp.name : '';
  };

  // When typing in the input
  filterClosedBy(event: any) {
    const value = (event?.target?.value || '').toLowerCase();

    if (!value) {
      this.filteredClosedByList = [...this.data.empData];
      return;
    }

    this.filteredClosedByList = this.data.empData.filter((emp: any) =>
      emp.name.toLowerCase().includes(value)
    );
  }


  // If empty → full list
  //   if (!value) {
  //     this.filteredClosedByList = [...this.data.empData];
  //     return;
  //   }

  //   // Filter by starting letters
  //   this.filteredClosedByList = this.data.empData.filter((emp: any) =>
  //     emp.name.toLowerCase().startsWith(value)
  //   );
  // }

  // When a user selects an employee
  onClosedBySelected(event: MatAutocompleteSelectedEvent) {
    this.closedForm.patchValue({ closedBy: event.option.value });
  }

  // If field is focused and empty → refresh list
  onClosedByFocus() {
    this.filteredClosedByList = [...this.data.empData];
  }


  ngAfterViewInit() {
    if (this?.data?.serviceData) {
      // console.log("this?.data?.serviceData", this?.data?.serviceData);
      // console.log("this.data.content.assignTo", this.data.content.assignTo);

      let filterData = this.data.serviceData.find((item: any) => item.id === this.data.content.assignTo)
      let assignName = filterData?.locationName ?? filterData?.vendorName ?? '';
      console.log("filterData assignTo", filterData);
      this.assignStatusForm?.controls['assignTo']?.setValue(assignName)
    }
    // if (this?.data?.empData) {
    // console.log("this?.data?.serviceData", this?.data?.serviceData);
    // console.log("this.data.content.assignTo", this.data.content.assignTo);

    // let filterData = this.data.empData.find((item: any) => item.id === this.data.content.assignedBy)
    // console.log("filterData assignedBy", filterData);
    // this.assignStatusForm?.controls['assignedBy']?.setValue(filterData?.name)

    if (this?.data?.empData && this.data?.content?.assignedBy) {
      let filterData = this.data.empData.find((item: any) => item.id === this.data.content.assignedBy);
      this.assignStatusForm?.controls['assignedBy']?.setValue(filterData?.name ?? '');




      let empName = this.data.empData.find((item: any) => item.id === this.data.content.approvalFrom)
      console.log("filterData approvalFrom", empName);
      this.awaitingApprovalForm?.controls['approvalFrom']?.setValue(empName?.name)
    }
    if (this?.data?.empData) {
      // console.log("this?.data?.serviceData", this?.data?.serviceData);
      // console.log("this.data.content.assignTo", this.data.content.assignTo);


    }
    if (this.data.value == "Assign") {
      // this.assignStatusForm.patchValue(this.data.content)
      // let empName = this.empEmpList.find((emp: any) => emp.id === this.data.content.assignedBy)
      // console.log("empName", empName);
      // console.log("this.data.content.assignedBy", this.data.content.assignedBy);

      // this.assignStatusForm?.controls['assignedBy']?.setValue(empName?.name)

      // let assignTo = this.assignStatusForm.controls['assignTo'].value
      // let assignToValue = this.serviceData.find((item: any) => item.id === assignTo)
      // this.assignStatusForm.controls['assignTo'].setValue(assignToValue?.vendorName)
    }
  }

  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
    if (control === 'autoInput2') this.autoInput2.nativeElement.select();
  }

  onOptionSelected(event: MatAutocompleteSelectedEvent, temp: string): void {
    const tempValue = event.option.value;
    console.log("tempValue", tempValue);
    if (temp == 'assignTo') {
      console.log("copyServiceData", this.copyServiceData);
      let serviceFilterData = this.copyServiceData?.find((data: any) => data.id == tempValue)
      console.log("serviceFilterData", serviceFilterData);
      const serviceProvider = serviceFilterData?.vendorName ?? serviceFilterData?.locationName;
      this.assignStatusForm.controls['assignTo'].setValue(serviceProvider)
      this.assignStatusForm.controls['contactPersons'].setValue(serviceFilterData?.contactPerson)
      this.assignStatusForm.controls['mobile'].setValue(serviceFilterData?.primaryContactNumber)
    }
    else if (temp == 'approvalFrom') {
      console.log("copyEmpEmpList", this.copyEmpEmpList);
      let empName = this.copyEmpEmpList?.find((data: any) => data.id == tempValue)
      console.log("empName", empName);
      this.awaitingApprovalForm.controls['approvalFrom'].setValue(empName?.name)
    }
    else if (temp == 'vendor') {
      console.log("vendorData", this.vendorData);
      let vendor = this.copyVendorData?.find((data: any) => data.id == tempValue)
      console.log("vendor", vendor);
      this.awaitingPartForm.controls['vendorName'].setValue(vendor?.vendorName)
    }
    else {
      console.log("copyEmpEmpList", this.copyEmpEmpList);
      let empName = this.copyEmpEmpList?.find((data: any) => data.id == tempValue)
      console.log("empName", empName);
      this.assignStatusForm.controls['assignedBy'].setValue(empName?.name)
    }
  }

  onOptionSelectedBy(event: MatAutocompleteSelectedEvent): void {
    const tempValue = event.option.value;
    console.log("tempValue", tempValue);
    this.assignStatusForm.patchValue({ assignedBy: tempValue });
  }
  // Clear auto-filled logged-in user
  clearClosedBy() {
    this.closedForm.patchValue({ closedBy: null });
    this.filteredClosedByList = [...this.data.empData];
  }
  //   console.log("his.currentUser",userId);
  //   // const user = id ?? this.currentUser;
  //   // let matchEmp: any | undefined;
  //   // if (this.tempEmpList) {
  //   //   matchEmp = this.tempEmpList.find(
  //   //     (tempEmp: any) => tempEmp?.uid === user
  //   //   );
  //   // }
  //   // return matchEmp ? matchEmp.name : null;
  // }

  async getAssignData() {
    const data1 = await this.locationMasterService.getGarageLocationMaster(
      'Garage'
    );
    const data2 = await this.vendorMasterService.getServiceCenterVendorMaster(
      'serviceCenter'
    );
    const tempArray = [...data1, ...data2];
    this.serviceData = tempArray.sort((a: any, b: any) =>
      (a.locationName || a.vendorName)
        .toUpperCase()
        .localeCompare((b.locationName || b.vendorName).toUpperCase())
    );
    // console.log(this.maintenanceData,'maintenance')
    // this.serviceProvider = this.serviceData.filter((x: any) => {
    //   return this.maintenanceData.some((y: any) => y?.faultData?.serviceProvider === x?.id)
    //     ? x
    //     : null;
    // });

    this.serviceProvider = this.serviceData.flatMap((provider: any) => {
      return this.maintenanceData
        .filter(
          (m: any) => m?.faultData?.serviceProvider === provider?.id
        )
        .map((m: any) => ({
          ...provider,
          id: m.id, 
          refId: m.refId,
          maintenanceId: m.id
        }));
    });

 

    console.log("this.serviceProvider", this.serviceProvider);
    this.copyServiceData = JSON.parse(JSON.stringify(this.serviceData));
    // this.assignStatusForm.controls['serviceProvider'].setValue(this.serviceProvider.vendorName || this.serviceProvider.locationName)
    this.cdRef.detectChanges();
  }

  onDropdownClosed() {
    this.isDropdownClosed = true;
  }

  getServiceProvider(issueId: any, flag: any) {
    const item = this.serviceData.find((x: any) => x.id === issueId);
    if (flag === 'title') return (item && item.vendorName) ?? item.locationName;
    else return item && item.vendorName ? 'Service Center' : 'Garage';
  }

  async getPartData() {
    let data = await firstValueFrom(this.partMasterService.getAllPartMaterialMaster());
    const newData = this.data.data ? this.data.data : [];
    if (newData && newData.length)
      data = data.filter(
        (x: any) => !newData.some((y: any) => y.id === x.id)
      );
    this.partData = data;
    this.allPartData = [...data];
  }

  async getVendorData() {
    let data = await firstValueFrom(this.vendorMasterService.getAllVendorMaster("Active"))
    this.vendorData = await data;
    this.copyVendorData = JSON.parse(JSON.stringify(this.vendorData))
    if (this.data.action == 'edit') {
      let filterDataService = this.copyVendorData?.find((item: any) => item?.id === this.data?.content?.vendorName)
      console.log("filterDataService", filterDataService);
      let serviceName = filterDataService?.vendorName ?? '';
      this.awaitingPartForm?.controls['vendorName']?.setValue(serviceName);
    }
  }

  onServiceProviderChange(event: MatSelectChange) {
    console.log('event', event);
    if (event && event.value) {
      const foundElement = this.serviceData.find(
        (element: any) => element.id === event.value
      );
      if (foundElement.locationName) {
        this.assignStatusForm.patchValue({
          mobile: foundElement.primaryContactNumber,
        });
        this.assignStatusForm.patchValue({
          contactPersons: null,
        });
      } else {
        this.assignStatusForm.patchValue({
          mobile: foundElement.primaryContactNumber,
        });
        this.assignStatusForm.patchValue({
          contactPersons: foundElement.contactPerson,
        });
      }
    }
  }

  close(status?: string) {
    this.dialogRef.close(status);
  }

  submitForm(form: any) {
    console.log('form', form);
    // const assignToValue = this.assignStatusForm.controls['assignTo'].value
    if (form.assignTo) {

      const assignToValue = form.assignTo
      let serviceFilterData = this.serviceData.filter((item: any) =>
        item.vendorName === assignToValue || item.locationName === assignToValue
      );
      console.log('assignToValue', serviceFilterData[0]?.id)
      // this.assignStatusForm.controls['assignTo'].setValue(serviceFilterData[0]?.id)
      // this.assignStatusForm.controls['assignTo'].setValue(serviceFilterData[0]?.id)
      form['assignTo'] = serviceFilterData[0]?.id
    }
    if (form.assignedBy) {

      const assignedByValue = form.assignedBy
      let serviceFilterData = this.empEmpList.filter((item: any) =>
        item.name === assignedByValue
      );
      console.log('assignedByValue', serviceFilterData[0]?.id)
      // this.assignStatusForm.controls['assignTo'].setValue(serviceFilterData[0]?.id)
      // this.assignStatusForm.controls['assignTo'].setValue(serviceFilterData[0]?.id)
      form['assignedBy'] = serviceFilterData[0]?.id
    }
    if (form.vendorName) {
      const vendorValue = form.vendorName;
      let vendor = this.copyVendorData?.find((data: any) => data.vendorName == vendorValue)
      form['vendorName'] = vendor?.id
    }

if (form?.approvalFrom) {
  console.log("tempEmpList", this.tempEmpList);
  console.log("approvalFrom", form?.approvalFrom);

  const approvalFrom = form?.approvalFrom
  let serviceFilterData = this.tempEmpList.filter((item: any) =>
    item.name === approvalFrom
  );
  console.log('approvalFrom', serviceFilterData[0]?.id)
  form['approvalFrom'] = serviceFilterData ? serviceFilterData[0]?.id : null;
}

/* 🔧 FIX FOR RESOLVED AGAINST */
/* 🔧 FIX FOR RESOLVED AGAINST */
/* 🔧 FIX FOR RESOLVED AGAINST */
if (form?.against) {

  const maintenance = this.maintenanceData?.find((item: any) =>
    item.id === form.against ||
    item.refId === form.against ||
    (item.refId + ' - ' + (item.faultData?.serviceProviderName || '')).includes(form.against)
  );

if (maintenance) {
  form.against = maintenance.id;   // always maintenance id
}
}

    if (form?.assignedDate) {
      if (moment.isMoment(form.assignedDate)) {
        form.assignedDate = form.assignedDate.toDate();
      }
    }

    if (form?.etcDate) {
      if (moment.isMoment(form.etcDate)) {
        form.etcDate = form.etcDate.toDate();
      }
    }

    if (form?.notes) {
      form.notes = form.notes ? form.notes : null;
    }

    // 🟢 FIX CLOSED BY PROPERLY
    if (this.data.value === 'Closed') {

      console.log("Closed Form Submitted:", form);

      // If closedBy is ID or Name → find the employee
      const emp = this.data.empData.find((x: any) =>
        x.id === form.closedBy || x.name === form.closedBy
      );

      if (emp) {
        this.dialogRef.close({
          ...form,
          closedBy: emp.id,        // send ID
          closedByName: emp.name   // send Name
        });
        return;
      }

      // If no employee found → still close but return empty
      this.dialogRef.close({
        ...form,
        closedByName: ''
      });
      return;
    }




    this.dialogRef.close(form);
  }
}
