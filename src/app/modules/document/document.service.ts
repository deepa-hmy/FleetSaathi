import { Injectable } from '@angular/core';
import { BackendService } from '../../shared/services/backend.service';
import { DocumentReference, Timestamp, where } from '@angular/fire/firestore';
import { ToasterService } from '../../shared/services/toaster.service';
import { Observable } from 'rxjs';
import { DocumentData } from '@angular/fire/firestore';
import { DocumentRenewalModel } from 'src/app/shared/interfaces/document-renewal-model';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { DocumentSchedule } from 'src/app/shared/interfaces/document-schedule';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { HttpClient } from '@angular/common/http';
import { ShareFileWithUser } from 'src/app/shared/interfaces/share-file-with-user';
import { orderBy } from 'lodash';

@Injectable({
  providedIn: 'root'
})
export class DocumentService {

  documentMaster$: Observable<DocumentData[]>;
  documentRenewals$: Observable<DocumentData[]>;
  documentSchedules$: Observable<DocumentData[]>;
  docSchedules$: Observable<DocumentData[]>;


  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService,
    private http: HttpClient
  ) { }

  getAllDocumentMaster(period: string = '') {
    if (period === '90days') {
      const today = new Date();
      const ninetyDaysFromToday = new Date();
      ninetyDaysFromToday.setDate(today.getDate() + 90);

      const todayTimestamp = Timestamp.fromDate(today);
      const ninetyDaysTimestamp = Timestamp.fromDate(ninetyDaysFromToday);

      const query = [
        where('status', '==', 'Active'),
        where('isSampleMode', 'in', [this.backendService.isSampleMode.value.isSampleMode, 'both']),
        where('nextRenewal', '>=', todayTimestamp),
        where('nextRenewal', '<=', ninetyDaysTimestamp)
      ];

      return this.backendService.getCollection('documentMaster', query);
    }
    else if (period == 'Active') {
      let query = [where('status', '==', 'Active'), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])]
      return this.backendService.getCollection('documentMaster', query);
    }
    else if (period == 'both') {
      let query = [where('status', 'in', ['Active', 'Inactive']), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])]
      return this.backendService.getCollection('documentMaster', query);
    }
    return this.backendService.getCollection('documentMaster');

  }

  getVehicles() {
    let query = [where('status', '==', 'Active'), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])]
    return this.backendService.getCollection('vehicleMaster',query);
    // return this.backendService.getAllVehicleMasterOfLoggedInUser("Active");
  }

  getAllDocumentSchedules(period: string = '') {

    if (period && period === '90days') {
      // const today = new Date();
      // const ninetyDaysFromToday = new Date();
      // ninetyDaysFromToday.setDate(today.getDate() + 90);


      // const todayTimestamp = Timestamp.fromDate(today);
      // const ninetyDaysTimestamp = Timestamp.fromDate(ninetyDaysFromToday);

      // const query = [
      //   where('status', '==', 'Active'),
      //   where('isSampleMode', 'in', [this.backendService.isSampleMode.value.isSampleMode, 'both']),
      //   where('nextRenewal', '>=', todayTimestamp),
      //   where('nextRenewal', '<=', ninetyDaysTimestamp)
      // ];

      // return this.backendService.getCollection<DocumentSchedule>('documentSchedule', query);

      const today = new Date();
      const todayTimestamp = today.getTime(); // Current timestamp in milliseconds
      const next90DaysTimestamp = new Date(today.setDate(today.getDate() + 90)).getTime();

      const query = [where('nextRenewal.seconds', '>=', Math.floor(todayTimestamp / 1000)),
      where('nextRenewal.seconds', '<=', Math.floor(next90DaysTimestamp / 1000))]

      return this.documentSchedules$ = this.backendService.getCollection<DocumentSchedule>('documentSchedule', query);
    }

    return this.documentSchedules$ = this.backendService.getCollection<DocumentSchedule>('documentSchedule');
  }

  getDocumentSchedules() {
    this.docSchedules$ = this.backendService.getCollection('documentSchedule');
    return this.docSchedules$;
  }

  getAllDocumentRenewals() {
    let query = [orderBy('receiptDate', 'desc'), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
    return this.documentRenewals$ = this.backendService.getCollection('documentRenewal', query);
  }

  getAllFileUpload() {
    return this.backendService.getCollection('fileUpload');
  }

  getAllEmployees(): Observable<EmployeeMaster[]> {
    return this.backendService.getCollection<EmployeeMaster>('employeeMaster');
  }

  getDocumentRenewalByVehicleIdAndDocumentMasterId(vehicleId: any, docMasterId: any) {
    return this.backendService.getCollection<DocumentRenewalModel>('documentRenewal', [where('vehicleId', '==', vehicleId), where('docMasterId', '==', docMasterId)]);
  }

  // getDocumentRenewalByVehicleIdAndDocumentMasterIdWithReceiptDate(vehicleId: any, docMasterId: any, receiptDate:any) {
  //   console.log("vehicleId",vehicleId);
  //   console.log("docMasterId",docMasterId);
  //   console.log("receiptDate",receiptDate);
  //   console.log("receiptDate",receiptDate.toDate());
  //   return this.backendService.getCollection<DocumentRenewalModel>('documentRenewal', [where('vehicleId', '==', vehicleId), where('docMasterId', '==', docMasterId), where('receiptDate', '<=', receiptDate.toDate()),orderBy('receiptDate', 'desc')]);
  // }

  getDocumentRenewalByVehicleIdAndDocumentMasterIdWithReceiptDate(vehicleId: any, docMasterId: any, receiptDate: Timestamp) {
    console.log("vehicleId", vehicleId);
    console.log("docMasterId", docMasterId);
    console.log("receiptDate", receiptDate);

    // Create a Timestamp from the receiptDate parameter if it is not already a Timestamp
    const receiptTimestamp = receiptDate instanceof Timestamp ? receiptDate.toDate() : receiptDate;

    return this.backendService.getCollection<DocumentRenewalModel>('documentRenewal', [
      where('vehicleId', '==', vehicleId),
      where('docMasterId', '==', docMasterId),
      where('receiptDate', '<=', receiptTimestamp)
    ]);
  }

  getDocumentScheduleByVehicleIdAndDocumentMasterId(vehicleId: string, docMasterId: string) {
    // return this.backendService.getCollection<DocumentSchedule>('documentSchedule', [where('vehicleId', '==', vehicleId), where('docMasterId', '==', docMasterId)]);
    return this.backendService.getCollection('documentSchedule', [where('vehicleId', '==', vehicleId), where('docMasterId', '==', docMasterId)]);
  }

  getScheduleByVehIdAndDocIdAndType(vehicleId: string, docMasterId: string, type: string) {
    console.log("vehicleId,docMasterId,type", vehicleId, docMasterId, type)
    // return this.backendService.getCollection<DocumentSchedule>('documentSchedule', [where('vehicleId', '==', vehicleId), where('docMasterId', '==', docMasterId)]);
    return this.backendService.getCollection('documentSchedule', [where('vehicleId', '==', vehicleId), where('docMasterId', '==', docMasterId), where('type', '==', type)]);
  }

  getDocumentsWithVehicleId(vehicleId: string) {
    return this.backendService.getCollection('documentRenewal', [where('vehicleId', '==', vehicleId)]);
  }

  getDocumentRenewal(docRenewalId: string) {
    return this.backendService.getDocument('documentRenewal', docRenewalId);
  }

  updateDocumentScheduleByVehicleIdAndDocumentMasterId(id: string, formData: any) {
    // const queries = [where("vehicleId", "==",vehicleId),where('docMasterId', '==', docMasterId)];
    // const querySnapshot = await getDocs(query(
    //   collection(this.db, 'accounts', localStorage.getItem('AID'), 'documentSchedule'),
    //   where('vehicleId', '==', vehicleId),
    //   where('docMasterId', '==', docMasterId)
    // ));
    console.log("id______--", id);
    console.log("updateDocumentSchedule", formData);


    const activityObj = {
      module: 'document',
      page: 'documenSchedule',
      action: 'update',
      title: formData.logDesc ? formData.logDesc : null,
      documentId: id,
    };

    this.backendService.updateDocumentNew('documentSchedule', id, formData, activityObj).then(() => {
      this.toasterService.showToasterWithAction(
        'Document Schedule Update',
        'Ok'
      );
      return true;
    })
      .catch(error => {
        console.error('updateAuthorizarionRole error', error);
        this.toasterService.showToasterWithAction(
          'Document Schedule Update Failed',
          'Ok'
        );
        return false;
      })
  }

  // Create Document Renewal
  createDocumentRenewal(formData: DocumentRenewalModel, logDesc: string) {
    console.log('createDocumentRenewal', formData);
    const activityObj = {
      module: 'document',
      page: 'documenRenewal',
      action: 'create',
      title: logDesc,
    };
    this.toasterService.showLoader('Creating...');
    return this.backendService
      .addDocumentNew('documentRenewal', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('createDocumentRenewal success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Document Renewal Created');
        return true;
      })
      .catch((error: any) => {
        console.error('createDocumentRenewal error', error);
        this.toasterService.showToasterWithAction(
          'Document Renewal Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  // Update Document Renewal
  updateDocumentRenewal(docRenewalId: string, formData: any, logDesc: string) {
    console.log('updateDocumentRenewal', formData);
    const activityObj = {
      module: 'document',
      page: 'documenRenewal',
      action: 'update',
      title: logDesc,
      documentId: docRenewalId,
    };

    console.log("form123", docRenewalId, formData, activityObj);


    this.toasterService.showLoader('Updating...');
    return this.backendService
      .updateDocumentNew('documentRenewal', docRenewalId, formData, activityObj)
      .then(() => {
        console.log('updateDocumentRenewal success');
        this.toasterService.closeLoader();
        this.toasterService.success('Document Renewal Updated');
        return true;
      })
      .catch(error => {
        console.error('updateDocumentRenewal error', error);
        this.toasterService.showToasterWithAction(
          'Document Renewal Update Failed',
          'Ok'
        );
        return false;
      });
  }

  // Delete Document Renewal
  deleteDocumentRenewal(docRenewalId: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'document',
      page: 'documenRenewal',
      action: 'delete',
      title: 'Delete document renewal',
      documentId: docRenewalId
    };
    return this.backendService.deleteDocumentNew('documentRenewal', docRenewalId, activityObj).then(() => {
      this.toasterService.closeLoader();
      this.toasterService.success('Document Renewal Deleted');
      return true;
    }).catch(() => {
      this.toasterService.showToasterWithAction(
        'Document Renewal Deletion Failed',
        'Ok'
      );
      return false;
    });
  }

  // Delete Document Renewal
  deleteDocumentSchedule(data: any) {
    this.toasterService.showLoader('Deleting...');

    // const activityObj = {
    //   module: 'document',
    //   page: 'documenSchedule',
    //   action: 'delete',
    //   title: 'Delete document Schedule',
    //   documentId: data?.id ?? null
    // };

    let queries = [where('vehicleId', '==', data?.vehicleId), where('docMasterId', '==', data?.docMasterId), where('type', '==', data?.documentType)]

    return this.backendService.deleteDocument('documentSchedule', data?.id, queries).then(() => {
      this.toasterService.closeLoader();
      this.toasterService.success('Document Renewal Deleted');
      return true;
    }).catch(() => {
      this.toasterService.showToasterWithAction(
        'Document Renewal Deletion Failed',
        'Ok'
      );
      return false;
    });
  }

  // Download file
  downloadFile(url: string): Observable<Blob> {
    return this.http.get(url, { responseType: 'blob' });
  }

  // Share File With User
  sharedFileWithUsers(formData: ShareFileWithUser, logDesc: string) {
    console.log('sharedFileWithUsers', formData);
    const activityObj = {
      module: 'document',
      page: 'documentFileManager',
      action: 'create',
      title: logDesc,
    };
    this.toasterService.showLoader('Creating...');
    return this.backendService
      .addDocumentNew('sharedFileWithUsers', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('sharedFileWithUsers success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('File shared with users successfully');
        return true;
      })
      .catch((error: any) => {
        console.error('createDocumentRenewal error', error);
        this.toasterService.showToasterWithAction(
          'File sharing with users Failed',
          'Ok'
        );
        return false;
      });
  }
}