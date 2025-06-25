import { Injectable } from '@angular/core';
import { BackendService } from '../../shared/services/backend.service';
import { DocumentReference, where } from '@angular/fire/firestore';
import { ToasterService } from '../../shared/services/toaster.service';
import { Observable } from 'rxjs';
import { DocumentData } from '@angular/fire/firestore';
import { DocumentSchedule } from 'src/app/shared/interfaces/document-schedule';

@Injectable({
  providedIn: 'root',
})
export class DocumentScheduleService {
  documentMaster$: Observable<DocumentData[]>;
  documentSchedules$: Observable<DocumentData[]>;
  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) { }


  //get documentMaster
  /**
   * Gets the data for document master
   * @returns Observable of documents
   * @example
   * getAllDocumentMaster().subscribe((document) => {
   * console.log('getAllDocumentMaster', document);
   * });
   *
   * */
  getAllDocumentMaster() {
    this.documentMaster$ = this.backendService.getCollection('documentMaster');
    return this.documentMaster$;
  }

  //get documentMaster
  /**
   * Gets the data for document master
   * @returns Observable of documents
   * @example
   * getAllDocumentMaster().subscribe((document) => {
   * console.log('getAllDocumentMaster', document);
   * });
   *
   * */
  getAllDocuments() {
    this.documentSchedules$ = this.backendService.getCollection('documentSchedule');
    return this.documentSchedules$;
  }

  // getDocumentsWithVehicleId(vehicleId: string, type: string = '') {

  //   if (type === "active") {
  //     const queries = [where('vehicleId', '==', vehicleId), where('status', '==', 'Active')]
  //     return this.backendService.getCollection('documentSchedule', queries);
  //   }
  //   if (type === "both") {
  //     const queries = [where('vehicleId', '==', vehicleId), where('status', 'in', ['Active', 'Inactive'])]
  //     return this.backendService.getCollection('documentSchedule', queries);
  //   }

  //   const queries = [where('vehicleId', '==', vehicleId)]
  //   return this.backendService.getCollection('documentSchedule', queries);
  // }

  getDocumentsWithVehicleId(vehicleId: string, type: string = '') {
    let queries = [where('vehicleId', '==', vehicleId), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];

    // if (type === "Active") {
    //   queries.push(where('status', '==', 'Active'));
    // } else if (type === "both") {
    //   queries.push(where('status', 'in', ['Active', 'Inactive']));
    // }

    return this.backendService.getCollection('documentSchedule', queries);
  }

  checkDocumentExists(vehicleId: string, docMasterId: string) {
    console.log("vehicleId", vehicleId);
    console.log("docMasterId", docMasterId);

    return this.backendService.getCollection('documentSchedule', [where('vehicleId', '==', vehicleId), where('docMasterId', '==', docMasterId)]);
  }

  getDocMasterIdOfDocumentScheduleByVehicleId(vehicleId: string, type?: string) {
    let queries = [where('vehicleId', '==', vehicleId), where('isSampleMode', 'in', [this.backendService.isSampleMode.value.isSampleMode, 'both'])]
    if (type === "Active") {
      queries.push(where('status', '==', 'Active'))
    }
    if (type === "both") {
      queries.push(where('status', 'in', ['Active', 'Inactive']))
    }

    return this.backendService.getCollection('documentSchedule', queries);
  }

  getDocumentSchedule(docId: string) {
    return this.backendService.getDocument('documentSchedule', docId);
  }

  // Create Document Schedule
  // createDocumentSchedule(formData: DocumentSchedule, logDesc: string) {
  async createDocumentSchedule(formData: any, logDesc: string) {
    console.log('createDocumentSchedule', formData);
    const activityObj = {
      module: 'document',
      page: 'documentSchedule',
      action: 'create',
      title: logDesc
    };
    this.toasterService.showLoader('Creating...');
    return this.backendService
      .addDocumentNew('documentSchedule', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('createDocumentSchedule success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Document Schedule Created');
        return true;
      })
      .catch(error => {
        console.error('createDocumentSchedule error', error);
        this.toasterService.showToasterWithAction(
          'Document Schedule Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  // Update Document Schedule
  async updateDocumentSchedule(docId: string, formData: DocumentSchedule, logDesc: string) {
    console.log('updateDocumentSchedule', formData);
    console.log('docId', docId);
    console.log('logDesc', logDesc);
    const activityObj = {
      module: 'document',
      page: 'documentSchedule',
      action: 'update',
      title: logDesc ? logDesc : null,
      documentId: docId,
    };
    this.toasterService.showLoader('Updating...');
    return this.backendService
      .updateDocumentNew('documentSchedule', docId, formData, activityObj)
      .then((result) => {
        console.log("result", result);
        console.log('updateDocumentSchedule success');
        this.toasterService.closeLoader();
        this.toasterService.success('Document Schedule Updated');
        return true;
      })
      .catch(error => {
        console.error('updateDocumentSchedule error', error);
        this.toasterService.showToasterWithAction(
          'Document Schedule Update Failed',
          'Ok'
        );
        return false;
      });
  }

  // Delete Document Schedule
  // deleteDocumentSchedule(documentId: string) {
  //   const activityObj = {
  //     module: 'document',
  //     page: 'documenSchedule',
  //     action: 'delete',
  //     title: 'Delete document schedule',
  //     documentId: documentId
  //   };
  //   this.toasterService.showLoader('Deleting...');
  //   return this.backendService.addDocumentNew('documentSchedule', documentId, activityObj).then(() => {
  //     this.toasterService.closeLoader();
  //     this.toasterService.success('Document Schedule Deleted');
  //     return true;
  //   }).catch(() => {
  //     this.toasterService.showToasterWithAction(
  //       'Document Schedule Deletion Failed',
  //       'Ok'
  //     );
  //     return false;
  //   });
  // }

  // Delete Document Renewal
  async deleteDocumentSchedule(docRenewalId: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'document',
      page: 'documentSchedule',
      action: 'delete',
      title: 'Delete document Schedule',
      documentId: docRenewalId
    };
    // return this.backendService.deleteDocumentNew('documentRenewal', docRenewalId, activityObj).then(() => {
    return this.backendService.deleteDocumentNew('documentSchedule', docRenewalId, activityObj).then(() => {
      this.toasterService.closeLoader();
      this.toasterService.success('Document Schedule Deleted');
      return true;
    }).catch(() => {
      this.toasterService.showToasterWithAction(
        'Document Schedule Deletion Failed',
        'Ok'
      );
      return false;
    });
  }

  async deleteDocumentScheduleWithFlag(docRenewalId: string, formData: any) {
    formData['status'] = 'Delete';
    console.log('update document Schedule', formData, docRenewalId);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'document',
      // page: 'locationMaster',
      page: 'documentSchedule',
      action: 'delete',
      title: "Delete document Schedule",
      documentId: docRenewalId,
    };

    return this.backendService
      .updateDocumentNew('documentSchedule', docRenewalId, formData, activityObj)
      .then(() => {
        console.log('documenSchedule success');
        this.toasterService.closeLoader();
        this.toasterService.success('Documen Schedule Deleted');
        return true;
      })
      .catch(error => {
        console.error('update document Schedule error', error);
        this.toasterService.showToasterWithAction(
          'Document Schedule Deleted Failed',
          'Ok'
        );
        return false;
      });
  }
}
