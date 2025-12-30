import { ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import * as FileSaver from 'file-saver';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import * as moment from 'moment';
import { ToggleService } from 'src/app/components/common/header/toggle.service';
import { MatRadioChange } from '@angular/material/radio';
import { MatDialog } from '@angular/material/dialog';
import { getStorage, ref, deleteObject } from '@angular/fire/storage';

//Module Imports
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { DocumentService } from '../document.service';
import { RolesBasedAuthorization } from 'src/app/shared/interfaces/roles-based-auth';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { UploadService } from 'src/app/shared/services/upload.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { ShareFileWithUser } from 'src/app/shared/interfaces/share-file-with-user';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-document-filemanager',
  templateUrl: './document-filemanager.component.html',
  styleUrls: ['./document-filemanager.component.scss']
})
export class DocumentFilemanagerComponent {

  accessRoles: RolesBasedAuthorization;

  allEmployees: any = [];
  allDisplayEmployees: EmployeeMaster[] = [];
  selectedEmployees: any[] = [];
  loggedInUserId: string | undefined = '';

  allMainFileUpload: any[] = [];
  allFileUpload: any[] = [];
  tempFileUpload: any[] = [];

  allVehicles: any[] = [];
  allDocumentTitles: any[] = [];

  totalFileUploadSize: string;
  totalUploadSize: number = 1;
  percentageOfTotalFileUploadSize: number = 0;

  // AND OR filters
  columnFilteringEnabled = false;
  filters: { [key: string]: string[] } = {};
  activeFilters: any[] = [];
  selectedFilter: any = 'and';

  // Multiple Checkbox functionality
  selectedRows: any[] = [];

  // Table config
  dataSource = new MatTableDataSource<any>([]);
  displayedColumns = [
    'select',
    'name',
    'vehicle',
    'module',
    'size',
    'uploadedByName',
    'uploadDate',
    'tags',
    'action',
  ];
  columnConfigs: ColumnConfig[] = [];

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;

  searchValue: string = '';
  searchGridValue: string = '';
  selectedValue: string = 'myDrive';
  selectedSearchValue: string = 'My Drive';
  dateRange = {
    start: new Date(),
    end: new Date()
  }
  // Date Range
  selectedDateRange =
    {
      startDate: moment().startOf('month').format('DD/MM/YYYY'),
      endDate: moment().endOf('month').format('DD/MM/YYYY'),
    };
  ranges: any = {
    Today: [moment(), moment()],
    Yesterday: [moment().subtract(1, 'days'), moment().subtract(1, 'days')],
    'Last 7 Days': [moment().subtract(6, 'days'), moment()],
    'Last 30 Days': [moment().subtract(1, 'month'), moment()],
    'This Month': [moment().startOf('month'), moment().endOf('month')],
    'Last Month': [
      moment().subtract(1, 'month').startOf('month'),
      moment().subtract(1, 'month').endOf('month'),
    ],
    'This Year': [moment().startOf('year'), moment().endOf('year')]
  };

  constructor(
    public documentService: DocumentService,
    public vehicleService: VehicleRegisterService,
    private authService: AuthService,
    private rolesBasedAuthService: RolesBasedAuthService,
    public uploadService: UploadService,
    private dialog: MatDialog,
    private toasterService: ToasterService,
    public cdRef: ChangeDetectorRef,
    private toggleService: ToggleService,
  ) {

    this.columnConfigs = [
      // {
      //   columnDef: 'name',
      //   header: 'File Name',
      //   cell: (element: any) => `${element.name}`,
      //   sortable: true,
      //   filterable: false,
      //   width: '100px',
      // },
      {
        columnDef: 'vehicle',
        header: 'Vehicle',
        cell: (element: any) => `${element?.vehicle ?? ''}`,
        sortable: true,
        filterable: true,
        width: '50px',
      },
      {
        columnDef: 'module',
        header: 'Module Name',
        cell: (element: any) => `${element?.module ?? ''}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'size',
        header: 'File Size',
        cell: (element: any) => `${element?.size ?? ''}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'uploadedByName',
        header: 'Uploaded By',
        cell: (element: any) => `${element?.uploadedByName ?? ''}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'uploadDate',
        header: 'Upload Date',
        cell: (element: any) => `${element?.uploadDate ?? ''}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'tags',
        header: 'Tags',
        cell: (element: any) => `${element?.tags ?? ''}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
    ];

    // For Minimize Sidebar
    // this.toggleService.toggle();

    // this.documentService.getAllEmployees().subscribe(res => {

    //   this.allEmployees = res.filter((x: any) => {
    //     return x['type'] === 'employee' && x.status === 'Active';
    //   });
    //   this.loggedInUserId = this.allEmployees.find((x: any) => x.uid == this.authService.userSubject.getValue()?.uid)?.id;
    //   this.allDisplayEmployees = res.filter((x: any) => {
    //     return x['type'] === 'employee' && x.status === 'Active' && x.id != this.loggedInUserId;
    //   });
    // });

  }

  async ngOnInit() {
    this.getAccessRoles();


    this.allVehicles = await firstValueFrom(this.documentService.getVehicles());
    this.allDocumentTitles = await firstValueFrom(this.documentService.getAllDocumentMaster())

    let res = await firstValueFrom(this.documentService.getAllEmployees())
    // filter only active employees of type 'employee'
    this.allEmployees = res.filter((x: any) => x['type'] === 'employee' && x.status === 'Active');

    // get logged in user from subject
    const loggedInUser = this.authService.userSubject.getValue();

    if (loggedInUser) {
      // check if not already present in allEmployees
      const exists = this.allEmployees.some((x: any) => x.uid === loggedInUser.uid);

      if (!exists) {
        // push new object
        this.allEmployees.push({
          uid: loggedInUser.uid,
          name: loggedInUser?.displayName ?? '',
          status: 'Active',
          id: loggedInUser.uid,
          type: 'owner'
        });
      }
    }

    // get logged in user's id (from employee list)
    this.loggedInUserId = this.allEmployees.find((x: any) => x.uid == loggedInUser?.uid)?.id;

    // employees excluding logged in user
    this.allDisplayEmployees = this.allEmployees.filter((x: any) => x.id != this.loggedInUserId);

    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.documentService.getAllFileUpload()
      .subscribe((res: DocumentData) => {
        console.log("getAllFileUpload", res)
        this.allMainFileUpload = res as any;
        this.allMainFileUpload = this.allMainFileUpload
          .map(doc => ({
            ...doc,
            isEdit: false,
            vehicle: doc.vehicleId ?
              this.allVehicles.find(vehicle => vehicle.id === doc.vehicleId)?.numberPlate
              : doc.vehicleId,
            documentType: doc.documentId ?
              this.allDocumentTitles.find(t => t.id === doc.documentId)?.type
              : doc.documentId,
            uploadedByName: doc.uploadedBy ?
              this.allEmployees.find((t: any) => t.id === doc.uploadedBy)?.name
              : doc.uploadedBy,
            size: this.formatFileSize(doc.size),
            tags: this.convertTimestamps(doc.tags).join(', '),
            uploadDate: moment(doc.uploadedDate).format("DD-MM-YYYY")
          }))
          .sort((a, b) => {
            if (moment(a.uploadedDate).isAfter(b.uploadedDate)) {
              return -1;
            }
            if (moment(a.uploadedDate).isBefore(b.uploadedDate)) {
              return 1;
            }
            return 0;
          });
        this.allFileUpload = this.allMainFileUpload;
        this.filterFileManager(this.selectedValue);
        this.storagePercentageCount(res);
      });
    // this.cdRef.detectChanges();
  }

  // Tags timestamp to date
convertTimestamps(list: any): any[] {
  if (!Array.isArray(list)) {
    return [];
  }

  return list.map(item => {
    if (this.isTimestampObject(item)) {
      const date = moment.unix(item.seconds);
      if (date.isValid()) {
        return date.format('DD-MM-YYYY');
      }
    }
    return item;
  });
}


  isTimestampObject(obj: any): obj is { seconds: number, nanoseconds: number } {
    return obj && typeof obj === 'object' && 'seconds' in obj && 'nanoseconds' in obj;
  }

  getCellValue(column: any, element: any) {
    const value = column?.cell ? column.cell(element) : '';
    return (value == undefined || value == null || value == 'undefined' || value == 'null' || value == '') ? '' : value; // Return '--' if value is undefined or null
  }

  changeSelectedValue(value: string) {
    this.selectedValue = value;
    this.filterFileManager(this.selectedValue);
  }

  async getAccessRoles() {
    try {
      console.log('Checking role auth for user id:', this.authService.userSubject.getValue()?.uid);
      const data: any = await this.rolesBasedAuthService.getRolesBasedAuthorization(
        this.authService.userSubject.getValue()?.uid as string,
        'Document',
        ''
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

  getFileIcon(file: any) {
    if (file && (file.type || file.contentType)) {
      if (
        (file && file.type && file.type.includes('image')) ||
        (file && file.contentType && file.contentType.includes('image'))
      )
        return file.url;
      else if (
        (file && file.type && file.type.includes('xlsx')) ||
        (file && file.contentType && file.contentType.includes('sheet'))
      )
        return 'assets/img/icon/xl4.png';
      else if (
        (file && file.type && file.type.includes('doc')) ||
        (file && file.contentType && file.contentType.includes('document'))
      )
        return 'assets/img/icon/doc.png';
      else if (
        (file && file.type && file.type.includes('pdf')) ||
        (file && file.contentType && file.contentType.includes('pdf'))
      )
        return 'assets/img/icon/pdf2.png';
      else if (
        (file && file.type && file.type.includes('txt')) ||
        (file && file.contentType && file.contentType.includes('text'))
      )
        return 'assets/img/icon/txt.png';
      else return 'assets/img/icon/folder.png';
    }
  }

  formatFileSize(bytes: number) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes: string[] = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i: number = Math.floor(Math.log(bytes) / Math.log(k));
    const sizeInUnits: number = bytes / Math.pow(k, i);
    return `${Math.round(sizeInUnits * 100) / 100} ${sizes[i]}`;
  }

  // Rename File
  getFileName(file: any) {
    return file.displayName.split('.').slice(0, -1).join('.');
  }

  editFileName(file: any) {
    console.log('file name edited', file.displayName);
    file.isEdit = true;
  }

  saveFileName(file: any, input: any) {

    let originalDataFile = this.allMainFileUpload.filter(x => x.id === file.id)[0];

    let data = {
      module: originalDataFile.module,
      page: originalDataFile.page,
      vehicleId: originalDataFile.vehicleId,
      documentId: originalDataFile.documentId,
      uploadedBy: originalDataFile.uploadedBy
    }

    console.log('file name edited', file.displayName, input);
    const ext = file.displayName.slice(((file.displayName.lastIndexOf('.') - 1) >>> 0) + 2);
    file.displayName = input + '.' + ext;
    originalDataFile.displayName = input + '.' + ext;
    this.uploadService
      .updateFileUpload(originalDataFile.id, originalDataFile, data)
      .then((success: any) => {
        console.log('success', success);
      })
      .catch(error => {
        console.log('error', error);
      });
    file.isEdit = false;
  }
  // End

  // Filter Date Range
  toggleDateSelector() {
    const datepickerMatElement = document.getElementsByTagName(
      'ngx-daterangepicker-material',
    );
    const changeElement = datepickerMatElement[0].children[0];
    const hasClass = changeElement.classList.contains('hidden');
    if (hasClass) {
      changeElement.classList.add('shown');
      changeElement.classList.remove('hidden');
    } else {
      changeElement.classList.remove('shown');
      changeElement.classList.add('hidden');
    }
  }

  // Filtering Files By Date Range
  datesUpdated(event: any) {
    if (event.startDate == null && event.endDate == null) {
      event.startDate = moment().format('DD/MM/YYYY');
      event.endDate = moment().format('DD/MM/YYYY');
    } else {
      this.selectedDateRange = {
        startDate: moment(event.startDate).format('DD/MM/YYYY'),
        endDate: moment(event.endDate).format('DD/MM/YYYY'),
      };
    }
    this.filterFileManager(this.selectedValue);
  }

  // Filter Data
  filterFileManager(selected: string) {
    this.tempFileUpload = [];
    switch (selected) {
      case 'myDrive':
        this.selectedSearchValue = 'My Drive';
        this.tempFileUpload = this.allFileUpload;
        break;
      case 'document':
        this.selectedSearchValue = 'Document';
        this.tempFileUpload = this.allFileUpload.filter(x => x.module == selected);
        break;
      case 'documentRenewalForm':
        this.selectedSearchValue = 'Renewal Form';
        this.tempFileUpload = this.allFileUpload.filter(x => x.module == 'document' && x.page == 'documentRenewalForm');
        break;
      case 'maintenance':
        this.selectedSearchValue = 'Maintenance';
        this.tempFileUpload = this.allFileUpload.filter(x => x.module == selected);
        break;
      case 'vehicleIssueEntry':
        this.selectedSearchValue = 'Vehicle Issue Entry';
        this.tempFileUpload = this.allFileUpload.filter(x => x.module == 'maintenance' && x.page == 'vehicleIssueEntry');
        break;
      default:
        this.selectedSearchValue = 'My Drive';
        this.tempFileUpload = this.allFileUpload;
        break;
    }

    // filter by grid search bar
    if (this.searchGridValue) {
      const searchRegExp = new RegExp(this.searchGridValue, 'i');
      this.tempFileUpload = this.tempFileUpload.filter((data: any) =>
        searchRegExp.test(data.displayName) ||
        searchRegExp.test(data.vehicle) ||
        searchRegExp.test(data.module) ||
        // data.documentType.toLowerCase().includes(this.searchValue.toLowerCase()) ||
        searchRegExp.test(data.uploadedByName) ||
        searchRegExp.test(data.tags)
      )
    }

    //  filter by date range
    if (this.selectedDateRange) {
      const startDateFilter = moment(this.selectedDateRange.startDate, "DD/MM/YYYY").startOf('day');
      const endDateFilter = moment(this.selectedDateRange.endDate, "DD/MM/YYYY").endOf('day');
      this.tempFileUpload = this.tempFileUpload.filter(x => {
        const documentStartDate = moment(x.uploadedDate);
        const documentEndDate = moment(x.uploadedDate);
        return documentStartDate.isSameOrAfter(startDateFilter) && documentEndDate.isSameOrBefore(endDateFilter);
      });
    }

    this.dataSource.data = this.tempFileUpload;
    this.dataSource._updatePaginator(this.dataSource.data.length);
  }

  // filter by left menu search bar
  handleSearch() {
    if (this.searchValue) {
      const searchRegExp = new RegExp(this.searchValue, 'i');
      this.allFileUpload = this.allMainFileUpload.filter((data: any) =>
        searchRegExp.test(data.displayName) ||
        searchRegExp.test(data.vehicle) ||
        searchRegExp.test(data.module) ||
        // data.documentType.toLowerCase().includes(this.searchValue.toLowerCase()) ||
        searchRegExp.test(data.uploadedByName) ||
        searchRegExp.test(data.tags)
      )
      this.filterFileManager(this.selectedValue);
    }
  }

  // Get Page size options (GRID)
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

  // Storage count
  storagePercentageCount(res: any) {
    // calculation of used
    let totalBytes = res.reduce((sum: any, item: { size: any; }) => sum + item.size, 0)
    this.totalFileUploadSize = this.formatFileSize(totalBytes);
    // calculation of percentage of used
    const totalDataBytes = this.totalUploadSize * 1024 * 1024 * 1024;
    this.percentageOfTotalFileUploadSize = (totalBytes / totalDataBytes) * 100;
  }

  // AND OR filters
  applyFilterOnEnter(event: KeyboardEvent, column: string) {
    if (event.key === 'Enter') {
      event.preventDefault();
      const value = (event.target as HTMLInputElement).value;

      if (value && !this.activeFilters.includes(column)) {
        this.activeFilters.push({ column: column, values: [value] });
      }
      this.applyFilter();
      // Clear the filter input value
      const inputElement = document.getElementById(
        `filterInput_${column}`,
      ) as HTMLInputElement;
      if (inputElement) {
        inputElement.value = '';
      }
    }
  }

  toggleColumnFiltering() {
    this.columnFilteringEnabled = !this.columnFilteringEnabled;
    this.applyFilter();
  }

  resetFilters() {
    this.filters = {};
    this.activeFilters = [];
    this.applyFilter();
    const inputElements = document.getElementsByClassName(
      'filter-input',
    ) as HTMLCollectionOf<HTMLInputElement>;
    for (let i = 0; i < inputElements.length; i++) {
      inputElements[i].value = '';
    }
  }

  removeFilter(column: string, value: string) {
    console.log(this.activeFilters.some((res: any) => res.column == column));
    if (this.activeFilters.some((res: any) => res.column == column)) {
      this.activeFilters = this.activeFilters.filter((obj: any) => !obj.values.includes(value));
    }
    this.applyFilter();
  }

  changeFilter(event: MatRadioChange) {
    this.selectedFilter = event?.value;
    this.applyFilter();
  }

  applyFilter() {
    this.dataSource.filterPredicate = (data: any, filter: string) => {
      const filters = JSON.parse(filter) as {
        column: string;
        values: string[];
      }[];

      if (this.selectedFilter == 'or') {
        return filters.some(filterItem => {
          const { column, values } = filterItem;
          return values.some(value =>
            data[column]?.toLowerCase().replace(/\s+/g, '').includes(value.toLowerCase()),
          );
        });
      } else {
        for (const filterItem of filters) {
          const { column, values } = filterItem;
          let found = false;

          for (const value of values) {
            if (data[column]?.toLowerCase().replace(/\s+/g, '').includes(value.toLowerCase())) {
              found = true;
              break;
            }
          }
          if (!found) {
            return false;
          }
        }
      }

      // If all filters pass, return true (AND operation)
      return true;
    };
    this.dataSource.filter = JSON.stringify(this.activeFilters);
  }
  // End

  // Share With Employee
  filterEmployee(value: any) {
    this.selectedEmployees = value;
  }

  openMultipleShareDialog(template: any, data: any[]) {
    this.selectedEmployees = [];
    this.dialog.open(template, {
      width: '700px',
      data: data
    });
  }

  openShareDialog(template: any, data: any[]) {
    this.selectedEmployees = [];
    let shareFileArray = [];
    shareFileArray.push(data);
    this.dialog.open(template, {
      width: '700px',
      data: shareFileArray
    });
  }

  shareFilesToUser(data: any[]) {
    data.forEach((file: any) => {
      const logDesc = file.displayName + ' is shared with users.';
      let sharedData: ShareFileWithUser = {
        fileUploadId: file.id,
        sharedBy: this.loggedInUserId,
        sharedWithUserIds: this.selectedEmployees
      }
      this.documentService.sharedFileWithUsers(sharedData, logDesc)
        .then((success: any) => {
          if (success) {
            this.dialog.closeAll();
          }
        }, (error: any) => {
          console.error('Sharing error:', error);
        });
    })
  }
  // End

  // Full Screen File Manager
  fileManagerFullScreen(template: any) {
    this.dialog.open(template, {
      width: '95%',
      height: '90%',
      maxWidth: '90vw'
    });
  }

  // End

  // Share link
  openShareLinkDialog(template: any, data: any) {
    this.dialog.open(template, {
      width: '700px',
      data: data
    });
  }

  copyToClipBoard(url: any) {
    navigator.clipboard.writeText(url);
    this.toasterService.success('File url copied to the clipboard');
  }
  // End

  // Multiple Checkbox functionality
  isAllSelected() {
    if (this.selectedRows.length > 0) {
      const numSelected = this.selectedRows.length;
      const numRows = this.dataSource.data.length;
      return numSelected === numRows;
    }
    return false;
  }

  masterToggle() {
    this.isAllSelected() ?
      this.selectedRows = [] :
      this.selectedRows = this.dataSource.data.slice();
  }

  checkboxLabel(row?: any): string {
    if (!row) {
      return `${this.isAllSelected() ? 'select' : 'deselect'} all`;
    }
    return `${this.isSelected(row) ? 'deselect' : 'select'} row ${row.position + 1}`;
  }

  isSelected(row: any): boolean {
    return this.selectedRows.includes(row);
  }

  toggleRow(row: any) {
    if (this.isSelected(row)) {
      this.selectedRows = this.selectedRows.filter(selectedRow => selectedRow !== row);
    } else {
      this.selectedRows.push(row);
    }
  }
  // End

  // Download selected file
  downloadFile(file: any) {
    this.documentService.downloadFile(file.url).subscribe(blob => {
      FileSaver.saveAs(blob, file.displayName);
    }, error => {
      console.error('Download error:', error);
    });
  }

  // Download all files
  downloadAll() {
    this.selectedRows.forEach((file: any) => {
      this.documentService.downloadFile(file.url).subscribe(blob => {
        FileSaver.saveAs(blob, file.displayName);
      }, error => {
        console.error('Download error:', error);
      });
    });
  }

  // Delete all files
  deleteAll() {
    this.selectedRows.forEach((file: any) => {
      console.log('file to be remove', file);
      const storage = getStorage();
      const desertRef = ref(storage, 'file-upload/' + file.name);
      const tempFile = file;
      deleteObject(desertRef)
        .then(() => {
          console.log('file deleted success');
          this.uploadService.deleteFileRecord(
            this.selectedRows[this.selectedRows.indexOf(tempFile)].id,
            tempFile.name
          );
          this.dataSource.data.splice(this.dataSource.data.indexOf(tempFile), 1)
          this.selectedRows.splice(this.selectedRows.indexOf(tempFile), 1);
          this.tempFileUpload.splice(this.tempFileUpload.indexOf(tempFile), 1);
          this.allFileUpload.splice(this.allFileUpload.indexOf(tempFile), 1);
        })
        .catch(error => {
          console.log('file deleted failed', error);
        });
    });
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  truncateTitle(title: string, maxLength: number = 19) {
    return title?.length > maxLength ? title?.substring(0, maxLength) + '...' : title;
  }


}
