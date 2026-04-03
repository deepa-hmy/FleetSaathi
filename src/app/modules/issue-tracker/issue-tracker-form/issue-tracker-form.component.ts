import { ChangeDetectorRef, Component, ElementRef, Inject, ViewChild } from '@angular/core';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { ReportIssueEntryService } from '../../report-issue-entry/report-issue-entry.service';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { ServiceCategoryMasterService } from '../../service-category-master/service-category-master.service';
import { EmployeeMasterService } from '../../employee-master/employee-master.service';
import { IssueStatusComponent } from '../issue-status/issue-status.component';
import { IssueTrackerService } from '../issue-tracker.service';
import { LocationMasterService } from '../../location-master/location-master.service';
import { VendorMasterService } from '../../vendor-master/vendor-master.service';
import { PartMasterService } from '../../part-master/part-master.service';
import { isMoment } from 'moment';
import { UploadService } from 'src/app/shared/services/upload.service';
import { NewFileManagerComponent } from 'src/app/shared/components/file-manager/file-manager.component';
import { VehicleServiceEntryService } from '../../vehicle-service-entry/vehicle-service-entry.service';
import { VehicleServiceEntryFormComponent } from '../../vehicle-service-entry/vehicle-service-entry-form/vehicle-service-entry-form.component';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-issue-tracker-form',
  templateUrl: './issue-tracker-form.component.html',
  styleUrls: ['./issue-tracker-form.component.scss'],
})
export class IssueTrackerFormComponent {
  selectedIssueType: any;
  empData: any = [];
  catData: any;
  vehicleMake: DocumentData[];
  vehicleModel: DocumentData[];
  loggedInUserId: string | undefined = '';
  constructor(
    public issueTrackerService: IssueTrackerService,
    public uploadService: UploadService,
    public toasterService: ToasterService,
    public categoryMasterService: ServiceCategoryMasterService,
    public vehicleService: VehicleRegisterService,
    public reportIssueEntryService: ReportIssueEntryService,
    public empMasterService: EmployeeMasterService,
    public locationMasterService: LocationMasterService,
    public vendorMasterService: VendorMasterService,
    public vehicleServiceEntryService: VehicleServiceEntryService,
    public partMasterService: PartMasterService,
    public dialogRef: MatDialogRef<IssueTrackerFormComponent>,
    private vtmService: VehicleTypeMasterService,
    private authService: AuthService,
    public dialog: MatDialog,
    private cdr: ChangeDetectorRef,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    console.log('abcdefgh', this.data);
  }
  @ViewChild('autoInput1') autoInput1: ElementRef;
  maintenanceData: any = [];
  issueData: any;
  vehicleData: any;
  issueType: any;
  employee: any;
  partData: any = [];
  vendorData: any = [];
  serviceData: any = [];
  files: any = [];
  steps: any = [];
  activeStage: string = 'Open'
  loggedInUserName: string = '';
  issueStatus = [
    'Open',
    'Assign',
    'Awaiting Approval',
    'Awaiting Parts',
    'Inprogress',
    'Resolved',
    'Closed',
  ];
  columnsToDisplay = [
    'refNumber',
    'maintenanceData',
    'serviceProvider',
    'partCost',
    'labourCost',
    'total',
  ];
  issueProgressId: any;
  currentStepIndex = 0;
  currentUser: any = 'qU9porQEhUh6H90OBzt276dH1iI2';
  panelOpenState = true;

  async ngOnInit() {
    this.empData = await firstValueFrom(this.empMasterService.getAllEmployeeMaster());

    this.vehicleMake = await firstValueFrom(this.vtmService.vehicleMakes());

    this.vehicleModel = await firstValueFrom(this.vtmService.vehicleModels());

    this.vendorData = await firstValueFrom(this.vendorMasterService.getAllVendorMaster("Active"))

    this.loggedInUserId = this.authService.userSubject.getValue()?.uid;

    // const loggedInUid = this.authService.userSubject.getValue()?.uid;

    const authUid = this.authService.userSubject.getValue()?.uid;

    const loggedInEmp = this.empData.find(
      (x: any) => x.uid === authUid || x.id === authUid
    );

    this.loggedInUserName = loggedInEmp?.name ?? '';
    console.log("Logged in user name:", this.loggedInUserName);

    console.log("EMP DATA", this.empData);

    await this.getPartData();
    await this.fetchIssueProgressUpdate();
    await this.fetchData();
  }
  async ngAfterViewInit() {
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
  }

  editStep(item: any, i: any) {
    console.log('item', item);
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '50vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = '250ms';
    dialogConfig.exitAnimationDuration = '250ms';
    dialogConfig.disableClose = true;
    const val = this.issueStatus.find(status => item?.label.includes(status));
    dialogConfig.data = {
      action: 'edit',
      value: val,
      content: item.content,
      maintenanceData: this.maintenanceData,
      serviceData: this.serviceData,
      empData: this.empData,
      loggedInUserName: this.loggedInUserName
    };
    const dialogRef = this.dialog.open(IssueStatusComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`IssueStatusComponent Dialog result:`, result);
      // if (!result) {
      //   const item = this.issueStatus.find(status =>
      //     this.steps[this.steps.length - 1]?.label.includes(status)
      //   );
      if (!result) {
        console.warn("Dialog closed without submitting.");

        // Restore previous step
        let prevStep = this.steps[this.steps.length - 1];
        this.selectedIssueType = prevStep.label.split(" - ")[0];

        // this.autoInput1.nativeElement.focus();
        // this.autoInput1.nativeElement.select();
        return;
      }
      //   console.log('item', item);
      //   this.selectedIssueType = item;
      //   // this.selectedIssueType = this.activeStage;
      //   return;
      // }
      // const currentStep = this.steps[this.steps.length - 1];
      const currentStep = this.steps[i];
      console.log("currentstep", currentStep);

      currentStep.content = {
        ...result,
        against: result?.against,
        closedBy: result.closedByName || result.closedBy
      };

      // item.content = result;
      // const value = item.label.split(' - ')[0];
      const value = currentStep.label.split(' - ')[0];
      if (value === 'Assign')
        currentStep.label = `${value} - ${this.formatDate(
          result.assignedDate
        )}`;
      else if (value === 'Awaiting Approval')
        currentStep.label = `${value} - ${this.formatDate(
          result.approvalDate
        )}`;
      else if (value === 'Awaiting Parts' || value === 'Inprogress')
        currentStep.label = `${value} - ${this.formatDate(
          result.expectedDate
        )}`;
      else if (value === 'Resolved')
        currentStep.label = `${value} - ${this.formatDate(
          result.resolvedDate
        )}`;
      else if (value === 'Closed')
        currentStep.label = `${value} - ${this.formatDate(result.date)}`;
      else
        currentStep.label = `${value} - ${this.formatDate(
          result.assignedDate
        )}`;

      // console.log("result after dialogue close in edit", result);
      // console.log("value after dialogue close in edit", value);
      // console.log("value after dialogue close in edit", value);
      this.save(value)

    });
  }

  togglePanel(stage?: string) {
    this.panelOpenState = !this.panelOpenState;
    // this.activeStage = stage || ''
    // console.log("activeStage",this.activeStage);
  }

  setActiveStage(stage: string) {
    this.activeStage = stage
  }

  deleteStep(item: any) {
    9
    this.steps = this.steps.filter((x: any) => x !== item);
    const value = item.label.split(' - ')[0];
    this.selectedIssueType = this.steps[this.steps.length - 1].label.split('-')[0]

    this.save(value)
  }

  async fetchIssueProgressUpdate() {
    try {
      const scm: DocumentData | null =
        await this.issueTrackerService.getIssueProgressUpdates(this.data.id);
      if (!scm) {
        this.toasterService.error('Fault Progress Updates data not found');
        return;
      }
      if (scm && scm[0]) {
        console.log("scmxyz", scm);

        this.issueProgressId = scm && scm[0]?.id;
        this.steps = scm[0].progress;
        const lastProgressStatus = scm[0].progress.at(-1).label.split(" - ")[0];
        this.activeStage = this.issueData?.['faultStatus'] ?? lastProgressStatus;
        console.log("activeStage", this.activeStage)
        this.steps.forEach((item: any) => {
          if (item.content && typeof item.content === 'object') {
            Object.keys(item.content).forEach(key => {
              if (
                item.content[key] &&
                item.content[key].toDate instanceof Function
              ) {
                item.content[key] = item.content[key].toDate();
              }
            });
          }
        });
        const item = this.issueStatus.find(status =>
          this.steps[this.steps.length - 1]?.label.includes(status)
        );
        console.log('item', item);

        // ✅ FORCE DROPDOWN TO MATCH ACTUAL STATUS
        this.selectedIssueType = this.activeStage;
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  }

  async fetchData() {
    try {
      const scm: DocumentData | null =
        await this.reportIssueEntryService.getReportIssueEntry(this.data.id);
      if (!scm) {
        this.toasterService.error('Report fault entry data not found');
        return;
      }
      console.log('scm,', scm);
      this.issueData = scm;
      // ✅ ADD THIS LINE
      this.activeStage = scm?.['faultStatus'] ?? this.activeStage;
      // ✅ SYNC DROPDOWN
      this.selectedIssueType = this.activeStage;
      // ✅ ADD THIS BLOCK
      //   if (this.activeStage === 'Resolved' && this.steps?.length) {

      //     const lastStepName = this.steps[this.steps.length - 1].label.split(" - ")[0];

      //     if (lastStepName !== 'Resolved') {

      //       const latestMaintenance = this.maintenanceData?.[this.maintenanceData.length - 1];

      //   let resolvedDate: any = null;
      //   let referenceNo: any = null;

      //   if (latestMaintenance) {
      //     resolvedDate = latestMaintenance?.serviceDate?.toDate
      //       ? latestMaintenance.serviceDate.toDate()
      //       : latestMaintenance?.serviceDate;

      //     referenceNo = latestMaintenance?.refId || null;
      //   }

      //   this.steps.push({
      //     label: `Resolved - ${this.formatDate(resolvedDate)}`,
      //     content: {
      //       resolvedDate: resolvedDate,
      //       against: referenceNo
      //     }
      //   });

      // }
      //   }
      const images = [].concat(
        this.issueData.afterFix,
        this.issueData.beforeFix
      );
      if (images && images.length) {
        await this.getFirebaseFiles(images);
      }
      if (!this.issueProgressId) {
        this.selectedIssueType = 'Open';
        this.steps.push({
          label: `Open - ${this.formatDate(
            this.issueData.dateReported.toDate()
          )}`,
          content: {
            dateReported: this.formatDate(this.issueData.dateReported.toDate()),
          },
        });
      }
      if (scm && scm?.['selectedVehicle']) {
        await this.fetchMaintenanceEntry(scm?.['selectedVehicle']);
        if (this.activeStage === 'Resolved' && this.steps?.length) {

          const lastStepName = this.steps[this.steps.length - 1].label.split(" - ")[0];

          if (lastStepName !== 'Resolved') {

            const latestMaintenance = this.maintenanceData?.[this.maintenanceData.length - 1];

            let resolvedDate: any = null;
            let referenceNo: any = null;

            if (latestMaintenance) {

              resolvedDate = latestMaintenance?.serviceDate?.toDate
                ? latestMaintenance.serviceDate.toDate()
                : latestMaintenance?.serviceDate;

              referenceNo = latestMaintenance?.refId || null;

            }

            this.steps.push({
              label: `Resolved - ${this.formatDate(resolvedDate)}`,
              content: {
                resolvedDate: resolvedDate,
                against: referenceNo
              }
            });

          }
        }
        const vtm: DocumentData | null =
          await this.vehicleService.getVehicleMaster(scm?.['selectedVehicle']);
        if (!vtm) {
          this.toasterService.error('Vehicle not found');
          return;
        }
        console.log('vtm', vtm);
        this.vehicleData = vtm;
      }
      if (scm && scm?.['issueType']) {
        this.catData = await this.categoryMasterService.getCategoryMaster(
          scm['issueType']
        );
        if (!this.catData) {
          this.toasterService.error('Priority not found');
          return;
        }
        console.log('this.catData', this.catData);
        this.issueType = this.catData['categoryName'];
      }
      if (scm && scm?.['reportedBy']) {
        const emp: DocumentData | null =
          await this.empMasterService.getEmployeeMaster(scm['reportedBy']);
        if (!emp) {
          this.toasterService.error('Employee not found');
          return;
        }
        console.log('emp', emp);
        this.employee = emp;
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  }

  async fetchMaintenanceEntry(vehicleId: any) {
    console.log('vehicleId', vehicleId);
    // this.issueData?.faultType
    const scm: any = await this.vehicleServiceEntryService.getMaintenanceEntryByVehicleId(
      vehicleId
    );
    if (!scm) {
      this.toasterService.error('Report fault entry data not found');
      return;
    }

    console.log('maintenance entry data :', scm);
    console.log("this.serviceData", this.serviceData);

    let serviceData = scm?.flatMap((item: any) => {
      let faultData: any = null;

      item?.serviceList?.find((x: any) => {
        const serviceName = this.serviceData?.find((y: any) => y?.id == x?.serviceProvider);
        const innerMatch = x.selectedObjs?.find((list: any) => list?.itemName === this.issueData?.faultType);

        if (innerMatch) {
          faultData = {
            ...innerMatch,
            serviceProvider: x?.serviceProvider ?? null,
            serviceProviderName: serviceName?.locationName ?? serviceName?.vendorName ?? null,
            type: serviceName?.vendorName ? 'Service Center' : 'Garage',
            jobInvoiceNumber: x?.jobInvoiceNumber ?? null,
            partInvoiceNumber: x?.partInvoiceNumber ?? null
          };
          return true;
        }
        return false;
      });

      return faultData
        ? [{
          id: item?.id ?? null,
          odometerReading: item?.odometerReading,
          refId: item?.refId,
          refDate: item?.refDate,
          selectedVehicle: item?.selectedVehicle,
          serviceDate: item?.serviceDate,
          faultData: faultData,
        }]
        : [];
    });


    console.log("serviceData", serviceData)

    this.maintenanceData = serviceData;
    return this.maintenanceData;
  }

  getFirebaseFiles(files: Array<string>) {
    console.log('files', files);
    files.forEach(element => {
      this.uploadService
        .getFileUpload(element)
        .then((e: any) => {
          e['id'] = element;
          this.files.push(e);
        })
        .catch(error => {
          console.log('error', error);
        });
    });
  }

  getBgColor(cellValue: string): any {
    if (cellValue === 'beforeFix') {
      return 'text-soft-primary';
    } else if (cellValue === 'afterFix') {
      return 'text-soft-success';
    }
  }

  triggerFileUpload() {
    this.openUploadFileDialog('200ms', '100ms');
  }

  openUploadFileDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '60dvw';
    dialogConfig.maxHeight = '90dvh';
    dialogConfig.minWidth = '60dvw';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    console.log('data...', this.data.id, this.data, this.issueData);

    dialogConfig.data = {
      object: {
        beforeFix: this.issueData?.beforeFix,
        afterFix: this.issueData?.afterFix,
      },
      data: {
        module: 'maintenance',
        page: 'reportIssueTracker',
        documentId: this.data && this.data.id ? this.data.id : null,
        action: 'create',
        vehicleId: this.issueData.selectedVehicle,
        uploadedBy: this.loggedInUserId,
      },
      tags: ['Report Issue Tracker', null, null, new Date()],
    };
    const dialogRef = this.dialog.open(NewFileManagerComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(async result => {
      console.log('result', result);
      // if (!result) {
      //   return;
      // } else {
      if (result) {
        console.log("inside result0", result);
        let data: any = {}
        data.beforeFix = result?.beforeFix ?? [];
        data.afterFix = result?.afterFix ?? [];

        this.issueData.beforeFix = result?.beforeFix ?? [];
        this.issueData.afterFix = result?.afterFix ?? [];
        // data.beforeFix = [...beforeFix, ...this.issueData.beforeFix];
        // data.afterFix = [...afterFix, ...this.issueData.afterFix];
        // console.log("beforeFix,afterFix", beforeFix, afterFix);
        let updateResult = await this.reportIssueEntryService.updateSpecificKeyDocument('vehicleIssueEntry', this.data.id, data)
        this.files = [];
        console.log("updateResult", updateResult);
        const images = [].concat(
          data.afterFix,
          data.beforeFix
        );
        if (images && images.length) {
          await this.getFirebaseFiles(images);
        }
        // this.reportIssueEntryService
        //   .updateReportIssueEntry(this.issueData,this.data.id)
        // .then(async success => {
        //   if (success) {
        //     console.log('success', success);
        //   }
        // })
        // .catch(err => {
        //   console.log('err', err);
        // });
      }
    });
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

  transformText(input: string): string {
    const words = input.split(/(?=[A-Z])/).join(' '); // Split camel case
    return words.charAt(0).toUpperCase() + words.slice(1);
  }

  async getPartData() {
    let data = await firstValueFrom(this.partMasterService.getAllPartMaterialMaster())
    const newData = this.data.data ? this.data.data : [];
    if (newData && newData.length)
      data = data.filter(
        (x: any) => !newData.some((y: any) => y.id === x.id)
      );
    this.partData = data;
  }

  getPartname(element: any) {
    let data = this.partData.filter((item: any) => element.includes(item.id));
    data = data.map((item: any) => `${item.partName}`);
    return data.join(', ');
  }

  getVendor(element: any) {
    const data = this.vendorData.find((item: any) => item.id === element);
    return data?.vendorName || '-';
  }

  getMaintenanceRef(value: any) {

    if (!value) return '-';

    // if value is already reference number
    const refMatch = this.maintenanceData?.find((x: any) => x.refId === value);
    if (refMatch) return refMatch.refId;

    // if value is maintenance document id
    const idMatch = this.maintenanceData?.find((x: any) => x.id === value);
    if (idMatch) return idMatch.refId;

    return value;
  }
  getAssignTo(element: any) {
    // console.log("Assigned to", element);
    const data = this.serviceData.find((item: any) => item.id === element);
    return data?.locationName || data?.vendorName || '-';
  }

  getAssignedBy(element: any) {
    const user = element ?? this.currentUser;
    let matchEmp: any | undefined;

    if (this.empData) {
      matchEmp = this.empData.find((tempEmp: any) => tempEmp?.id === user);
    }
    // console.log("matchEmp",matchEmp);

    return matchEmp ? matchEmp.name : null;
  }

  getApproval(element: any) {
    const data = this.empData.find((item: any) => item.id === element);
    return data?.name || '-';
  }

  onOptionSelected(event: any) {
    console.log('event', event);
    const value = event.option.value;
    if (value == 'Open') { return; }
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '50vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = '250ms';
    dialogConfig.exitAnimationDuration = '250ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'view',
      value,
      maintenanceData: this.maintenanceData,
      selectedIssueType: this.selectedIssueType,
      activeStage: this.activeStage,
      loggedInUserId: this.loggedInUserId,
      loggedInUserName: this.loggedInUserName,
      empData: this.empData
    };
    const dialogRef = this.dialog.open(IssueStatusComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`IssueStatusComponent Dialog result:`, result);
      // if (!result) {
      //   const item = this.issueStatus.find(status =>
      //     this.steps[this.steps.length - 1]?.label.includes(status)
      //   );
      //   console.log('item', item);
      //   this.selectedIssueType = item;
      //   // this.autoInput1.nativeElement.select();
      //   return;
      // }
      if (!result) {
        console.warn("Dialog closed without submitting.");

        // Restore previous step
        let prevStep = this.steps[this.steps.length - 1];
        this.selectedIssueType = prevStep.label.split(" - ")[0];

        this.autoInput1.nativeElement.focus();
        this.autoInput1.nativeElement.select();
        return;
      }
      if (result) {
        if (value === 'Assign')
          this.steps.push({
            label: `${value} - ${this.formatDate(result.assignedDate)}`,
            content: {
              ...result,
              closedBy: result.closedByName || result.closedBy
            }
          });
        else if (value === 'Awaiting Approval')
          this.steps.push({
            label: `${value} - ${this.formatDate(result.approvalDate)}`,
            content: {
              ...result,
              closedBy: result.closedByName || result.closedBy
            }
          });
        else if (value === 'Awaiting Parts')
          this.steps.push({
            label: `${value} - ${this.formatDate(result.expectedDate)}`,
            content: {
              ...result,
              closedBy: result.closedByName || result.closedBy
            }
          });
        else if (value === 'Inprogress')
          this.steps.push({
            label: `${value} - ${this.formatDate(result.expectedDate)}`,
            content: {
              ...result,
              closedBy: result.closedByName || result.closedBy
            }
          });
        else if (value === 'Resolved')
          this.steps.push({
            label: `${value} - ${this.formatDate(result.resolvedDate)}`,
            content: {
              ...result,
              against: result?.against,   // store maintenance ID only
              closedBy: result.closedByName || result.closedBy
            }
          });
        else if (value === 'Closed')
          this.steps.push({
            label: `${value} - ${this.formatDate(result.date)}`,
            content: {
              ...result,
              closedBy: result.closedByName || result.closedBy
            }
          });
        else
          this.steps.push({
            label: `${value} - ${this.formatDate(result.assignedDate)}`,
            content: {
              ...result,
              closedBy: result.closedByName || result.closedBy
            }
          });

        this.save(value)
      }
      else {
        let prevName = this.steps[this.steps?.length - 1];
        let text = prevName.label.split(" - ")[0];
        console.log('inside else', this.steps);
        this.selectedIssueType = text;
        this.autoInput1.nativeElement.focus();
        this.autoInput1.nativeElement.select();
      }
    });
  }

  getServiceProvider(issueId: any, flag: any) {
    const item = this.serviceData.find((x: any) => x.id === issueId);
    if (flag === 'title')
      return (item && item?.vendorName) ?? item?.locationName;
    else return item && item?.vendorName ? 'Service Center' : 'Garage';
  }

  addNewMaintenance() {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '80vw';
    dialogConfig.maxHeight = '80vh';
    dialogConfig.enterAnimationDuration = '200ms';
    dialogConfig.exitAnimationDuration = '100ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      vehicleId: this.issueData?.selectedVehicle,
      // serviceItem: [
      //   {
      //     id: this.data?.id,
      //     desc: this.issueType,
      //     module: 'vehicleIssueEntry',
      //     itemType: 'Open Issue',
      //     labour: 0,
      //     parts: 0,
      //     total: 0,
      //     labourDetails: [],
      //     partDetails: [],
      //     labourCostTaxValue: 0,
      //   },
      // ],
      flag: 'createME',
    };
    const dialogRef = this.dialog.open(
      VehicleServiceEntryFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`Issue Tracker Dialog result: ${result}`);
      this.fetchMaintenanceEntry(this.issueData?.selectedVehicle);
    });
  }

  getCost(item: any, flag: string) {
    // console.log('item', item, flag, this.issueData?.issueType);
    if (item && item.serviceList && item.serviceList.length) {
      if (flag === 'total') {
        let total = 0;
        item.serviceList.map((x: any) => {
          if (x.id === this.data?.id) {
            total += x.total;
          }
        });
        return total;
      } else if (flag === 'partCost') {
        let part = 0;
        item.serviceList.map((x: any) => {
          if (x.id === this.data?.id) {
            part += x.parts;
          }
        });
        return part;
      } else if (flag === 'labourCost') {
        let labour = 0;
        item.serviceList.map((x: any) => {
          if (x.id === this.data?.id) {
            labour += x.labour;
          }
        });
        return labour;
      } else return;
    } else return;
  }

  // getTotalValue(column: string): any {
  //   // console.log("this.issueData.issueType", this.issueData.issueType);
  //   let total = 0;
  //   if (this.maintenanceData && this.maintenanceData.length) {
  //     this.maintenanceData.map((item: any) => {
  //       if (column === 'total') {
  //         item.serviceList.map((x: any) => {
  //           if (x.id === this.data?.id) {
  //             total += x.total;
  //           }
  //         });
  //         // return total;
  //       } else if (column === 'partCost') {
  //         // let part = 0;
  //         item.serviceList.map((x: any) => {
  //           if (x.id === this.data?.id) {
  //             total += x.parts;
  //           }
  //         });
  //         // return total;
  //       } else if (column === 'labourCost') {
  //         // let labour = 0;
  //         item.serviceList.map((x: any) => {
  //           if (x.id === this.data?.id) {
  //             total += x.labour;
  //           }
  //         });
  //         // return total;
  //       } else return;
  //     });
  //     return total;
  //   }
  // }

  getTotalValue(column: string): any {
    let total = 0;

    if (Array.isArray(this.maintenanceData)) { // Ensure maintenanceData is an array
      this.maintenanceData.forEach((item: any) => {
        if (Array.isArray(item.serviceList)) { // Ensure serviceList is an array
          item.serviceList.forEach((x: any) => {
            if (x.id === this.data?.id) {
              if (column === 'total') {
                total += x.total || 0; // Safeguard against undefined
              } else if (column === 'partCost') {
                total += x.parts || 0; // Safeguard against undefined
              } else if (column === 'labourCost') {
                total += x.labour || 0; // Safeguard against undefined
              }
            }
          });
        }
      });
    }

    return total;
  }


  getTimelineLabel(inputString: string, label: string) {
    const pattern = /^(.*?)\s*-\s*(\d{1,2}\/\d{1,2}\/\d{4})$/;
    const matches = inputString.match(pattern);
    if (matches && matches.length === 3) {
      const val = label === 'date' ? matches[2] : matches[1].trim();
      return val;
    } else {
      return null;
    }
  }

  getBadgeColor(inputString: string) {
    const pattern = /^(.*?)\s*-\s*(\d{1,2}\/\d{1,2}\/\d{4})$/;
    const matches = inputString.match(pattern);
    const issue = matches && matches.length === 3 && matches[1].trim();
    if (issue === 'Open') {
      // return 'badge text-soft-primary';
      return 'bg-color-primary';
    } else if (issue === 'Assign') {
      // return 'badge text-soft-info';
      return 'bg-color-info';
    } else if (issue === 'Awaiting Approval' || issue === 'Awaiting Parts') {
      return 'bg-color-danger';
      // return 'badge text-soft-danger';
    } else if (issue === 'Inprogress') {
      return 'bg-color-warning';
    } else if (issue === 'Resolved') {
      return 'bg-color-success';
    } else {
      return 'bg-color-dark';
    }
  }

  getBackgroundColor(priorityLevel: string): string {
    switch (priorityLevel) {
      case 'High':
        return 'red';
      case 'Medium':
        return 'orange';
      case 'Low':
        return 'green';
      default:
        return 'transparent'; // Fallback color
    }
  }


  getNameByIdData(data: any, def: any) {
    if (def == 'make') {
      let vehData = this.vehicleMake?.find((value: any) => value?.id ? value?.id === data : value?.value === data)
      // console.log("vehData",vehData.value);
      return vehData?.['value'];
    }
    if (def == 'model') {
      let vehData = this.vehicleModel?.find((value: any) => value?.id ? value?.id === data : value?.value === data)
      // console.log("vehData",vehData.value);
      return vehData?.['value'];
    }
    else {
      return data;
    }
  }

  shortenParagraph(paragraph: string, wordLimit: number) {
    const words = paragraph.split(" ");

    // If the number of words is less than or equal to the limit, return the full paragraph
    if (words.length <= wordLimit) {
      return paragraph;
    }

    // Take only the specified number of words and join them with spaces
    const shortened = words.slice(0, wordLimit).join(" ");

    // Append ellipsis to indicate truncation
    return `${shortened}...`;
  }


  selectIssueType() {
    this.autoInput1.nativeElement.select();
  }

  formatDate(date: any): string {
    if (!date) return '';
    const d = new Date(date);

    // check for Invalid Date
    if (isNaN(d.getTime())) return '';

    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();

    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;

    return `${day}/${month}/${year}`;
  }

  getLatestAssignTo() {
    // Assign 
    let latestName = this.steps?.filter((x: any) => {
      let name = x.label.split(" - ")[0];
      return name?.trim() == 'Assign';
    })
    // console.log('latestName', latestName);
    let assignData = latestName[latestName.length - 1]
    // console.log("");
    let serviceName = this.serviceData?.find((x: any) => {
      return x?.id == assignData?.content?.assignTo;
    })
    return serviceName?.locationName ?? serviceName?.vendorName ?? '';
  }

  getLatestAssignToEtcDate() {
    // Assign 
    let latestName = this.steps?.filter((x: any) => {
      let name = x.label.split(" - ")[0];
      return name?.trim() == 'Assign';
    })
    let assignData = latestName[latestName.length - 1]
    let date = this.formatDate(assignData?.content?.etcDate);
    return date ? date : '';
  }

  getLatestAssignToResolvedDate() {
    // Assign 
    let latestNameForAssign = this.steps?.filter((x: any) => {
      let name = x?.label?.split(" - ")[0];
      return name?.trim() == 'Assign';
    })

    let latestName = this.steps?.filter((x: any) => {
      let name = x?.label?.split(" - ")[0];
      return name?.trim() == 'Resolved';
    })
    // console.log("latestName,latestNameForAssign",latestNameForAssign?.length , latestName?.length)
    if (latestNameForAssign?.length == latestName?.length) {
      let assignData = latestName[latestName.length - 1]
      let date = this.formatDate(assignData?.content?.resolvedDate);
      return date ? date : '';
    }
    else {
      return '';
    }
  }

  getRepairCost() {
    return this.maintenanceData.reduce((acc: number, item: any) => {
      return acc + (item?.faultData?.total || 0);
    }, 0);
  }

  close(status?: string) {
    this.dialogRef.close(status);
    this.selectedIssueType = this.activeStage
  }
  clean(data: any) {
    return JSON.parse(
      JSON.stringify(data, (key, value) => (value === undefined ? null : value))
    );
  }

  save(faultStatus: string) {
    // console.log('this.issueProgressId', this.issueProgressId);
    // console.log('faultStatus', faultStatus);


    if (!this.issueProgressId) {
      console.log('save record');
      this.issueTrackerService
        .createIssueProgessUpdates(<any>{
          issueId: this.data.id,
          // progress: this.steps,
          progress: this.clean(this.steps),
        })
        .then(success => {
          if (success) {
            // this.dialogRef.close();
            this.updateStatusOfFaults(faultStatus);
          }
        })
        .catch(() => {
          // this.dialogRef.close();
        });
    } else {
      console.log('udpate record');
      console.log("faultStatus", faultStatus);

      const updatedSteps = this.steps.map((item: any) => {
        if (item.content && typeof item.content === 'object') {
          const updatedContent = { ...item.content };
          Object.keys(updatedContent).forEach(key => {
            if (updatedContent[key] && isMoment(updatedContent[key])) {
              updatedContent[key] = updatedContent[key]?.toDate();
            }
          });
          return { ...item, content: updatedContent };
        }
        return item;
      });
      this.issueTrackerService
        .updateIssueProgressUpdates(this.issueProgressId, {
          issueId: this.data.id,
          // progress: updatedSteps
          progress: this.clean(updatedSteps)
        })
        .then((success: any) => {
          if (success) {
            // this.dialogRef.close();
            const lastStep = this.steps[this.steps.length - 1]
            const status = lastStep.label.split(' - ')[0]
            // console.log("lateStep", status)
            // console.log("lateStep", this.activeStage)
            this.activeStage = status
            this.updateStatusOfFaults(status);
            this.cdr.detectChanges();
          }
        })
        .catch(() => {
          // this.dialogRef.close();
        });
    }
  }

  updateStatusOfFaults(faultStatus: string) {

    const latestMaintenance = this.maintenanceData?.[this.maintenanceData.length - 1];

    let resolvedDate: any = null;
    let resolvedAgainst: any = null;
    let maintenance: any = null;

    const lastStep = this.steps[this.steps.length - 1];

    if (latestMaintenance?.serviceDate) {
      resolvedDate = latestMaintenance?.serviceDate?.toDate
        ? latestMaintenance.serviceDate.toDate()
        : latestMaintenance?.serviceDate;
    }

    if (faultStatus?.trim() === 'Resolved' && lastStep?.content?.against) {

      maintenance = this.maintenanceData?.find(
        (x: any) =>
          x.id === lastStep.content.against ||
          x.refId === lastStep.content.against
      );

      resolvedAgainst = maintenance ? maintenance.refId : lastStep.content.against;
    }

    console.log("Maintenance Data", this.maintenanceData);
    console.log("Selected Against", lastStep?.content?.against);
    console.log("Matched Maintenance", maintenance);

    const data: Record<string, unknown> = {
      faultStatus: faultStatus?.trim(),
      resolvedAgainst: resolvedAgainst,
      resolvedDate: resolvedDate,
    };

    const fs = String(faultStatus ?? '')
      .trim()
      .toLowerCase();
    if (fs === 'resolved' || fs === 'closed') {
      let closedTs: Timestamp;
      if (resolvedDate instanceof Timestamp) {
        closedTs = resolvedDate;
      } else if (resolvedDate instanceof Date) {
        closedTs = Timestamp.fromDate(resolvedDate);
      } else if (
        resolvedDate &&
        typeof (resolvedDate as { toDate?: () => Date }).toDate === 'function'
      ) {
        closedTs = Timestamp.fromDate(
          (resolvedDate as { toDate: () => Date }).toDate()
        );
      } else if (resolvedDate) {
        closedTs = Timestamp.fromDate(new Date(resolvedDate));
      } else {
        closedTs = Timestamp.now();
      }
      data['closedAt'] = closedTs;
    }

    this.issueTrackerService.updateStatusOfFaults(this.data.id, data);
  }
  truncateTitle(title: string, maxLength: number = 12) {
    return title?.length > maxLength ? title?.substring(0, maxLength) + '...' : title;
  }

}
