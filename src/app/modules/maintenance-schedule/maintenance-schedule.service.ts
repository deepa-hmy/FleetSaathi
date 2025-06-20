import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference, where } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { MaintenanceSchedule, MaintenanceScheduleList } from 'src/app/shared/interfaces/maintenance-schedule';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class MaintenanceScheduleService {
  maintenanceSchedule$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.getAllMaintenanceSchedule();



  }

  // get maintenanceSchedule
  /**
   * Gets the data for service maintenance schedule
   * @returns Observable of maintenance schedule
   * */
  // getAllMaintenanceSchedule() {
  //   this.maintenanceSchedule$ = this.backendService.getCollection(
  //     'maintenanceSchedule'
  //   );
  //   return this.maintenanceSchedule$;
  // }

  getAllMaintenanceSchedule(type?: string) {
    let query = [
      where('isSampleMode', 'in', [this.backendService.isSampleMode.value?.isSampleMode, 'both']),
    ];

    if (type === "Active") {
      query.push(where('status', '==', 'Active'));
    } else if (type === "both") {
      query.push(where('status', 'in', ['Active', 'Inactive']));
    }

    this.maintenanceSchedule$ = this.backendService.getCollection(
      'maintenanceSchedule', query
    );
    return this.maintenanceSchedule$;
  }


  // create maintenanceSchedule
  /**
   * Creates a Maintenance Schedule
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createMaintenanceSchedule(formData: MaintenanceScheduleList) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'maintenanceSchedule',
      action: 'create',
      title: formData.selectedVehicle,
    };
    //check if duplicate name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'maintenanceSchedule',
    //   'vehicleName',
    //   formData.vehicleName
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Maintenance Schedule Creation Failed: Duplicate Schedule Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .addDocumentNew('maintenanceSchedule', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('Service Schedule success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Service Schedule Created');
        return true;
      })
      .catch(error => {
        console.error('Service Schedule error', error);
        this.toasterService.showToasterWithAction(
          'Service Schedule Creation Failed',
          'Ok'
        );
        return false;
      });
  }
  async createMaintenanceSchedule2(formData: MaintenanceSchedule) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'maintenanceSchedule',
      action: 'create',
      title: formData.selectedVehicle,
    };
    //check if duplicate name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'maintenanceSchedule',
    //   'vehicleName',
    //   formData.vehicleName
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Maintenance Schedule Creation Failed: Duplicate Schedule Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .addDocumentNew('testingMaintenanceSchedule', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('Service Schedule success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Service Schedule Created');
        return true;
      })
      .catch(error => {
        console.error('Service Schedule error', error);
        this.toasterService.showToasterWithAction(
          'Service Schedule Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  // get maintenanceVehicle
  /**
   * Gets the data for a maintenance schedule master
   * @param id - The id of the maintenance schedule
   * @returns Observable of maintenance schedule
   * */
  getMaintenanceSchedule(id: string) {
    return this.backendService.getDocument('maintenanceSchedule', id);
  }



  // getMaintenanceScheduleWithVehicleId(vehicleId: string) {

  //   // if (type) {
  //   //   let query = [
  //   //     where('selectedVehicle', '==', vehicleId),
  //   //     where('status', 'in', ['Active', 'Inactive']) // Querying the `status` field in the array
  //   //   ];
  //   //   // return this.backendService.getCollection('maintenanceSchedule', query);
  //   //   return this.backendService.getCollection('testingMaintenanceSchedule', query);
  //   // }

  //   let query = [
  //     where('selectedVehicle', '==', vehicleId),
  //     where('status', 'in', ['Active', 'Inactive']) // Querying the `status` field in the array
  //   ];
  //   return this.backendService.getCollection('maintenanceSchedule', query);
  //   // return this.backendService.getCollection('testingMaintenanceSchedule', query);
  //   // this.maintenanceSchedulewithId$ =  return this.maintenanceSchedulewithId$;
  // }

  getMaintenanceScheduleWithVehicleId(vehicleId: string, type?: string) {
    try {
      const queries = [where("selectedVehicle", "==", vehicleId),where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];

      if (type === "Active") {
        queries.push(where("status", "==", "Active"));
      } else if (type === "both") {
        queries.push(where("status", "in", ["Active", "Inactive"]));
      } 

      return this.backendService.getCollection("maintenanceSchedule", queries);
    } catch (error) {
      throw error;
    }
  }


  // update maintenanceSchedule
  /**
   * Updates an existing maintenance schedule master
   * @param id - The id of maintenance schedule to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updateMaintenanceSchedule(
    id: string,
    formData: MaintenanceScheduleList,
    newactivityObjData: any,
    currentactivityObjData: any
  ) {
    console.log('updateMaintenanceSchedule', id, formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'maintenanceSchedule',
      action: 'update',
      title: formData.selectedVehicle,
      documentId: id,
    };
    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData
    }
    //check if duplicate maintenance template name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'maintenanceSchedule',
    //   'templateName',
    //   formData.templateName,
    //   id
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Maintenance Schedule Updation Failed: Duplicate Maintenance Schedule Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .updateDocumentNew('maintenanceSchedule', id, formData, activityObj, activityCompareData)
      .then(() => {
        console.log('maintenanceSchedule success');
        this.toasterService.closeLoader();
        this.toasterService.success('Service Schedule Updated');
        return true;
      })
      .catch(error => {
        console.error('Service Schedule error', error);
        this.toasterService.showToasterWithAction(
          'Service Schedule Update Failed',
          'Ok'
        );
        return false;
      });
  }
  async updateMaintenanceSchedule2(
    id: string,
    formData: MaintenanceScheduleList,
    newactivityObjData: any,
    currentactivityObjData: any
  ) {
    console.log('updateMaintenanceSchedule', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'maintenanceSchedule',
      action: 'update',
      title: formData.selectedVehicle,
      documentId: id,
    };
    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData
    }
    //check if duplicate maintenance template name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'maintenanceSchedule',
    //   'templateName',
    //   formData.templateName,
    //   id
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Maintenance Schedule Updation Failed: Duplicate Maintenance Schedule Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .updateDocumentNew('testingMaintenanceSchedule', id, formData, activityObj, activityCompareData)
      .then(() => {
        console.log('maintenanceSchedule success');
        this.toasterService.closeLoader();
        this.toasterService.success('Service Schedule Updated');
        return true;
      })
      .catch(error => {
        console.error('Service Schedule error', error);
        this.toasterService.showToasterWithAction(
          'Service Schedule Update Failed',
          'Ok'
        );
        return false;
      });
  }

  //delete maintenanceSchedule
  /**
   * Deletes an existing maintenance schedule
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  deleteMaintenanceSchedule(id: string, name: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'master',
      page: 'maintenanceSchedule',
      action: 'delete',
      title: name ?? null,
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('maintenanceSchedule', id, activityObj)
      .then(() => {
        console.log('deleteMaintenanceSchedule success');
        this.toasterService.closeLoader();
        this.toasterService.success('Service Schedule Deleted');
        return true;
      })
      .catch(error => {
        console.error('deleteMaintenanceSchedule error', error);
        this.toasterService.showToasterWithAction(
          'Service Schedule Delete Failed',
          'Ok'
        );
        return false;
      });
  }

  async deleteMaintenanceScheduleWithFlag(docRenewalId: string, formData: any) {
    formData['status'] = 'Delete';
    console.log('update document Schedule', formData, docRenewalId);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      // page: 'locationMaster',
      page: 'maintenanceSchedule',
      action: 'delete',
      title: formData.name,
      documentId: docRenewalId,
    };

    return this.backendService
      .updateDocumentNew('maintenanceSchedule', docRenewalId, formData, activityObj)
      .then(() => {
        console.log('maintenance Schedule success');
        this.toasterService.closeLoader();
        this.toasterService.success('maintenance Schedule Deleted');
        return true;
      })
      .catch(error => {
        console.error('update maintenance Schedule error', error);
        this.toasterService.showToasterWithAction(
          'maintenance Schedule Deleted Failed',
          'Ok'
        );
        return false;
      });
  }
  async deleteTestingMaintenanceScheduleWithFlag(docRenewalId: string, formData: any) {
    formData['status'] = 'Delete';
    console.log('update document Schedule', formData, docRenewalId);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      // page: 'locationMaster',
      page: 'maintenanceSchedule',
      action: 'delete',
      title: formData.name,
      documentId: docRenewalId,
    };

    return this.backendService
      .updateDocumentNew('testingMaintenanceSchedule', docRenewalId, formData, activityObj)
      .then(() => {
        console.log('maintenance Schedule success');
        this.toasterService.closeLoader();
        this.toasterService.success('maintenance Schedule Deleted');
        return true;
      })
      .catch(error => {
        console.error('update maintenance Schedule error', error);
        this.toasterService.showToasterWithAction(
          'maintenance Schedule Deleted Failed',
          'Ok'
        );
        return false;
      });
  }
}
