import { Injectable } from '@angular/core';
import { DocumentReference, where } from '@angular/fire/firestore';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class IssueTrackerService {
  constructor(
    public toasterService: ToasterService,
    public backendService: BackendService
  ) { }

  async createIssueProgessUpdates(formData: any) {
    this.toasterService.showLoader('Creating...');
    console.log('%c[DEBUG] SENDING DATA TO FIRESTORE:', 'color:blue;font-weight:bold;', formData);
    const activityObj = {
      module: 'maintenance',
      page: 'issueProgressUpdates',
      action: 'create',
      title: 'Fault Progress Updates',
    };
    return this.backendService
      .addDocumentNew('issueProgressUpdates', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        console.log('vendorMaster success', documentReference);
         console.log('%c[DEBUG] FIRESTORE CREATE SUCCESS:', 'color:green;font-weight:bold;', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Fault Progress Updates Created');
        return true;
      })
      // .catch(error => {
      //   console.error('creatVendorMaster error', error);
      //   this.toasterService.showToasterWithAction(
      //     'Fault Progress Update Master Creation Failed',
      //     'Ok'
      //   );
      //   return false;
      // });
      .catch(error => {
        console.error('%c[DEBUG] ISSUE CREATE ERROR CAUGHT IN SERVICE:', 'color:red;font-weight:bold;', error);

        // Log everything available in the error
        try {
          console.log('%c[DEBUG] error.code:', 'color:orange;', error?.code);
          console.log('%c[DEBUG] error.message:', 'color:orange;', error?.message);
          console.log('%c[DEBUG] error.name:', 'color:orange;', error?.name);
          console.log('%c[DEBUG] error.stack:', 'color:orange;', error?.stack);
        } catch (e) {
          console.log("Error logging failed:", e);
        }

        this.toasterService.showToasterWithAction(
          'Fault Progress Update Master Creation Failed',
          'Ok'
        );
        return false;
      });

  }

  // Get Issue Progress Updates
  /**
   * Gets the data for a Issue Progress Updates
   * @param id - The id of the Issue Progress Updates
   * @returns Observable of Issue Progress Updates
   * */
  getIssueProgressUpdates(id: string) {
    const queries = [where('issueId', '==', id)];
    return this.backendService.getDocumentsWithQuery(
      'issueProgressUpdates',
      queries
    );
  }

  getAllIssueProgressUpdates() {
    // const queries = [where('issueId', '==', id)];
    return this.backendService.getCollection(
      'issueProgressUpdates'
      // ,queries
    );
  }

  // update Issue Progress Updates
  /**
   * Updates an existing Issue Progress Updates
   * @param id - The id of Issue Progress Updates to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updateIssueProgressUpdates(id: string, formData: any) {
    console.log('updateIssueProgressUpdates', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'maintenance',
      page: 'issueProgressUpdates',
      action: 'update',
      title: formData.issueId,
      documentId: id,
    };
    return this.backendService
      .updateDocumentNew('issueProgressUpdates', id, formData, activityObj)
      .then(() => {
        console.log('IssueProgressUpdates success');
        this.toasterService.closeLoader();
        this.toasterService.success('IssueProgressUpdates Updated');
        return true;
      })
      .catch(error => {
        console.error('IssueProgressUpdates error', error);
        this.toasterService.showToasterWithAction(
          'IssueProgressUpdates Update Failed',
          'Ok'
        );
        return false;
      });
  }

  // update Vehicle Issue Entry and Add the faultStatus Feild in the Document Id Reference
  /**
   * Updates an existing Vehicle Issue Entry
   * @param id - The id of Issue Progress Updates to be updated
   * @param faultStatus - The data to be updated in Collection
   * @returns boolean - true if successful, false if failed
   */

  // const activityObj = {
  //   module: 'master',
  //   page: 'vehicleIssueEntry',
  //   action: 'update',
  //   title: faultStatus,
  //   documentId: id,
  // };
  async updateStatusOfFaults(id: string, data: any) {
    console.log('update Vehicle Issue Entry faultStatus', data, id);
    this.toasterService.showLoader('Updating...');
    return this.backendService
      .updateDoc('vehicleIssueEntry', id, data)
      .then(() => {
        console.log('vehicleIssueEntry success');
        this.toasterService.closeLoader();
        this.toasterService.success('vehicleIssueEntry Updated');
        return true;
      })
      .catch(error => {
        console.error('vehicleIssueEntry error', error);
        this.toasterService.showToasterWithAction(
          'vehicleIssueEntry Update Failed',
          'Ok'
        );
        return false;
      });
  }

  getAllfaultMaster() {
    return this.backendService.getCollection(
      'faultItems'
    );
  }

}
