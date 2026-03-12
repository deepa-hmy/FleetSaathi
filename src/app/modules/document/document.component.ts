//Common Imports
import { ChangeDetectorRef, Component, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import {
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { ScrollStrategy, ScrollStrategyOptions } from '@angular/cdk/overlay';
import { firstValueFrom, Subject, take, takeUntil } from 'rxjs';
import * as moment from 'moment';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as XLSX from 'xlsx';
//Module Imports
import { DocumentRenewalFormComponent } from './document-renewal-form/document-renewal-form.component';
import { DocumentService } from './document.service';
import { VehicleRegisterService } from '../vehicle-register/vehicle-register.service';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { DocumentSchedule } from 'src/app/shared/interfaces/document-schedule';
import { DocumentRenewalModel } from 'src/app/shared/interfaces/document-renewal-model';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { RolesBasedAuthorization } from 'src/app/shared/interfaces/roles-based-auth';
import { AuthService } from 'src/app/shared/services/auth.service';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { DocumentScheduleService } from '../document-schedule/document-schedule.service';
import { DocumentMasterService } from '../document-master/document-master.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { MatSort } from '@angular/material/sort';
import { MatPaginator } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { EmployeeMasterService } from '../employee-master/employee-master.service';
@Component({
  selector: 'app-document',
  templateUrl: './document.component.html',
  styleUrls: ['./document.component.scss']
})
export class DocumentComponent implements AfterViewInit {
  scrollStrategy: ScrollStrategy;
  accessRoles: RolesBasedAuthorization;
  destroy$: Subject<boolean> = new Subject<boolean>();

  allVehicles: any[] = [];
  tempVehicleList: VehicleMaster[] = [];
  // userVehicles: DocumentData[] = []
  selectedVehicle: any[] = [];

  documentTypes: any[] = [];
  tempDocumentTypes: any[] = [];
  selectedTypes: any[] = [];
  selectedRole: string = 'card';


  allDocumentRenewalData: DocumentRenewalModel[] = [];
  filterDocumentRenewalData: any = [];
  renewalDocumentCardInfo: any = [];
  documentTypeData: any = [];

  allDocumentScheduleData: DocumentSchedule[] = [];
  filterDocumentScheduleData: any = [];
  filterDocumentScheduleDataForExpired: any = [];
  DocumentRenewalData: any = [];
  documentCardInfo: DocumentCardInfo[] = [];
  searchValue: string = '';
  vehicleDocuments: any[] = [];
  driverDocuments: any[] = [];

  // Card Filter
  timePeriodsExpired = ['All', 'Last Week', 'Last Month', 'Last Quater'];
  timePeriodsUpcomingDue = ['All', 'Next Week', 'Next Month', 'Next Quater'];
  timePeriodsCompleted = ['All', 'Last Week', 'Last Month', 'Last Quater'];
  selectedPeriodExpired = 'All';
  selectedPeriodUpcomingDue = 'Next Month';
  selectedPeriodCompleted = 'Last Quater';
  filteredRenewalDocumentsLength: number = 0;
  documentMasterData: import("@angular/fire/firestore").DocumentData[];
  vehicleMake: any[] = [];
  vehicleModel: any[] = [];
  columnFilteringEnabled = false;
  filters: { [key: string]: string[] } = {};
  activeFilters: { column: string; values: string[] }[] = [];
  dataSource = new MatTableDataSource<any>();
  originalData: any[] = [];

  filteredData = [];
  vehicleList: any = [];
  empList: any = [];

  expiredDriverLicences: any[] = [];
  upcomingDriverLicences: any[] = [];
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;

  constructor(
    public dialog: MatDialog,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public createFormDialogRef: MatDialogRef<DocumentRenewalFormComponent>,
    public documentService: DocumentService,
    public vehicleService: VehicleRegisterService,
    private cdRef: ChangeDetectorRef,
    private authService: AuthService,
    private rolesBasedAuthService: RolesBasedAuthService,
    private documentScheduleService: DocumentScheduleService,
    private documentMasterService: DocumentMasterService,
    private backendService: BackendService,
    private employeeMasterService: EmployeeMasterService

  ) {

    this.getAccessRoles();
  }


  async ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
    this.columnConfigs = [
      {
        columnDef: 'vehicleName',
        header: 'Vehicle Name',
        cell: (element: any) => `${element?.vehicleName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'docName',
        header: 'Document Name',
        cell: (element: any) => `${element.docName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'docType',
        header: 'Document Type',
        cell: (element: any) => `${element?.docType}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'validityPeriodToDate',
        header: 'Validity To',
        cell: (element: any) => {
          const validityPeriodToDate: any = element?.validityPeriodToDate instanceof Timestamp ? element?.validityPeriodToDate.toDate() : element?.validityPeriodToDate;
          if (validityPeriodToDate) {
            return this.formatDate(validityPeriodToDate);
          } else return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'validityPeriodFromDate',
        header: 'Validity From',
        cell: (element: any) => {
          const validityPeriodFromDate: any = element?.validityPeriodFromDate instanceof Timestamp ? element?.validityPeriodFromDate.toDate() : element?.validityPeriodFromDate;
          if (validityPeriodFromDate) {
            return this.formatDate(validityPeriodFromDate);
          } else return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'receiptDate',
        header: 'Receipt Date',
        cell: (element: any) => {
          const receiptDate: any = element?.receiptDate instanceof Timestamp ? element?.receiptDate.toDate() : element?.receiptDate;
          if (receiptDate) {
            return this.formatDate(receiptDate);
          } else return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'receiptNumber',
        header: 'Receipt Number',
        cell: (element: any) => `${element.receiptNumber}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'renewalCost',
        header: 'Renewal Cost',
        cell: (element: any) => `${element.renewalCost}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'otherCharges',
        header: 'Other Charges',
        cell: (element: any) => `${element.otherCharges}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'remarks',
        header: 'Remarks',
        cell: (element: any) => `${element.remarks}`,
        sortable: true,
        filterable: true,
        width: '100px',
      }
    ];

    this.documentTypeData = await firstValueFrom(this.documentMasterService.getAllDocumentTypes());

    this.vehicleMake = await firstValueFrom(this.vehicleService.vehicleMakes())
    this.vehicleModel = await firstValueFrom(this.vehicleService.vehicleModels())
    this.scrollStrategy = this.scrollStrategyOptions.noop();

    this.documentMasterData = await firstValueFrom(this.documentService.getAllDocumentMaster())

    // this.backendService.getAllVehicleMasterOfLoggedInUser().subscribe((data) => {
    //   console.log("this.userVehicles", data);
    //   this.userVehicles = data
    // })

    let res = await firstValueFrom(this.documentService.getVehicles().pipe(takeUntil(this.destroy$)))
    res.forEach((item: any) => {
      const makeData = this.vehicleMake.find((make: any) => make.id === item.makeListId);
      item['make'] = makeData ? makeData.value : null;

      const modelData = this.vehicleModel.find((model: any) => model.id === item.modelListId);
      item['model'] = modelData ? modelData.value : null;
    });

    this.allVehicles = res.filter((vehicle: any) =>
      vehicle.ownershipType === 'OWNED'
    );

    console.log("this.allVehicles123", res);

    await this.findVehicle(null);
    await this.findType(null);
    // await this.getTableData(); 
    await firstValueFrom(this.documentService.getDocumentSchedules()) // working
    await this.documentService.docSchedules$.subscribe(async (data: any) => {
      this.allDocumentScheduleData = data
      await this.processData();
      console.log("this.allDocumentScheduleData", this.allDocumentScheduleData);
    })

    await firstValueFrom(this.documentService.getAllDocumentRenewals());
    await this.documentService.documentRenewals$.subscribe((DocumentRenewalInfo) => {

      // this.DocumentRenewalData = [...DocumentRenewalInfo];
      this.DocumentRenewalData = DocumentRenewalInfo;

      DocumentRenewalInfo.forEach((item: any) => {
        const docData = this.documentMasterData.find((doc: any) => doc.id === item.docMasterId);
        item['docName'] = docData ? docData?.['title'] : null;

        const vehicleData = this.allVehicles.find((vehicle: any) => vehicle.id === item.vehicleId);
        item['vehicleName'] = vehicleData ? vehicleData?.numberPlate : null;

        const docTypeData = this.documentTypeData.find((docType: any) => docType.id === item.type);
        item['docType'] = docTypeData ? docTypeData?.value : null;

        item['receiptDate'] = item?.receiptDate instanceof Timestamp ? item?.receiptDate.toDate() : item?.receiptDate;

      })

      let sortedData = DocumentRenewalInfo.sort((a: any, b: any) => b.receiptDate - a.receiptDate);

      console.log("DocumentRenewalData", this.DocumentRenewalData);
      console.log("DocumentRenewalInfo", sortedData);
      this.dataSource.data = sortedData;
      this.originalData = sortedData;
      if (this.paginator) {
        this.paginator.length = this.dataSource.data.length;
        this.paginator.firstPage();
      }
      if (this.DocumentRenewalData) {
        this.processDataRenewal();
        this.processData();
        // this.selectedPeriodCompleted = 'All';
        // this.getFilteredRenewalDocuments('All');
      }
    })

    this.documentTypes = await firstValueFrom(this.documentMasterService.getAllDocumentTypes())
    this.tempDocumentTypes = [...this.documentTypes]
    console.log("documentTypes", this.documentTypes);

    this.loadDriverLicences();

    // this.documentService
    //   .getVehicles()
    //   .pipe(takeUntil(this.destroy$))
    //   .subscribe({
    //     next: res => {

    //       res.forEach((item: any) => {
    //         const makeData = this.vehicleMake.find((make: any) => make.id === item.makeListId);
    //         item['make'] = makeData ? makeData.value : null;

    //         const modelData = this.vehicleModel.find((model: any) => model.id === item.modelListId);
    //         item['model'] = modelData ? modelData.value : null;
    //       });

    //       this.allVehicles = res;
    //       console.log("this.allVehicles123", res);

    //       this.findVehicle(null);
    //       this.findType(null);
    //       this.documentService.getAllDocumentSchedules().subscribe(DocumentScheduleInfo => {
    //         console.log("DocumentScheduleInfo", DocumentScheduleInfo);
    //         this.allDocumentScheduleData = DocumentScheduleInfo;
    //         // this.documentService.getAllDocumentRenewals().subscribe(DocumentRenewalInfo => {
    //         //   this.allDocumentRenewalData = DocumentRenewalInfo;
    //         //   console.log("allDocumentRenewalData", this.allDocumentRenewalData);
    //         this.processData();
    //         // });
    //       });
    //     },
    //   });

    // this.documentService.getAllDocumentRenewals().subscribe(DocumentRenewalInfo => {
    //   this.DocumentRenewalData = [...DocumentRenewalInfo];
    //   console.log("DocumentRenewalData", this.DocumentRenewalData);
    //   this.dataSource.data = DocumentRenewalInfo;
    //   this.originalData = DocumentRenewalInfo;
    //   this.documentMasterService.getAllDocumentTypes().subscribe((data) => {
    //     this.documentTypes = data
    //     this.tempDocumentTypes = data
    //     console.log("documentTypes", data);
    //     // this.storeValueToIdInDocument('type', data, this.DocumentRenewalData, 'documentRenewal')
    //   })

    //   // this.allDocumentRenewalData = DocumentRenewalInfo;
    //   if (this.DocumentRenewalData) {
    //     this.processDataRenewal()
    //   }
    // });
  }
  //=====
  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  async getTableData() {

  }

  columnConfigs: ColumnConfig[] = [];

  displayedColumns: string[] = [];
  defaultColumns: string[] = [
    'vehicleName',
    'docName',
    'docType',
    'receiptNumber',
    'receiptDate',
    'renewalCost',
    'action',
  ];

  loadDriverLicences() {
    console.log("DOCUMENT MASTER DATA:", this.documentMasterData);
    this.employeeMasterService
      .getAllEmployeeMaster('both', 'driver')
      .subscribe((data: any[]) => {
  
        const drivers = data.filter(d => d.type === 'driver' && d.status?.toLowerCase() === 'active');
        const today = new Date();
  
        this.expiredDriverLicences = [];
        this.upcomingDriverLicences = [];
  
        const drivingLicenseDoc = this.documentMasterData
              ?.find(doc => doc['title']?.toLowerCase().includes('license'));
              
        drivers.forEach(driver => {
  
          if (!driver.validTill) return;
  
          const expiryDate =
            driver.validTill instanceof Timestamp
              ? driver.validTill.toDate()
              : new Date(driver.validTill);
              const drivingLicenseDoc = this.documentMasterData
              ?.find(doc => doc['title']?.toLowerCase().includes('license'));
            
            console.log("FOUND DL DOC:", drivingLicenseDoc);
            
            const driverCard = {
              documentTitle: drivingLicenseDoc?.['id'],
              docMasterId: drivingLicenseDoc?.['id'],
              documentType: drivingLicenseDoc?.['type'],
            
              vehicleImg: null,
              driverImg: driver.profileImg,
            
              numberPlate: driver.name,
            
              dueDate: expiryDate,
              cost: 0,
            
              vehicleId: null,
              status: expiryDate < today ? 'EXPIRED' : 'PENDING',
            
              isDriver: true,
            
              licenceNo: driver.licenceNo,
              documentData: driver
            };
  
          if (expiryDate < today) {
            this.expiredDriverLicences.push(driverCard);
          } else {
            this.upcomingDriverLicences.push(driverCard);
          }

  
        });
      this.processData();
        // this.mergeDriverWithDocuments();
      });
  }

  // mergeDriverWithDocuments() {

  //   this.filterDocumentScheduleDataForExpired = [
  //     ...this.filterDocumentScheduleDataForExpired,
  //     ...this.expiredDriverLicences
  //   ];
  
  //   this.filterDocumentScheduleData = [
  //     ...this.filterDocumentScheduleData,
  //     ...this.upcomingDriverLicences
  //   ];
  // }

  restoreDefaultColumns() {
    this.displayedColumns = this.defaultColumns.slice();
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

    console.log('applyFilters activeFilters', activeFilters);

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

  applySearch() {
    console.log("this.activeFilters", this.activeFilters);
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
      this.paginator.length = this.dataSource.data.length;
      this.paginator.firstPage();
  
      // 🔹 also filter card data (vehicles + drivers)
      this.processData();
  
    } else {
      this.dataSource.data = this.originalData;
  
      // 🔹 rebuild cards so License respects empty search
      this.processData();
    }
  }

  async getAccessRoles() {
    try {
      // console.log('Checking role auth for user id:', this.authService.userSubject.getValue()?.uid);
      const data: any = await this.rolesBasedAuthService.getRolesBasedAuthorization(
        this.authService.userSubject.getValue()?.uid as string,
        'Document',
        ''
      );

      // console.log("data",data);


      const flattenedArray = data.reduce((acc: any, obj: any) => {
        const newObj: any = {};
        for (const key in obj) {
          newObj[key] = obj[key] === true;
        }
        return { ...acc, ...newObj };
      }, {});

      console.log("flattenedArray", flattenedArray);


      this.accessRoles = flattenedArray;
    } catch (error) {
      console.log('Error while fetching data:', error);
    }
  }

  exportAsExcel() {
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    XLSX.writeFile(wb, 'ReportIssueEntry.xlsx');
  }

  exportAsPDF() {
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    const json = XLSX.utils.sheet_to_json(ws);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const docDefinition: any = {
      pageSize: 'A4',
      content: [
        { text: 'Report Issue Entry', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };
    pdfMake.createPdf(docDefinition).download('Report Issue Entry' + '.pdf');
  }

  _buildTableBody(data: any[], cols: any[]) {
    const body = [];
    body.push(cols);
    data.forEach(function (row: { [x: string]: { toString: () => any } }) {
      // reg obj doesn't have forEach
      const dataRow: any[] = [];
      cols.forEach(function (column: string | number) {
        dataRow.push(row[column].toString());
      });
      body.push(dataRow);
    });
    return body;
  }

  _table(data: any, cols: any) {
    return {
      table: {
        headerRows: 1,
        body: this._buildTableBody(data, cols),
      },
    };
  }

  openActivityLog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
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
      action: 'ListPage',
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

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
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

  applyFilterOnEnter(event: KeyboardEvent, column: string) {
    console.log("event.key", event.key, column)
    if (event.key === 'Enter') {
      event.preventDefault();
      const value = (event.target as HTMLInputElement).value;
      console.log("value", value)
      console.log("this.filters", this.filters)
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

  openCreateUpdateFormDialog(enterAnimationDuration: string,
    exitAnimationDuration: string, action: string, document?: DocumentCardInfo | RenewalDocumentCardInfo, hasAuthortiyToUpdate: any = null, type: any = null
  ): void {
    if (action == 'create') {
      hasAuthortiyToUpdate = true;
    }
    console.log("hasAuthortiyToUpdate", hasAuthortiyToUpdate);

    console.log("document in parent", document);
    //open document renewal form form dialog
    //if mobile then open router link instead of dialog

    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    // dialogConfig.width = '90vw';
    // dialogConfig.height = '100vh';
    // dialogConfig.maxWidth = '90vw';
    // dialogConfig.maxHeight = '100vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: action,
      moduleType: 'document',
      vehicleId: document?.vehicleId,
      docMasterId: document?.docMasterId,
      documentData: document?.documentData ?? document,
      hasAuthortiyToUpdate: hasAuthortiyToUpdate,
      type: type,
      documents: this.documentMasterData,
      documentTypes: this.documentTypeData,

    };

    const dialogRef = this.dialog.open(
      DocumentRenewalFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      this.cdRef.detectChanges();
      console.log(`DocumentRenewalFormComponent Dialog result: ${result}`);
    });
  }

  openViewFormDialog(enterAnimationDuration: string,
    exitAnimationDuration: string, action: string, document?: any) {
    console.log("document in parent", document);

    const dialogConfig = new MatDialogConfig();
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: action,
      vehicleId: document?.vehicleId,
      docMasterId: document?.docMasterId,
      documentData: document?.documentData ?? document,
      type: null,
      id: document?.documentData?.id ?? document?.id,
      hasAuthortiyToUpdate: null,
      documents: this.documentMasterData,
      documentTypes: this.documentTypeData,

    };

    const dialogRef = this.dialog.open(
      DocumentRenewalFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      this.cdRef.detectChanges();
      console.log(`DocumentRenewalFormComponent Dialog result: ${result}`);
    });
  }

  openEditFormDialog(enterAnimationDuration: string,
    exitAnimationDuration: string, action: string, document?: any, hasAuthortiyToUpdate: any = null, type: any = null) {
    console.log("document in parent", document);

    const dialogConfig = new MatDialogConfig();
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: action,
      vehicleId: document?.vehicleId,
      docMasterId: document?.docMasterId,
      documentData: document?.documentData ?? document,
      type: type,
      id: document?.documentData?.id ?? document?.id,
      hasAuthortiyToUpdate: hasAuthortiyToUpdate,
      documents: this.documentMasterData,
      documentTypes: this.documentTypeData,
    };

    const dialogRef = this.dialog.open(
      DocumentRenewalFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      this.cdRef.detectChanges();
      console.log(`DocumentRenewalFormComponent Dialog result: ${result}`);
    });
  }

  deleteRecord(documentData: any) {
    console.log("document", documentData);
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
        console.log("result", result);

        this.documentService.deleteDocumentRenewal(documentData.documentData.id).then((success: any) => {
          if (success) {
            this.documentService.getDocumentRenewalByVehicleIdAndDocumentMasterIdWithReceiptDate(documentData.vehicleId, documentData.docMasterId, documentData.documentData.receiptDate).subscribe((data => {
              if (data.length > 0) {
                data.sort((a: any, b: any) => {
                  return b.receiptDate - a.receiptDate;
                });
                let previousReceiptData = data?.[0]
                console.log("sort previousReceiptData", previousReceiptData);
                this.documentService.getDocumentScheduleByVehicleIdAndDocumentMasterId(previousReceiptData?.vehicleId, previousReceiptData?.docMasterId).pipe(take(1)).subscribe(async (data: any) => {
                  let formValueData = data?.[0];
                  // Update the dataArray with new values
                  // const updatedDataArray = data.map(item => ({
                  //   ...item,
                  //   lastRenewal: previousReceiptData.validityPeriodFromDate,
                  //   nextRenewal: previousReceiptData.validityPeriodToDate
                  // }));

                  // const formValueData = updatedDataArray.reduce((accumulator: any, currentObject: any) => {
                  //   return { ...accumulator, ...currentObject };
                  // }, {});

                  formValueData['lastRenewed'] = previousReceiptData.validityPeriodFromDate;
                  formValueData['nextRenewal'] = previousReceiptData.validityPeriodToDate;

                  console.log('formValueData final Data', formValueData);

                  try {
                    const checkUpdate = await this.documentService.updateDocumentScheduleByVehicleIdAndDocumentMasterId(formValueData.id, formValueData);
                    console.log("checkUpdate--", checkUpdate);

                    // Assuming resetForm doesn't cause re-subscription
                  } catch (error) {
                    console.error("Update failed", error);
                  }

                })

              }
              else {
                console.log("documentData.id", documentData.documentData.id);
                this.documentService.deleteDocumentSchedule(documentData).then((sucess: any) => {
                  // this.documentScheduleService.deleteDocumentSchedule(documentData.docMasterId)
                  console.log(success)
                })
              }

            }))

          }
        })




      }
    });
  }

  // getFilteredDocuments(documentCardInfo: DocumentCardInfo[], documentListtype: string, selectedPeriod: string) {
  //   // console.log("documentCardInfo",documentCardInfo);
  //   // console.log("documentListtype",documentListtype);
  //   // console.log("selectedPeriod",selectedPeriod);

  //   let periodStart = moment().format('YYYY-MM-DD');
  //   if (documentListtype === 'EXPIRED') {
  //     switch (selectedPeriod) {
  //       case 'All':
  //         return documentCardInfo.filter(x => moment(x.dueDate).add(1, 'days').isSameOrBefore(moment().format('YYYY-MM-DD')))
  //           .sort((a, b) => {
  //             if (moment(a.dueDate).isAfter(b.dueDate)) {
  //               return 1;
  //             }
  //             if (moment(a.dueDate).isBefore(b.dueDate)) {
  //               return -1;
  //             }
  //             return 0;
  //           });
  //         break;
  //       case 'Last Week':
  //         periodStart = moment().subtract(1, 'week').format('YYYY-MM-DD');
  //         break;
  //       case 'Last Month':
  //         periodStart = moment().subtract(1, 'month').format('YYYY-MM-DD');
  //         break;
  //       case 'Last Quater':
  //         periodStart = moment().subtract(3, 'months').format('YYYY-MM-DD');
  //         break;
  //       default:
  //         periodStart = moment().subtract(1, 'month').format('YYYY-MM-DD');
  //     }
  //     return documentCardInfo.filter(x => moment(x.dueDate).isSameOrBefore(moment().format('YYYY-MM-DD'))
  //       && moment(x.dueDate).isSameOrAfter(periodStart))
  //       .sort((a, b) => {
  //         if (moment(a.dueDate).isAfter(b.dueDate)) {
  //           return 1;
  //         }
  //         if (moment(a.dueDate).isBefore(b.dueDate)) {
  //           return -1;
  //         }
  //         return 0;
  //       });
  //   }
  //   else {
  //     // Define period end based on selectedPeriod    
  //     switch (selectedPeriod) {
  //       case 'Next Week':
  //         periodStart = moment().add(1, 'week').endOf('week').format('YYYY-MM-DD');
  //         break;
  //       case 'Next Month':
  //         periodStart = moment().add(1, 'month').endOf('month').format('YYYY-MM-DD');
  //         break;
  //       case 'Next Quarter':
  //         periodStart = moment().add(3, 'months').endOf('month').format('YYYY-MM-DD');
  //         break;
  //       default:
  //         periodStart = moment().add(1, 'month').endOf('month').format('YYYY-MM-DD');
  //     }

  //     // Filter data from current date to periodStart
  //     const filteredData = documentCardInfo.filter(x =>
  //       moment(x.dueDate).isSameOrAfter(moment().startOf('day'), 'day') && // From today onwards
  //       moment(x.dueDate).isSameOrBefore(periodStart, 'day') // Up to the period end
  //     ).sort((a, b) => moment(a.dueDate).diff(moment(b.dueDate))); // Sort by dueDate (ascending)

  //     // console.log("Filtered Data:", filteredData);
  //     return filteredData;
  //   }

  //   //  else {
  //   //   switch (selectedPeriod) {
  //   //     case 'Next Week':
  //   //       periodStart = moment().add(1, 'week').format('YYYY-MM-DD');
  //   //       break;
  //   //     case 'Next Month':
  //   //       periodStart = moment().add(1, 'month').format('YYYY-MM-DD');
  //   //       break;
  //   //     case 'Next Quater':
  //   //       periodStart = moment().add(3, 'months').format('YYYY-MM-DD');
  //   //       break;
  //   //     default:
  //   //       periodStart = moment().add(1, 'month').format('YYYY-MM-DD');
  //   //   }
  //   //   let filteredData = documentCardInfo.filter(x => moment(x.dueDate).isSameOrAfter(moment().format('YYYY-MM-DD'))
  //   //     && moment(x.dueDate).isSameOrBefore(periodStart))
  //   //     .sort((a, b) => {
  //   //       if (moment(a.dueDate).isAfter(b.dueDate)) {
  //   //         return 1;
  //   //       }
  //   //       if (moment(a.dueDate).isBefore(b.dueDate)) {
  //   //         return -1;
  //   //       }
  //   //       return 0;
  //   //     });
  //   //     console.log("filteredData",filteredData);
  //   //     return filteredData;
  //   // }
  // }

  //'docName' vehicleName docType receiptDate
  filterDocument() {
    if (this.searchValue && this.searchValue.trim() !== '') {
      const search = this.searchValue.toLowerCase();

      this.dataSource.data = this.originalData.filter(item =>
        (item?.docName?.toLowerCase().includes(search)) ||
        (item?.receiptNumber?.toLowerCase().includes(search)) ||
        (item.renewalCost?.toString().toLowerCase().includes(search)) ||
        (item?.vehicleName?.toLowerCase().includes(search)) ||
        (item?.docType?.toLowerCase().includes(search)) ||
        (new Date(item?.receiptDate)?.toLocaleDateString()?.toLowerCase().includes(search))
      );
    } else {
      // If search is empty, reset to original data
      this.dataSource.data = [...this.originalData];
    }
  }


  getFilteredDocuments(selectedPeriod: string, documentListtype: string) {
    console.log("this.documentCardInfo", this.documentCardInfo);
    console.log("selectedPeriod", selectedPeriod);

    const currentDate = new Date();
    const futureDate = new Date();
    const pastDate = new Date();

    if (documentListtype === 'PENDING') {

      // Determine the periodStart based on the selected period
      switch (selectedPeriod) {
        case 'All':
          this.filterDocumentScheduleData = this.documentCardInfo
            .filter((x: any) => {
              const due = x?.dueDate instanceof Timestamp ? x?.dueDate?.toDate() : x?.dueDate;
              const dueOnly = new Date(due?.setHours(0, 0, 0, 0));
              const today = new Date(currentDate?.setHours(0, 0, 0, 0));
              return dueOnly && dueOnly >= today;
            })
            .sort((a: any, b: any) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
          return;

        case 'Next Week':
          futureDate.setDate(currentDate.getDate() + 7);
          break;
        case 'Next Month':
          futureDate.setDate(currentDate.getDate() + 30);
          break;
        case 'Next Quater':
          futureDate.setDate(currentDate.getDate() + 90);
          break;
      }


      this.filterDocumentScheduleData = this.documentCardInfo.filter((x: any) => {
        const nextRenewal = x?.dueDate instanceof Timestamp ? x?.dueDate?.toDate() : x?.dueDate;
        const nextRenewalOnly = new Date(nextRenewal?.setHours(0, 0, 0, 0));
        const currentDateOnly = new Date(currentDate?.setHours(0, 0, 0, 0));
        console.log("currentDateOnly", currentDateOnly)
        console.log("futureDate", futureDate)
        return nextRenewalOnly && nextRenewalOnly >= currentDateOnly && nextRenewal <= futureDate;
      })
        .sort((a: any, b: any) => {
          const dateA = a.dueDate instanceof Timestamp ? a?.dueDate?.toDate() : a?.dueDate;
          const dateB = b.dueDate instanceof Timestamp ? b?.dueDate?.toDate() : b?.dueDate;
          if (dateA < dateB) return -1;
          if (dateA > dateB) return 1;
          return 0;
        });

      console.log("filterDocumentScheduleData", this.filterDocumentScheduleData);
      this.filteredRenewalDocumentsLength =
        this.filterDocumentRenewalData?.length || 0;
      return this.filterDocumentScheduleData;
    }

    else {
      switch (selectedPeriod) {
        case 'Last Week':
          pastDate.setDate(currentDate.getDate() - 7);
          break;
        case 'Last Month':
          pastDate.setDate(currentDate.getDate() - 30);
          break;
        case 'Last Quater':
          pastDate.setDate(currentDate.getDate() - 90);
          break;
        default:
          this.filterDocumentScheduleDataForExpired = this.documentCardInfo.filter((x: any) => {
            const nextRenewal = x?.dueDate instanceof Timestamp ? x?.dueDate?.toDate() : x?.dueDate;
            const nextRenewalOnly = new Date(nextRenewal?.setHours(0, 0, 0, 0));
            const currentDateOnly = new Date(currentDate?.setHours(0, 0, 0, 0));
            return nextRenewalOnly && nextRenewalOnly <= currentDateOnly;
          }).sort((a: any, b: any) => {
            const dateA = a.dueDate instanceof Timestamp ? a?.dueDate?.toDate() : a?.dueDate;
            const dateB = b.dueDate instanceof Timestamp ? b?.dueDate?.toDate() : b?.dueDate;
            // Sort by dueDate in ascending order
            if (dateA < dateB) return -1;
            if (dateA > dateB) return 1;
            return 0;
          });
          this.filteredRenewalDocumentsLength =
            this.filterDocumentRenewalData?.length || 0;
          return;
        // pastDate.setDate(currentDate.getDate() - 30);
      }

      console.log("pastDate", pastDate)
      console.log("currentDate", currentDate)

      this.filterDocumentScheduleDataForExpired = this.documentCardInfo.filter((x: any) => {
        const nextRenewal = x?.dueDate instanceof Timestamp ? x?.dueDate?.toDate() : x?.dueDate;
        const nextRenewalOnly = new Date(nextRenewal?.setHours(0, 0, 0, 0));
        const currentDateOnly = new Date(currentDate?.setHours(0, 0, 0, 0));
        console.log("currentDateOnly", currentDateOnly)
        console.log("currentDate", currentDate)
        return nextRenewalOnly && nextRenewalOnly <= currentDateOnly && nextRenewal >= pastDate;
      }).sort((a: any, b: any) => {
        const dateA = a.dueDate instanceof Timestamp ? a?.dueDate?.toDate() : a?.dueDate;
        const dateB = b.dueDate instanceof Timestamp ? b?.dueDate?.toDate() : b?.dueDate;
        if (dateA < dateB) return -1;
        if (dateA > dateB) return 1;
        return 0;
      });

      console.log("filterDocumentScheduleDataForExpired", this.filterDocumentScheduleDataForExpired);
      this.filteredRenewalDocumentsLength =
        this.filterDocumentRenewalData?.length || 0;
      return this.filterDocumentScheduleDataForExpired;
    }


    // if (documentListtype === 'PENDING') {
    //   let periodStart: Date;
    //   let periodEnd: Date;

    //   // Determine the periodStart and periodEnd based on the selected period
    //   switch (selectedPeriod) {
    //     case 'Next Week':
    //       // Get next Monday (start of next week)
    //       periodStart = new Date(currentDate);
    //       periodStart.setDate(currentDate.getDate() + (7 - currentDate.getDay()) + 1); // Next Monday
    //       periodStart.setHours(0, 0, 0, 0);

    //       // Get the following Sunday (end of next week)
    //       periodEnd = new Date(periodStart);
    //       periodEnd.setDate(periodStart.getDate() + 6); // Next Sunday
    //       periodEnd.setHours(23, 59, 59, 999);
    //       break;

    //     case 'Next Month':
    //       // Start of next month
    //       periodStart = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
    //       periodStart.setHours(0, 0, 0, 0);

    //       // End of next month
    //       periodEnd = new Date(periodStart.getFullYear(), periodStart.getMonth() + 1, 0);
    //       periodEnd.setHours(23, 59, 59, 999);
    //       break;

    //     case 'Next Quarter':
    //       const currentMonth = currentDate.getMonth();
    //       const nextQuarterStartMonth = Math.floor(currentMonth / 3) * 3 + 3; // Next quarter start month
    //       const nextQuarterYear = nextQuarterStartMonth >= 12 ? currentDate.getFullYear() + 1 : currentDate.getFullYear();

    //       // Start of next quarter
    //       periodStart = new Date(nextQuarterYear, nextQuarterStartMonth, 1);
    //       periodStart.setHours(0, 0, 0, 0);

    //       // End of next quarter
    //       periodEnd = new Date(nextQuarterYear, nextQuarterStartMonth + 3, 0);
    //       periodEnd.setHours(23, 59, 59, 999);
    //       break;

    //     default:
    //       // Default to next month
    //       periodStart = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
    //       periodStart.setHours(0, 0, 0, 0);
    //       periodEnd = new Date(periodStart.getFullYear(), periodStart.getMonth() + 1, 0);
    //       periodEnd.setHours(23, 59, 59, 999);
    //   }

    //   this.filterDocumentScheduleData = this.documentCardInfo.filter((x: any) => {
    //     const nextRenewal = x?.dueDate instanceof Timestamp ? x?.dueDate?.toDate() : x?.dueDate;
    //     const nextRenewalOnly = new Date(nextRenewal?.setHours(0, 0, 0, 0));

    //     return nextRenewalOnly && nextRenewalOnly >= periodStart && nextRenewalOnly <= periodEnd;
    //   })
    //     .sort((a: any, b: any) => {
    //       const dateA = a.dueDate instanceof Timestamp ? a?.dueDate?.toDate() : a?.dueDate;
    //       const dateB = b.dueDate instanceof Timestamp ? b?.dueDate?.toDate() : b?.dueDate;
    //       return dateA - dateB; // Sort in ascending order
    //     });

    //   console.log("filterDocumentScheduleData", this.filterDocumentScheduleData);
    //   this.filteredRenewalDocumentsLength = this.filterDocumentScheduleData.length;
    //   return this.filterDocumentScheduleData;
    // }

    // else {
    //   let pastDate: Date;
    //   let periodEnd: Date;

    //   switch (selectedPeriod) {
    //     case 'Last Week':
    //       // Get the Monday of last week
    //       pastDate = new Date(currentDate);
    //       pastDate.setDate(currentDate.getDate() - (currentDate.getDay() || 7) - 6); // Last week's Monday
    //       pastDate.setHours(0, 0, 0, 0);

    //       // Get the Sunday of last week
    //       periodEnd = new Date(pastDate);
    //       periodEnd.setDate(pastDate.getDate() + 6); // Last week's Sunday
    //       periodEnd.setHours(23, 59, 59, 999);
    //       break;

    //     case 'Last Month':
    //       // Start of last month
    //       pastDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
    //       pastDate.setHours(0, 0, 0, 0);

    //       // End of last month
    //       periodEnd = new Date(currentDate.getFullYear(), currentDate.getMonth(), 0);
    //       periodEnd.setHours(23, 59, 59, 999);
    //       break;

    //     case 'Last Quarter':
    //       const currentMonth = currentDate.getMonth();
    //       const lastQuarterStartMonth = Math.floor((currentMonth - 3) / 3) * 3; // Last quarter start month
    //       const lastQuarterYear = lastQuarterStartMonth < 0 ? currentDate.getFullYear() - 1 : currentDate.getFullYear();

    //       // Start of last quarter
    //       pastDate = new Date(lastQuarterYear, lastQuarterStartMonth + 3, 1);
    //       pastDate.setHours(0, 0, 0, 0);

    //       // End of last quarter
    //       periodEnd = new Date(lastQuarterYear, lastQuarterStartMonth + 6, 0);
    //       periodEnd.setHours(23, 59, 59, 999);
    //       break;

    //     default:
    //       // Default case: expired documents (before today)
    //       this.filterDocumentScheduleDataForExpired = this.documentCardInfo.filter((x: any) => {
    //         const nextRenewal = x?.dueDate instanceof Timestamp ? x?.dueDate?.toDate() : x?.dueDate;
    //         const nextRenewalOnly = new Date(nextRenewal?.setHours(0, 0, 0, 0));
    //         const currentDateOnly = new Date(currentDate?.setHours(0, 0, 0, 0));
    //         return nextRenewalOnly && nextRenewalOnly < currentDateOnly;
    //       });

    //       this.filteredRenewalDocumentsLength = this.filterDocumentScheduleDataForExpired.length;
    //       return;
    //   }

    //   // Filter for expired documents in the selected period
    //   this.filterDocumentScheduleDataForExpired = this.documentCardInfo.filter((x: any) => {
    //     const nextRenewal = x?.dueDate instanceof Timestamp ? x?.dueDate?.toDate() : x?.dueDate;
    //     const nextRenewalOnly = new Date(nextRenewal?.setHours(0, 0, 0, 0));
    //     return nextRenewalOnly && nextRenewalOnly >= pastDate && nextRenewalOnly <= periodEnd;
    //   })
    //     .sort((a: any, b: any) => {
    //       const dateA = a.dueDate instanceof Timestamp ? a?.dueDate?.toDate() : a?.dueDate;
    //       const dateB = b.dueDate instanceof Timestamp ? b?.dueDate?.toDate() : b?.dueDate;
    //       return dateB - dateA; // Sort in descending order
    //     });

    //   console.log("filterDocumentScheduleDataForExpired", this.filterDocumentScheduleDataForExpired);
    //   this.filteredRenewalDocumentsLength = this.filterDocumentScheduleDataForExpired.length;
    //   return this.filterDocumentScheduleDataForExpired;
    // }




  }





  // switch (selectedPeriod) {
  //   case 'Last Week':
  //     // Get the Monday of last week
  //     pastDate = new Date(currentDate);
  //     pastDate.setDate(currentDate.getDate() - (currentDate.getDay() || 7) - 6); // Last week's Monday
  //     pastDate.setHours(0, 0, 0, 0);

  //     // Get the Sunday of last week
  //     periodEnd = new Date(pastDate);
  //     periodEnd.setDate(pastDate.getDate() + 6); // Last week's Sunday
  //     periodEnd.setHours(23, 59, 59, 999);
  //     break;

  //   case 'Last Month':
  //   default:
  //     // Default to last month if selectedPeriod is invalid
  //     pastDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
  //     pastDate.setHours(0, 0, 0, 0);

  //     periodEnd = new Date(currentDate.getFullYear(), currentDate.getMonth(), 0);
  //     periodEnd.setHours(23, 59, 59, 999);
  //     break;

  //   case 'Last Quarter':
  //     const currentMonth = currentDate.getMonth();
  //     const lastQuarterStartMonth = Math.floor((currentMonth - 3) / 3) * 3; // Corrected quarter start month
  //     const lastQuarterYear = lastQuarterStartMonth < 0 ? currentDate.getFullYear() - 1 : currentDate.getFullYear();

  //     // Start of last quarter
  //     pastDate = new Date(lastQuarterYear, lastQuarterStartMonth, 1);
  //     pastDate.setHours(0, 0, 0, 0);

  //     // End of last quarter
  //     periodEnd = new Date(lastQuarterYear, lastQuarterStartMonth + 3, 0);
  //     periodEnd.setHours(23, 59, 59, 999);
  //     break;
  // }


  // getFilteredRenewalDocuments(selectedPeriod: string) {
  //   console.log("renewalDocumentCardInfo", this.renewalDocumentCardInfo);
  //   console.log("selectedPeriod", selectedPeriod);

  //   if (this.renewalDocumentCardInfo) {
  //     const currentDate = new Date();
  //     let pastDate = new Date();


  //     switch (selectedPeriod) {
  //       case 'Last Week':
  //         pastDate.setDate(currentDate.getDate() - 7);
  //         break;
  //       case 'Last Month':
  //         pastDate.setDate(currentDate.getDate() - 30);
  //         break;
  //       case 'Last Quarter':
  //         pastDate.setDate(currentDate.getDate() - 90);
  //         break;
  //       default:
  //         this.filterDocumentScheduleDataForExpired = this.documentCardInfo.filter((x: any) => {
  //           const nextRenewal = x?.dueDate instanceof Timestamp ? x?.dueDate?.toDate() : x?.dueDate;
  //           const nextRenewalOnly = new Date(nextRenewal?.setHours(0, 0, 0, 0));
  //           const currentDateOnly = new Date(currentDate?.setHours(0, 0, 0, 0));
  //           return nextRenewalOnly && nextRenewalOnly <= currentDateOnly;
  //         })
  //         this.filteredRenewalDocumentsLength = this.filterDocumentRenewalData.length;
  //         return;
  //       // pastDate.setDate(currentDate.getDate() - 30);
  //     }

  //     // Filter documents within the date range
  //     this.filterDocumentRenewalData = this.renewalDocumentCardInfo.filter((x: any) => {
  //       const receiptDate = x?.receiptDate instanceof Timestamp ? x?.receiptDate.toDate() : x?.receiptDate;
  //       const receiptDateOnly = new Date(receiptDate);
  //       receiptDateOnly.setHours(0, 0, 0, 0); // Normalize time for accurate comparison

  //       return receiptDateOnly && receiptDateOnly >= pastDate && receiptDateOnly <= currentDate;
  //     })
  //     .sort((a: any, b: any) => {
  //       const dateA = a.receiptDate instanceof Timestamp ? a?.receiptDate.toDate() : a?.receiptDate;
  //       const dateB = b.receiptDate instanceof Timestamp ? b?.receiptDate.toDate() : b?.receiptDate;
  //       return dateB - dateA; // Sort in descending order
  //     });

  //     // Update length
  //     console.log("filterDocumentRenewalData", this.filterDocumentRenewalData);
  //     this.filteredRenewalDocumentsLength = this.filterDocumentRenewalData.length;
  //   }
  // }



  getFilteredRenewalDocuments(selectedPeriod: string) {
    console.log("renewalDocumentCardInfo", this.renewalDocumentCardInfo);
    console.log("selectedPeriod", selectedPeriod);

    if (this.DocumentRenewalData && this.DocumentRenewalData.length > 0) {
      const currentDate = new Date();
      let pastDate = new Date();

      switch (selectedPeriod) {
        case 'All':
          console.log('✅ USING DocumentRenewalData FOR ALL');

          this.filterDocumentRenewalData = this.DocumentRenewalData.map((item: any) => {
            const vehicleInfo = this.allVehicles.find(v => v.id === item.vehicleId);

            return {
              documentTitle: item.docMasterId,
              docMasterId: item.docMasterId,
              documentType: item.type,
              numberPlate: vehicleInfo?.numberPlate,
              vehicleImg: vehicleInfo?.vehicleImg,
              receiptDate: item.receiptDate instanceof Timestamp
                ? item.receiptDate.toDate()
                : item.receiptDate,
              cost: item.otherCharges
                ? item.renewalCost + item.otherCharges
                : item.renewalCost,
              vehicleId: item.vehicleId,
              documentData: item
            };
          }).sort((a: any, b: any) =>
            new Date(b.receiptDate).getTime() - new Date(a.receiptDate).getTime()
          );

          this.filteredRenewalDocumentsLength =
            this.filterDocumentRenewalData?.length || 0;
          this.cdRef.detectChanges();
          console.log(
            'COMPLETED ALL COUNT:',
            this.filteredRenewalDocumentsLength
          );

          return;



        case 'Last Week':
          pastDate.setDate(currentDate.getDate() - 7);
          break;
        case 'Last Month':
          pastDate.setDate(currentDate.getDate() - 30);
          break;
        case 'Last Quater':
          pastDate.setDate(currentDate.getDate() - 90);
          break;
      }

      // Normalize dates (set time to beginning of the day)
      pastDate.setHours(0, 0, 0, 0);
      currentDate.setHours(23, 59, 59, 999); // Set to end of the day

      console.log("pastDate", pastDate)
      console.log("currentDate", currentDate)
      this.filterDocumentRenewalData = this.DocumentRenewalData
        .map((item: any) => {
          const vehicleInfo = this.allVehicles.find(v => v.id === item.vehicleId);

          return {
            documentTitle: item.docMasterId,
            docMasterId: item.docMasterId,
            documentType: item.type,
            numberPlate: vehicleInfo?.numberPlate,
            vehicleImg: vehicleInfo?.vehicleImg,
            receiptDate: item.receiptDate instanceof Timestamp
              ? item.receiptDate.toDate()
              : item.receiptDate,
            cost: item.otherCharges
              ? item.renewalCost + item.otherCharges
              : item.renewalCost,
            vehicleId: item.vehicleId,
            documentData: item
          };
        })
        .filter((x: any) => {
          const receiptDateOnly = new Date(x.receiptDate);
          receiptDateOnly.setHours(0, 0, 0, 0);
          return receiptDateOnly >= pastDate && receiptDateOnly <= currentDate;
        })
        .sort((a: any, b: any) =>
          new Date(b.receiptDate).getTime() - new Date(a.receiptDate).getTime()
        );
      // Update length
      console.log("Filtered Data:", this.filterDocumentRenewalData);
      this.filteredRenewalDocumentsLength =
        this.filterDocumentRenewalData?.length || 0;
    }
  }




  // filterDocumentsByPeriod(listType: string) {
  //   switch (listType) {
  //     case 'expired':
  //       this.getFilteredDocuments(this.documentCardInfo, 'EXPIRED', this.selectedPeriodExpired);
  //       break;
  //     case 'upcomingDue':
  //       this.getFilteredDocuments(this.documentCardInfo, 'PENDING', this.selectedPeriodUpcomingDue);
  //       break;
  //     case 'completed':
  //       this.getFilteredRenewalDocuments(this.renewalDocumentCardInfo, this.selectedPeriodCompleted);
  //        break;
  //   }
  // }

  getTimestampToDate(timestamp: Timestamp | Date): Date {
    if (timestamp instanceof Timestamp) {
      return timestamp?.toDate();  // Convert Timestamp to Date
    } else if (timestamp instanceof Date) {
      return timestamp;  // Already a Date object
    } else {
      // Handle cases where timestamp might be null or undefined
      return timestamp;  // Return current date or handle as needed
    }
  }

  truncateTitle(title: string, maxLength: number = 19) {
    let docMaster = this.documentMasterData?.filter(data => data['id'] == title)
    let titleValue = docMaster[0]?.['title']
    return titleValue?.length > maxLength ? titleValue?.substring(0, maxLength)?.toUpperCase() + '...' : titleValue?.toUpperCase();
    // return titleValue?.length > maxLength ? titleValue?.substring(0, maxLength)?.toUpperCase() + '...' : title;
    // return titleValue
  }

  getTitleName(title: string) {
    let docMaster = this.documentMasterData?.filter(data => data['id'] == title)
    let titleValue = docMaster[0]?.['title']
    return titleValue;
  }

  // truncateTitle(title: string, callback: (truncatedTitle: string) => void, maxLength: number = 19): void {
  //   console.log("title", title);
  //   this.documentMasterService.getDocumentMaster(title).then(docMaster => {
  //     console.log("docMaster", docMaster);
  //     let titleValue = docMaster?.['title'] || title;
  //     const truncated = titleValue.length > maxLength ? titleValue.substring(0, maxLength) + '...' : titleValue;
  //     callback(truncated); // Call the callback with the truncated title
  //   }).catch(error => {
  //     console.error("Error fetching title:", error);
  //     callback('Error loading title'); // Handle error if needed
  //   });
  // }

  processData() {
    console.log("selectedVehicles1", this.selectedVehicle);
    console.log("selectedTypes1", this.selectedTypes);

    let data = this.allDocumentScheduleData;
    // let data = this.allDocumentScheduleData.filter(document =>
    //   this.userVehicles.some(vehicle => vehicle['id'] === document.vehicleId)
    // );
    // let renewalData = this.allDocumentRenewalData;
    // console.log("allDocumentScheduleData123",data);
    // console.log("allDocumentRenewalData",renewalData);

    this.documentCardInfo = [];

    data.forEach((data: any) => {
      const vehicleInfo: any = this.allVehicles.find((x: { id: any; }) => x.id == data.vehicleId);
      console.log("vehicleInfo", vehicleInfo, data.vehicleId);
      // console.log("data.vehicleId != null && data.docMasterId != null",data.vehicleId != null && data.docMasterId != null);
      if (vehicleInfo) {
        if (data.vehicleId != null && data.docMasterId != null) {
          console.log("on condition");
          this.documentCardInfo.push({
            // documentTitle: data.title,
            documentTitle: data.docMasterId,
            documentType: data.type,
            vehicleImg: vehicleInfo.vehicleImg,
            numberPlate: vehicleInfo.numberPlate,
            dueDate: data.nextRenewal?.toDate(),
            cost: data.renewalCost != null ? data.renewalCost : 0,
            docMasterId: data.docMasterId,
            vehicleId: data.vehicleId,
            status: data.status,
            documentData: data
          });
        }
      }
      console.log("this.documentCardInfo", this.documentCardInfo);

    });

    // console.log("this.renewalData",renewalData);
    // console.log("this.allVehicles",this.allVehicles);
    // renewalData.forEach((renewalData: any) => {
    //   const vehicleInfo: any = this.allVehicles.find((x: { id: any; }) => x.id == renewalData.vehicleId);
    //   console.log("vehicleInfo", vehicleInfo);
    //   if (vehicleInfo) {
    //     if (renewalData.vehicleId != null && renewalData.docMasterId !== null) {
    //       let scheduleData: any = data.filter(x => x.vehicleId == renewalData.vehicleId && x.docMasterId == renewalData.docMasterId);
    //       this.renewalDocumentCardInfo.push({
    //         documentTitle: renewalData.title,
    //         documentType: renewalData.type,
    //         vehicleImg: vehicleInfo.vehicleImg,
    //         numberPlate: vehicleInfo.numberPlate,
    //         dueDate: scheduleData[0]?.nextRenewal?.toDate(),
    //         receiptDate: renewalData?.receiptDate?.toDate(),
    //         cost: renewalData.otherCharges != null ? renewalData.renewalCost + renewalData.otherCharges : renewalData.renewalCost,
    //         docMasterId: renewalData.docMasterId,
    //         vehicleId: renewalData.vehicleId,
    //         documentData: renewalData
    //       });
    //     }
    //   }
    // });

    // filter by vehicle
    if (this.selectedVehicle && this.selectedVehicle.length > 0) {
      this.documentCardInfo = this.documentCardInfo.filter(
        document => this.selectedVehicle.includes(document.vehicleId)
      );
      this.renewalDocumentCardInfo = this.renewalDocumentCardInfo.filter(
        (document: any) => this.selectedVehicle.includes(document.vehicleId)
      );
    }

    // filter by type
    if (this.selectedTypes && this.selectedTypes.length > 0) {
      // this.documentCardInfo = this.documentCardInfo.filter(
      //   // const type = this.documentTypes.find((x) => x.id ===)
      // document => this.selectedTypes.includes(document.documentType)
      // );

      this.documentCardInfo = this.documentCardInfo.filter(document => {
        // Find the document type object that matches the documentType ID
        const matchedType = this.documentTypes.find(type => type.id === document.documentType);

        // Check if the found type's value exists in selectedTypes
        return matchedType && this.selectedTypes.includes(matchedType.value);
      });

      this.renewalDocumentCardInfo = this.renewalDocumentCardInfo.filter(

        (document: any) => this.selectedTypes.includes(document.documentType)
      );
    }

    // filter by search bar
    if (this.searchValue) {
      this.documentCardInfo = this.documentCardInfo.filter(x =>
        this.getIdToValue("title", x?.documentTitle)?.toLowerCase().includes(this.searchValue.toLowerCase()) ||
        x.documentType.toLowerCase().includes(this.searchValue.toLowerCase()) ||
        x.cost == Number(this?.searchValue) ||
        x.numberPlate.toLowerCase().includes(this.searchValue.toLowerCase()));

      // this.renewalDocumentCardInfo = this.renewalDocumentCardInfo.filter((x: any) =>
      //   x.documentTitle.toLowerCase().includes(this.searchValue.toLowerCase()) ||
      //   x.documentType.toLowerCase().includes(this.searchValue.toLowerCase()) ||
      //   x.numberPlate.toLowerCase().includes(this.searchValue.toLowerCase()));
    }
    // Combine vehicles + drivers temporarily
      const combinedDocuments = [
        ...this.documentCardInfo,
        ...this.expiredDriverLicences,
        ...this.upcomingDriverLicences
      ];

      // Use combined list for filtering
      this.documentCardInfo = combinedDocuments;

      // Apply filters
      this.getFilteredDocuments(this.selectedPeriodUpcomingDue, 'PENDING');
      this.getFilteredDocuments(this.selectedPeriodExpired, 'EXPIRED');
  }

  processDataRenewal() {
    console.log(
      'TOTAL COMPLETED DOCS (DocumentRenewalData):',
      this.DocumentRenewalData?.length,
      this.DocumentRenewalData
    );
    console.log("processDataRenewal", this.DocumentRenewalData);
    console.log("selectedVehicles2", this.selectedVehicle);
    let data = this.DocumentRenewalData;
    this.renewalDocumentCardInfo = [];

    // let data = this.DocumentRenewalData.filter((document: { vehicleId: any; }) =>
    //   this.userVehicles.some(vehicle => vehicle['id'] === document.vehicleId)
    // );
    // console.log("allDocumentScheduleData",data);
    // console.log("allDocumentRenewalData",renewalData);


    // console.log("this.renewalData",renewalData);
    // console.log("this.allVehicles",this.allVehicles);
    data.forEach((renewalData: any) => {
      const vehicleInfo: any = this.allVehicles.find((x: { id: any; }) => x.id == renewalData.vehicleId);
      // console.log("vehicleInfo", vehicleInfo);
      if (vehicleInfo) {
        if (renewalData.vehicleId != null && renewalData.docMasterId !== null) {
          let scheduleData: any = data.filter((x: any) => x.vehicleId == renewalData.vehicleId && x.docMasterId == renewalData.docMasterId);
          this.renewalDocumentCardInfo.push({
            documentTitle: renewalData.docMasterId,
            documentType: renewalData.type,

            vehicleImg: vehicleInfo.vehicleImg,
            numberPlate: vehicleInfo.numberPlate,
            dueDate: scheduleData[0]?.nextRenewal?.toDate(),
            receiptDate: renewalData?.receiptDate instanceof Timestamp ? renewalData.receiptDate.toDate() : renewalData?.receiptDate,
            cost: renewalData.otherCharges != null ? renewalData.renewalCost + renewalData.otherCharges : renewalData.renewalCost,
            docMasterId: renewalData.docMasterId,
            vehicleId: renewalData.vehicleId,
            documentData: renewalData
          });
        }
      }
    });

    // filter by search bar
    if (this.searchValue) {
      this.renewalDocumentCardInfo = this.renewalDocumentCardInfo.filter((x: any) =>

        // const matchedType = this.documentTypes.find(type => type.id === x.documentType);

        // Check if the found type's value exists in selectedTypes
        // matchedType && this.selectedTypes.includes(matchedType.value);


        this.getIdToValue("title", x?.docMasterId)?.toLowerCase().includes(this.searchValue.toLowerCase()) ||
        // matchedType.toLowerCase().includes(this.searchValue.toLowerCase()) ||
        x.numberPlate.toLowerCase().includes(this.searchValue.toLowerCase()) ||
        x.cost == Number(this?.searchValue)

      );


    }

    if (this.selectedVehicle && this.selectedVehicle.length > 0) {
      this.renewalDocumentCardInfo = this.renewalDocumentCardInfo.filter(
        (document: any) => this.selectedVehicle.includes(document.vehicleId)
      );
    }

    // filter by type
    if (this.selectedTypes && this.selectedTypes.length > 0) {
      // this.renewalDocumentCardInfo = this.renewalDocumentCardInfo.filter(
      //   (document: any) => this.selectedTypes.includes(document.documentType)
      // );

      this.renewalDocumentCardInfo = this.renewalDocumentCardInfo.filter((document: any) => {
        // Find the document type object that matches the documentType ID
        const matchedType = this.documentTypes.find(type => type.id === document.documentType);

        // Check if the found type's value exists in selectedTypes
        return matchedType && this.selectedTypes.includes(matchedType.value);
      });
    }

    // Always refresh completed list
    this.getFilteredRenewalDocuments(this.selectedPeriodCompleted);
    this.cdRef.detectChanges();
  }

  getIdToValue(type: string, id: string) {
    if (type == 'title') {
      let filterData = this.documentMasterData.find(item => item?.['id'] == id)
      return filterData?.['title']
    }
  }

  // findVehicle(value: string | null) {
  //   if (value) {
  //     this.tempVehicleList = this.allVehicles.filter(option => option.numberPlate.replace(/\s+/g, '').toLowerCase().includes(value.toLowerCase()));
  //   } else {
  //     this.tempVehicleList = this.allVehicles;
  //   }
  // }

  findVehicle(value: string | null) {
    if (value) {
      const filteredList = this.allVehicles.filter(option =>
        option?.numberPlate?.replace(/\s+/g, '')?.toLowerCase()?.includes(value?.toLowerCase())
      );

      const selectedVehicles = this.allVehicles.filter(vehicle =>
        this.selectedVehicle.includes(vehicle.id)
      );

      this.tempVehicleList = [...new Map([...selectedVehicles, ...filteredList].map(v => [v.id, v])).values()];
    } else {
      this.tempVehicleList = [...this.allVehicles];
    }
  }


  // findType(value: string | null) {
  //   if (value) {
  //     const filteredList = this.documentTypes.filter(option => option?.value?.toLowerCase()?.includes(value?.toLowerCase()));

  //     const selectedTypes = this.documentTypes.filter(value =>
  //       this.selectedTypes.includes(value.id)
  //     );
  //     // this.tempDocumentTypes = this.documentTypes.filter(option => option.value.replace(/\s+/g, '').toLowerCase().includes(value.toLowerCase()));
  //     this.tempDocumentTypes = [...new Map([...selectedTypes, ...filteredList].map(v => [v.id, v])).values()]
  //     console.log("tempDocumentTypes", this.tempDocumentTypes);

  //   } else {
  //     this.tempDocumentTypes = [...this.documentTypes];
  //     console.log("tempDocumentTypes", this.tempDocumentTypes);
  //   }
  // }

  findType(value: string | null) {
    if (value) {
      const filteredList = this.documentTypes.filter(option =>
        option?.value?.toLowerCase()?.includes(value?.toLowerCase())
      );
      const selectedTypes = this.documentTypes.filter(value =>
        this.selectedTypes.includes(value.value)
      );

      this.tempDocumentTypes = [
        ...new Map([...selectedTypes, ...filteredList].map(v => [v.id, v])).values()
      ];

    } else {
      this.tempDocumentTypes = [...this.documentTypes];
    }
  }

  // Logic for edit view delte 
  chekFirstDocumentOfVehicle(vehicleId: string, receiptDate: any, title: any = null): boolean {

    if (!this.filterDocumentRenewalData || this.filterDocumentRenewalData.length === 0) {
      // console.log("filterDocumentRenewalData false");
      return false;
    }
    const filterVehicleData = this.filterDocumentRenewalData
      .filter((x: any) => x.vehicleId === vehicleId && x.docMasterId === title)
      .sort((a: any, b: any) => new Date(b.receiptDate).getTime() - new Date(a.receiptDate).getTime());

    // console.log("filterVehicleData",type,vehicleId,receiptDate,filterVehicleData)
    const result = filterVehicleData.length > 0 && new Date(filterVehicleData[0].receiptDate).getTime() === new Date(receiptDate).getTime();
    // console.log("filterDocumentRenewalData result",result);
    return result
  }


  //logic 2
  chekFirstDocumentOfVehicleByListing(vehicleId: string, receiptDate: any, title: any = null): boolean {

    if (!this.DocumentRenewalData || this.DocumentRenewalData.length === 0) {
      // console.log("filterDocumentRenewalData false");
      return false;
    }
    const filterVehicleData = this.DocumentRenewalData
      .filter((x: any) => x.vehicleId === vehicleId && x.docMasterId === title)
      .sort((a: any, b: any) => new Date(b.receiptDate).getTime() - new Date(a.receiptDate).getTime());

    // console.log("filterVehicleData",type,vehicleId,receiptDate,filterVehicleData)
    const result = filterVehicleData.length > 0 && new Date(filterVehicleData[0].receiptDate).getTime() === new Date(receiptDate).getTime();
    // console.log("filterDocumentRenewalData result",result);
    return result
  }



  // Destroy Cleanup
  ngOnDestroy(): void {
    this.destroy$.next(true);
  }
}
export interface DocumentCardInfo {
  documentTitle: string;
  documentType: string;
  vehicleImg: string;
  numberPlate: string;
  dueDate: Date;
  cost: number;
  docMasterId: string;
  vehicleId: string;
  status: string;
  documentData: DocumentSchedule
}

export interface RenewalDocumentCardInfo {
  documentTitle: string;
  documentType: string;
  vehicleImg: string;
  numberPlate: string;
  dueDate: Date;
  receiptDate: Date;
  cost: number;
  docMasterId: string;
  vehicleId: string;
  documentData: DocumentRenewalModel
}