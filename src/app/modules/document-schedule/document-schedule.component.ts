import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import { DocumentScheduleService } from './document-schedule.service';
import { firstValueFrom, forkJoin, Subject, Subscription, takeUntil } from 'rxjs';
import { MatTableDataSource } from '@angular/material/table';
import { DocumentSchedule } from 'src/app/shared/interfaces/document-schedule';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { VehicleRegisterService } from '../vehicle-register/vehicle-register.service';
import {
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { DocumentScheduleEntryFormComponent } from './document-schedule-entry-form/document-schedule-entry-form.component';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { Timestamp, where } from '@angular/fire/firestore';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { RolesBasedAuthorization } from 'src/app/shared/interfaces/roles-based-auth';
import { DocumentService } from '../document/document.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { DocumentMasterService } from '../document-master/document-master.service';
import { log } from 'console';

@Component({
  selector: 'app-document-schedule',
  templateUrl: './document-schedule.component.html',
  styleUrls: ['./document-schedule.component.scss'],
})
export class DocumentScheduleComponent
  implements OnInit, AfterViewInit, OnDestroy {
  // Subscriptions
  destroy$: Subject<boolean> = new Subject<boolean>();
  dataSourceSub: Subscription;
  accessRoles: RolesBasedAuthorization;
  action: string;

  // Values
  selectedVehicleId = '';
  selectedVehicle: any = undefined;
  searchTerm = '';
  dataSource = new MatTableDataSource<DocumentSchedule>([]);
  originalData: DocumentSchedule[] = [];
  tempVehicleList: any = [];
  vehicleList: any = [];
  @ViewChild('filterValue1') filterValue1: any;

  // Table Config
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  allColumns: string[] = [
    'vehicleNo',
    // 'title',
    'documentTitle',
    'typeValue',
    // 'status',
    'docStatus',
    'renewalFrequency',
    'renewalPeriod',
    'lastRenewed',
    'nextRenewal',
    'action',
  ];
  defaultColumns: string[] = [
    // 'title',
    'documentTitle',
    // 'type',
    'typeValue',
    'renewalFrequency',
    'lastRenewed',
    'nextRenewal',
    'docStatus',
    // 'status',
    'action',
  ];
  displayedColumns: string[] = [];
  columnFilteringEnabled = false;

  columnConfigs: ColumnConfig[] = [
    // {
    //   columnDef: 'title',
    //   header: 'Document Name',
    //   // cell: (element: DocumentSchedule) => `${this.truncateTitle(element.title)}`,
    //   // cell: (element: DocumentSchedule) => `${element.title}`,
    //   cell: (element: DocumentSchedule) => {
    //     const doc = this.documentMasterData.find((x: any) => x.id === element.docMasterId)
    //     return doc ? doc.title : '-'
    //   },
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    // {
    //   columnDef: 'status',
    //   header: 'Status',
    //   cell: (element: DocumentSchedule) => `${element.status}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'documentTitle',
      header: 'Document Name',
      cell: (element: DocumentSchedule) => `${element.documentTitle}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'docStatus',
      header: 'Renewal Status',
      cell: (element: DocumentSchedule) => `${element.docStatus}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'typeValue',
      header: 'Document Type',
      cell: (element: DocumentSchedule) => `${element.typeValue}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'type',
    //   header: 'Document Type',
    //   // cell: (element: DocumentSchedule) => `${element.type}`,
    //   cell: (element: DocumentSchedule) => {
    //     const type = this.documentTypes.find((x: any) => x.id === element.type)
    //     return type ? type.value : '-'
    //   },
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'renewalFrequency',
      header: 'Renewal Frequency',
      cell: (element: DocumentSchedule) =>
        `${element.renewalFrequency} ${this.getPeriodDisplayValue(
          element.renewalPeriod
        )}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'renewalPeriod',
      header: 'Renewal Period',
      cell: (element: DocumentSchedule) =>
        `${this.getPeriodDisplayValue(element.renewalPeriod)}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'lastRenewed',
      header: 'Last Performed Date',
      cell: (element: DocumentSchedule) =>
        `${this.formatDate((element.lastRenewed as Timestamp)?.toDate())}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'nextRenewal',
      header: 'Next Renewal Date',
      cell: (element: DocumentSchedule) =>
        `${this.formatDate((element.nextRenewal as Timestamp).toDate())}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];
  documentMasterData: any;
  documentTypes: any[];

  constructor(
    public dialog: MatDialog,
    private documentScheduleService: DocumentScheduleService,
    public createFormDialogRef: MatDialogRef<DocumentScheduleEntryFormComponent>,
    public vehicleService: VehicleRegisterService,
    private authService: AuthService,
    private rolesBasedAuthService: RolesBasedAuthService,
    public documentMasterService: DocumentMasterService,
    private documentService: DocumentService,
    private backendService: BackendService,
  ) {
    this.getAccessRoles();
    this.getAllFormatedDocSchedule();

  }

  async getAllFormatedDocSchedule() {
    try {
      let notificationMaster = await firstValueFrom(this.backendService.getCollection('notificationMaster'));
      console.log("notificationMaster", notificationMaster); // main start from here
      notificationMaster.forEach(async (doc) => {
        doc?.['notificationName'] === 'Document Renewal Alert'
          ? await this.DocumentRenewal(doc?.['id'])
          : null;
      });
    } catch (error) {
      console.error("❌ Error running renewal check:", error);
    }

    return null;
  }

  async DocumentRenewal(notificationId: string) {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const next15Days = new Date(today);
    next15Days.setDate(today.getDate() + 15);

    const upcomingTomorrow: any = [];
    const upcoming15Days: any = [];
    const expired: any = [];
    let tomorrowMessage : any; 
    let upcomingMessage : any; 
    let expiredMessage : any;
    console.log("notificationId", notificationId)
    // This Part Send Notification By Role
    let scheduleData = await firstValueFrom(this.documentScheduleService.getAllDocuments());
    const notificationRecipient = await firstValueFrom(this.backendService.getCollection('notificationRecipient'));
    scheduleData.forEach((doc: any) => {
      const renewalDate = new Date(doc.nextRenewal?.toDate?.() || doc.nextRenewal);
      if (renewalDate > today && renewalDate <= tomorrow) {
        upcomingTomorrow.push(doc);
      } else if (renewalDate > tomorrow && renewalDate <= next15Days) {
        upcoming15Days.push(doc);
      } else if (renewalDate <= today) {
        expired.push(doc);
      }
    });

    console.log("notificationRecipient ", notificationRecipient);
    const notificationRecipientUsers = notificationRecipient?.[0]?.['notificationRecipientUsers'];
    const notificationRecipientRoles = notificationRecipient?.[0]?.['notificationRecipientRoles'];
    console.log("notificationRecipientUsers", notificationRecipientUsers);
    console.log("notificationRecipientRoles", notificationRecipientRoles);

    // first for the notificationRecipientRoles
    const roleList = notificationRecipientRoles?.filter((x: any) => x.notificationId == notificationId);
    console.log("roleList", roleList);

    const roleUserAssociation = await firstValueFrom(this.backendService.getCollection('roleUserAssociation'));

    const roleUserList = Array.from(
      new Map(
        roleUserAssociation?.filter(x => roleList?.map((y: any) => y.userIdOrRoleId).includes(x?.['roleId']))
          .map(x => [x?.['userId'], x])
      ).values()
    );


    console.log("roleUserList", roleUserList);

    // This Part Send Notification By User
    const userList = Array.from(
      new Map(
        notificationRecipientUsers ?? []
          .filter((x: any) => x.notificationId === notificationId)
          .map((x: any) => [x.userIdOrRoleId, x]) // Map by userIdOrRoleId
      ).values()
    );
    console.log("userList", userList);

    const existingUserIds = new Set(roleUserList.map(x => x?.['userId']));
    const filteredUserList = userList.filter((x: any) => !existingUserIds.has(x.userIdOrRoleId));
    console.log("filteredUserList", filteredUserList);
    // const userRecipient = [...roleUserList, ...filteredUserList];
    // console.log("userRecipient",userRecipient);

    if (upcomingTomorrow.length > 0 || upcoming15Days.length > 0 || expired.length > 0) {
      console.log("upcomingTomorrow",upcomingTomorrow)
      console.log("upcoming15Days",upcoming15Days)
      console.log("expired",expired)


       tomorrowMessage = await this.formatRenewalData(upcomingTomorrow, 'upcoming');
       upcomingMessage = await this.formatRenewalData(upcoming15Days, 'upcoming');
       expiredMessage = await this.formatRenewalData(expired, 'expired');

      console.log("tomorrowMessage",tomorrowMessage)
      console.log("upcomingMessage",upcomingMessage)
      console.log("expiredMessage",expiredMessage)
    }

    if (roleList && roleUserList) {
      roleUserList.forEach((x: any) => {
        const roleId = x?.['roleId'];
        const userId = x?.['userId']
        roleList.forEach((y: any) => {
          if (y.userIdOrRoleId === roleId) {
            let data = {
              notificationId: y.notificationId,
              userIdOrRoleId: userId,
              allowDashboard: y.allowDashboard,
              allowSMS: y.allowSMS,
              allowEmail: y.allowEmail,
              allowWhatsApp: y.allowWhatsApp,
              userOrRole: y.userOrRole
            }
            if (upcomingTomorrow.length > 0 || upcoming15Days.length > 0 || expired.length > 0) {
              this.sendNotification(data, tomorrowMessage, upcomingMessage, expiredMessage);
            }
          }
        })
      })
    }

    if(filteredUserList.length > 0)
      {
        filteredUserList.forEach((y: any) => {
            if (upcomingTomorrow.length > 0 || upcoming15Days.length > 0 || expired.length > 0) {
              this.sendNotification(y, tomorrowMessage, upcomingMessage, expiredMessage);
            }
        })
      }

  }


  async sendNotification(data: any, tomorrowMessage: string, upcomingMessage: string, expiredMessage: string) {
    console.log("data", data);
    console.log("tomorrowMessage", tomorrowMessage);
    console.log("upcomingMessage", upcomingMessage);
    console.log("expiredMessage", expiredMessage);
      if(data.allowWhatsApp){
        let query = [where('uid','==',data.userIdOrRoleId)]
        const employeeDetail = await firstValueFrom(
          this.backendService.getCollection('employeeMaster',query)
        );
        console.log('employeeDetail', employeeDetail);
        let contactNumber = employeeDetail[0]?.['contactNumber1'] ?? employeeDetail[0]?.['contactNumber2'] ?? null;
        console.log("contactNumber",contactNumber);
        
        // await sendWhatsAppNotification(contactNumber, tomorrowMessage, upcomingMessage, expiredMessage);
      }
  }


  formatRenewalData(data: any[], status: 'expired' | 'upcoming'): string {
    const grouped: Record<string, string[]> = {};

    data.forEach((doc: any) => {
      const vehicleId: string = doc.vehicleId || 'Unknown';
      const docName: string = doc.docMasterId || 'Document';
      const rawDate: Date = doc.nextRenewal?.toDate?.() || new Date(doc.nextRenewal);
      const formattedDate: string = this.formatDateRenewal(rawDate);

      let label = '';
      if (status === 'expired') {
        const daysAgo = this.getDaysAgo(rawDate);
        label = `${docName} - expired ${daysAgo} day${daysAgo > 1 ? 's' : ''} ago (${formattedDate})`;
      } else {
        label = `${docName} (${formattedDate})`;
      }

      if (!grouped[vehicleId]) grouped[vehicleId] = [];
      grouped[vehicleId].push(label);
    });

    const parts: string[] = [];
    for (const [vehicleId, docs] of Object.entries(grouped)) {
      parts.push(`${vehicleId}: ${docs.join(', ')}`);
    }

    return parts.join(' | ');
  }

  formatDateRenewal(date: Date): string {
    const d = new Date(date);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  }

  getDaysAgo(pastDate: Date): number {
    const today = new Date();
    const diff = today.getTime() - pastDate.getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24));
  }






  // truncateTitle(title: string, maxLength: number = 19){
  //   let docMaster = this.documentMasterData.filter((data: { [x: string]: string; })=>data['id'] === title)
  //     let titleValue = docMaster[0]?.title
  //     // console.log("docMaster",docMaster);

  //     return titleValue?.length > maxLength ? titleValue?.substring(0, maxLength)?.toUpperCase() + '...' : titleValue?.toUpperCase();
  //     // return titleValue
  //     // return titleValue
  // }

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


  ngOnInit(): void {
    this.documentService.getAllDocumentMaster().subscribe(data => {
      // this.documentService.getDocumentMasterSampleOff().subscribe(data => {
      console.log("documentMaster$", data);
      this.documentMasterData = data;
    })

    this.documentMasterService.getAllDocumentTypes().subscribe((data) => {
      this.documentTypes = data
      console.log("documentTypes", data);

    })
    // this.initializeData()
    this.getDatasource()
    // .getAllVehicleMaster()
    this.displayedColumns = [...this.defaultColumns];
    this.backendService
      .getAllVehicleMasterOfLoggedInUser()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          console.log("loggedInVehicleMaster", res);
          console.log({ res });
          this.vehicleList = res;
          this.tempVehicleList = res;
        },
        error: err => {
          console.log(err);
        },
      });
  }

  async getAccessRoles() {
    try {
      console.log('Checking role auth for user id:', this.authService.userSubject.getValue()?.uid);
      const data: any = await this.rolesBasedAuthService.getRolesBasedAuthorization(
        this.authService.userSubject.getValue()?.uid as string,
        'Document',
        'Schedule'
      );

      const flattenedArray = data.reduce((acc: any, obj: any) => {
        const newObj: any = {};
        for (const key in obj) {
          newObj[key] = obj[key] === true;
        }
        return { ...acc, ...newObj };
      }, {});

      this.accessRoles = flattenedArray;
    } catch (error) {
      console.log('Error while fetching data:', error);
    }
  }

  ngAfterViewInit(): void {

    this.filterVehicle(this.selectedVehicleId);
  }

  // initializeData() {
  //   forkJoin({
  //     documentMaster: this.documentService.getAllDocumentMaster(),
  //     documentTypes: this.documentMasterService.getAllDocumentTypes()
  //   }).subscribe(({ documentMaster, documentTypes }) => {
  //     // console.log("documentMaster$", documentMaster);
  //     this.documentMasterData = documentMaster;
  //     // console.log("documentTypes", documentTypes);
  //     this.documentTypes = documentTypes;

  //     this.getDatasource()

  //   });

  // }

  getDatasource() {
    this.dataSourceSub = this.documentScheduleService
      .getDocumentsWithVehicleId(this.selectedVehicleId, "both")
      // .getDocumentsWithVehicleId(this.selectedVehicleId, "Active")
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: data => {

          let itemArray = data
          itemArray.forEach((item: any) => {
            const docType = this.documentTypes?.find((type: any) => type.id === item.type);
            item['typeValue'] = docType ? docType?.value : null;

            const doc = this.documentMasterData?.find((x: any) => x.id === item.docMasterId)
            item['documentTitle'] = doc ? doc?.title : null

          });


          this.originalData = itemArray.sort((x, y) => x?.['documentTitle']?.localeCompare(y?.['documentTitle'])) as DocumentSchedule[];
          this.dataSource.data = itemArray.sort((x, y) => x?.['documentTitle']?.localeCompare(y?.['documentTitle'])) as DocumentSchedule[];
          console.log('Filtered', this.dataSource.data);
        },
        error: error => {
          console.log({ error });
        },
      });
  }
  // Filter Vehicle
  filterVehicle(value: any) {
    console.log('filterVehicle', value);
    this.selectedVehicleId = value;
    console.log('selectedVehicleId', this.selectedVehicleId);

    if (this.dataSourceSub) this.dataSourceSub.unsubscribe();

    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.sort.active = 'title';
    this.sort.direction = 'asc';

    // If no vehicle selected , no need to execute query;
    if (['', 'All', null, undefined].includes(this.selectedVehicleId)) {
      this.originalData = [];
      this.dataSource.data = [];
      return;
    }
    this.getDatasource()
    // this.initializeData()
    // this.dataSourceSub = this.documentScheduleService
    //   // .getDocumentsWithVehicleId(this.selectedVehicleId, "both")
    //   .getDocumentsWithVehicleId(this.selectedVehicleId, "active")
    //   .pipe(takeUntil(this.destroy$))
    //   .subscribe({
    //     next: data => {
    //       // this.formatDates(data)

    //       this.originalData = data as DocumentSchedule[];
    //       this.dataSource.data = data as DocumentSchedule[];
    //       console.log('Filtered', data);
    //     },
    //     error: error => {
    //       console.log({ error });
    //     },
    //   });
  }


  formatDates(doc: any) {
    if (doc!['lastRenewal']) {
      doc!['lastRenewal'] = doc!['lastRenewal'].toDate();
    }
    if (doc!['nextRenewal']) {
      doc!['nextRenewal'] = doc!['nextRenewal'].toDate();
    }
    // if (doc!['validityPeriodToDate']) {
    //   doc!['validityPeriodToDate'] = doc!['validityPeriodToDate'].toDate();
    // }
  }

  async onInputFocus(flag: string) {
    if (flag === 'filterValue1') {
      this.tempVehicleList = this.vehicleList;
    }
  }

  onInputBlur(flag: string) {
    if (this.filterValue1) {
      if (flag === 'filterValue1') {
        this.filterValue1.nativeElement.value = '';
      }
    }
  }

  applyFilter(event: Event, flag: string) {
    if (flag === 'filterValue1') {
      const filterText = (this.filterValue1.nativeElement as HTMLInputElement).value;
      this.tempVehicleList = this.vehicleList.filter((x: any) => {
        const {
          yearOfManufacture,
          make,
          model,
          numberPlate,
          vehicleTypeMaster,
        } = x;
        const searchRegExp = new RegExp(filterText, 'i');
        return searchRegExp.test([yearOfManufacture, make, model, numberPlate, vehicleTypeMaster].join("-"))
      });
    }
  }

  // Select Vehicle
  selectVehicle(element: any) {
    console.log("selected Vehicle", element);
    this.selectedVehicle = element;

    this.selectedVehicleId = element.id;
    this.tempVehicleList = [];
    if (this.filterValue1) {
      this.filterValue1.nativeElement.value = '';
    }
    this.filterVehicle(this.selectedVehicleId);
  }

  // Deselect Vehicle
  deSelectVehicle(element: any) {
    this.selectedVehicle = undefined;
    this.selectedVehicleId = '';
    this.tempVehicleList = this.vehicleList;
    this.filterVehicle('');
  }

  // Filter Table data from search
  handleSearch() {
    const searchRegExp = new RegExp(this.searchTerm, 'i');
    this.dataSource.data = this.originalData.filter((data: DocumentSchedule) =>
      // searchRegExp.test(data.title) ||
      searchRegExp.test(data.documentTitle) ||
      // searchRegExp.test(data.type) ||
      searchRegExp.test(data.typeValue) ||
      searchRegExp.test(data.status)
    );
  }

  // Delete Document Schedule
  deleteRecord(id: string, formData: any) {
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
      console.log(`Dialog result: ${result}`);
      if (result) {
        console.log('DELETE REQUEST ', id);
        this.documentScheduleService.deleteDocumentSchedule(id).then();
        // this.documentScheduleService.deleteDocumentScheduleWithFlag(id, formData).then();
      }
    });
  }

  // Open Create Document Dialog
  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      vehicle: this.selectedVehicle,
    };

    const dialogRef = this.dialog.open(
      DocumentScheduleEntryFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(
        `DocumentScheduleEntryFormComponent Dialog result: ${result}`
      );
    });
  }

  // Open Edit Document Dialog
  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string
  ): void {
    //open vehicly type master form dialog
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
      action: 'edit',
      vehicle: this.selectedVehicle,
      id: docId
    };

    const dialogRef = this.dialog.open(
      DocumentScheduleEntryFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`DocumentEntryFormComponent Dialog result: ${result}`);
    });
  }

  // Apply Filter On Enter
  applyFilterOnEnter(...d: any) { }

  // Get Page size options
  getPageSizeOptions(): number[] {
    if (this.dataSource.data.length < 20) {
      return [20];
    } else if (
      20 < this.dataSource.data.length &&
      this.dataSource.data.length < 50
    ) {
      return [20, this.dataSource.data.length];
    } else if (
      50 < this.dataSource.data.length &&
      this.dataSource.data.length < 100
    ) {
      return [20, 50, this.dataSource.data.length];
    } else {
      return [20, 50, 100, this.dataSource.data.length];
    }
  }

  // Format Date
  formatDate(date: Date) {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();

    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;

    return [day, month, year].join('/');
  }

  // Get Periods display value
  getPeriodDisplayValue(period: string): string {
    const p = parseInt(period);
    if (p == 1) {
      return 'Day(s)';
    } else if (p == 30) {
      return 'Month(s)';
    } else if (p == 365) {
      return 'Year(s)';
    } else {
      return 'Day(s)';
    }
  }

  // handle Drop
  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  // Cleanup
  ngOnDestroy(): void {
    this.destroy$.next(true);
  }

  getBgColor(cellValue: string): string {
    if (cellValue === 'Active') {
      return 'text-soft-success';
    } else if (cellValue === 'Inactive') {
      return 'text-soft-danger';
    } else {
      return 'text-soft-primary';
    }
  }

  getRenewalStatus(nextRenewal : any){
    let currentDate = new Date();
    let nextRenewalDate = nextRenewal instanceof Timestamp ? nextRenewal.toDate() : nextRenewal;

    const nextRenewalDateOnly = new Date(nextRenewalDate.setHours(0, 0, 0, 0));
    const currentDateOnly = new Date(currentDate.setHours(0, 0, 0, 0));
    const next15Days = new Date(currentDate);
    next15Days.setDate(currentDate.getDate() + 15);
    if(nextRenewalDateOnly < currentDateOnly){
      return "EXPIRED";
    }
    else if(nextRenewalDateOnly <= next15Days){
      return "UPCOMING";
    }
    else{
      return "COMPLETED";
    }

  }
}
