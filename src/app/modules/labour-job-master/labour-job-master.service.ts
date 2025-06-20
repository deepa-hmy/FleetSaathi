import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference, where, orderBy } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { LabourJobMaster } from 'src/app/shared/interfaces/labour-job-master';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class LabourJobMasterService {
  labourJobMaster$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.getAllLabourJobMaster();
  }

  // create labourJobMaster
  /**
   * Creates a new Labour Job Master
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createLabourJobMaster(formData: LabourJobMaster) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'labourJob',
      action: 'create',
      title: formData.jobName,
    };
    //check if duplicate job name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'labourJobMaster',
    //   'jobName',
    //   formData.jobName
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Labour Job Creation Failed: Duplicate Labour Job Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .addDocumentNew('labourJobMaster', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('labourJobMaster success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Labour Job Master Created');
        return true;
      })
      .catch(error => {
        console.error('labourJobMaster error', error);
        this.toasterService.showToasterWithAction(
          'Labour Job Master Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  // get labourJobMaster
  /**
   * Gets the data for labour job master
   * @returns Observable of labour job
   * */
  // getAllLabourJobMaster() {
  //   // this.labourJobMaster$ =
  //   //   this.backendService.getCollection('labourJobMaster');
  //   // return this.labourJobMaster$;
  //   try {
  //     const queries = [where('status', 'in', ['Active', 'Inactive'])];
  //     this.labourJobMaster$ = this.backendService.getCollection(
  //       'labourJobMaster', queries
  //     );
  //     return this.labourJobMaster$;

  //   } catch (error) {

  //     throw error;

  //   }
  // }

  // getAllLabourJobMaster(type?: string) {
  //   try {
  //     const queries = [
  //       where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"]),orderBy('jobName','asc')
  //     ];

  //     if (type === "active") {
  //       queries.push(where('status', '==', 'Active'));
  //     } else if (type === "both") {
  //       queries.push(where('status', 'in', ['Active', 'Inactive']));
  //     }

  //     this.labourJobMaster$ = this.backendService.getCollection('labourJobMaster', queries.length ? queries : undefined);
  //     return this.labourJobMaster$;

  //   } catch (error) {
  //     throw error;
  //   }
  // }

  getAllLabourJobMaster(type?: string) {
    try {
      // Array for where conditions
      let whereClauses = [
        where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"])
      ];

      if (type === "Active") {
        whereClauses.push(where("status", "==", "Active"));
      } else if (type === "both") {
        whereClauses.push(where("status", "in", ["Active", "Inactive"]));
      }

      // Fetch the collection with filters
      this.labourJobMaster$ = this.backendService.getCollection("labourJobMaster", [
        ...whereClauses, // Spread where conditions first
        orderBy("jobName", "asc") // OrderBy must always be at the end
      ]);

      return this.labourJobMaster$;
    } catch (error) {
      throw error;
    }
  }




  // get labourJobMaster
  /**
   * Gets the data for a labour job master
   * @param id - The id of the labour job
   * @returns Observable of labour job
   * */
  getLabourJobMaster(id: string) {
    return this.backendService.getDocument('labourJobMaster', id);
  }

  // update labourJobMaster
  /**
   * Updates an existing labour job master
   * @param id - The id of labour job to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updateLabourJobMaster(id: string, formData: LabourJobMaster
    , newactivityObjData: any,
    currentactivityObjData: any) {
    console.log('updateLabourJobMaster', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'labourJob',
      action: 'update',
      title: formData.jobName,
      documentId: id,
    };

    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData

    }
    //check if duplicate labour job name name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'labourJobMaster',
    //   'jobName',
    //   formData.jobName,
    //   id
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Labour Job Updation Failed: Duplicate Labour Job Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .updateDocumentNew('labourJobMaster', id, formData, activityObj, activityCompareData)
      .then(() => {
        console.log('updateLabourJobMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Labour Job Master Updated');
        return true;
      })
      .catch(error => {
        console.error('updateLabourJobMaster error', error);
        this.toasterService.showToasterWithAction(
          'Labour Job Master Update Failed',
          'Ok'
        );
        return false;
      });
  }

  //delete labourJobMaster
  /**
   * Deletes an existing labour job master
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  // deleteLabourJobMaster(id: string, name: string) {
  //   this.toasterService.showLoader('Deleting...');
  //   const activityObj = {
  //     module: 'master',
  //     page: 'labourJob',
  //     action: 'delete',
  //     title: name,
  //     documentId: id,
  //   };
  //   return this.backendService
  //     .deleteDocumentNew('labourJobMaster', id, activityObj)
  //     .then(() => {
  //       console.log('deleteLabourJobMaster success');
  //       this.toasterService.closeLoader();
  //       this.toasterService.success('Labour Job Master Deleted');
  //       return true;
  //     })
  //     .catch(error => {
  //       console.error('deleteLabourJobMaster error', error);
  //       this.toasterService.showToasterWithAction(
  //         'Labour Job Master Delete Failed',
  //         'Ok'
  //       );
  //       return false;
  //     });
  // }
  async deleteLabourJobMasterWithFlag(id: string, formData: any) {
    formData['status'] = 'Delete'
    console.log('updateLabourJobMaster', formData, id);
    this.toasterService.showLoader('Updating...');

    const activityObj = {
      module: 'master',
      page: 'labourJob',
      action: 'delete',
      title: formData.name,
      documentId: id,
    };

    return this.backendService
      .updateDocumentNew('labourJobMaster', id, formData, activityObj)
      .then(() => {
        console.log('updateLabourJobMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Labour Job Master Deleted');
        return true;
      })
      .catch(error => {
        console.error('updateLabourJobMaster error', error);
        this.toasterService.showToasterWithAction(
          'Labour Job Master Deleted Failed',
          'Ok'
        );
        return false;
      });
  }
}
