import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference, orderBy, query, where } from '@angular/fire/firestore';
import { map, Observable } from 'rxjs';
import { InspectionItemMaster } from 'src/app/shared/interfaces/inspection-item-master';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class InspectionItemMasterService {
  inspectionItemMaster$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.getAllItemMaster();
  }

  // create inspectionItem
  /**
   * Creates a new Service Item Master
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createItemMaster(formData: InspectionItemMaster) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'inspectionItem',
      action: 'create',
      title: formData.itemName,
    };
    //check if duplicate name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'inspectionItemMaster',
    //   'itemName',
    //   formData.itemName
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Inspection Item Creation Failed: Duplicate Inspection Item Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .addDocumentNew('inspectionItemMaster', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('inspectionItem success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Service Item Master Created');
        return true;
      })
      .catch(error => {
        console.error('inspectionItem error', error);
        this.toasterService.showToasterWithAction(
          'Service Item Master Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  // get inspectionItem
  /**
   * Gets the data for service item master
   * @returns Observable of service item
   * */
  // getAllItemMaster(type?: string) {
  //   if (type) {
  //     if (type === "both") {
  //       let query = [
  //         // where(type, '==', true),
  //       // orderBy("itemName", "asc"),
  //       where("isSampleMode", "==", this.backendService.isSampleMode.value.isSampleMode),
  //       where('status', 'in', ['Active', 'Inactive'])];
  //       this.inspectionItemMaster$ = this.backendService
  //         .getCollection('inspectionItemMaster', query)
  //         .pipe(
  //           map((data: DocumentData[]) => {
  //             return data.sort((a, b) =>
  //               a['itemName'].localeCompare(b['itemName'])
  //             );
  //           })
  //         );
  //       return this.inspectionItemMaster$;
  //     } else if (type === "Active") {
  //       let query = [
  //         // where(type, '==', true),
  //       // orderBy("itemName", "asc"),
  //       where("isSampleMode", "==", this.backendService.isSampleMode.value.isSampleMode),
  //       where('status', '==', 'Active')];
  //       this.inspectionItemMaster$ = this.backendService
  //         .getCollection('inspectionItemMaster', query)
  //         .pipe(
  //           map((data: DocumentData[]) => {
  //             return data.sort((a, b) =>
  //               a['itemName'].localeCompare(b['itemName'])
  //             );
  //           })
  //         );
  //       return this.inspectionItemMaster$;
  //     } else {
  //       this.inspectionItemMaster$ = this.backendService
  //         .getCollection('inspectionItemMaster')
  //         .pipe(
  //           map((data: DocumentData[]) => {
  //             return data.sort((a, b) =>
  //               a['itemName'].localeCompare(b['itemName'])
  //             );
  //           })
  //         );
  //       return this.inspectionItemMaster$;
  //     }
  //   } else {
  //     this.inspectionItemMaster$ = this.backendService
  //       .getCollection('inspectionItemMaster')
  //       .pipe(
  //         map((data: DocumentData[]) => {
  //           return data.sort((a, b) =>
  //             a['itemName'].localeCompare(b['itemName'])
  //           );
  //         })
  //       );
  //     return this.inspectionItemMaster$;
  //   }
  // }

  getAllItemMaster(type?: string) {
    let query: any[] = [
      where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"]), orderBy('itemName', 'asc')
    ];

    // Determine the query based on type
    if (type === "Active") {
      query.push(where('status', '==', 'Active'));
    } else if (type === "both") {
      query.push(where('status', 'in', ['Active', 'Inactive']));
    }
    console.log("query", query);
    
    // Fetch data with query and sort by itemName
    this.inspectionItemMaster$ = this.backendService
      .getCollection('inspectionItemMaster', query)
    // .pipe(
    //   map((data: DocumentData[]) => {
    //     return data.sort((a, b) =>
    //       a['itemName'].localeCompare(b['itemName'])
    //     );
    //   })
    // );

    return this.inspectionItemMaster$;
  }


  // get inspectionItem
  /**
   * Gets the data for a service item master
   * @param id - The id of the service item
   * @returns Observable of service item
   * */
  getItemMaster(id: string) {
    return this.backendService.getDocument('inspectionItemMaster', id);
  }

  // update inspectionItem
  /**
   * Updates an existing service item master
   * @param id - The id of service item to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updateItemMaster(id: string, formData: InspectionItemMaster,
    newactivityObjData: any,
    currentactivityObjData: any) {
    console.log('updateInspectionItemMaster', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'inspectionItem',
      action: 'update',
      title: formData.itemName,
      documentId: id,
    };

    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData
    }
    //check if duplicate service item name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'inspectionItemMaster',
    //   'itemName',
    //   formData.itemName,
    //   id
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Inspection Item Updation Failed: Duplicate Inspection Item Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .updateDocumentNew('inspectionItemMaster', id, formData, activityObj, activityCompareData)
      .then(() => {
        console.log('inspectionItemMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Inspection Item Master Updated');
        return true;
      })
      .catch(error => {
        console.error('inspectionItemMaster error', error);
        this.toasterService.showToasterWithAction(
          'Inspection Item Master Update Failed',
          'Ok'
        );
        return false;
      });
  }

  //delete inspectionItem
  /**
   * Deletes an existing service item master
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  deleteItemMaster(id: string, name: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'master',
      page: 'inspectionItem',
      action: 'delete',
      title: name,
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('inspectionItemMaster', id, activityObj)
      .then(() => {
        console.log('deleteInspectionItemMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Inspection Item Master Deleted');
        return true;
      })
      .catch(error => {
        console.error('deleteServiceITemMaster error', error);
        this.toasterService.showToasterWithAction(
          'Inspection Item Master Delete Failed',
          'Ok'
        );
        return false;
      });
  }

  async deleteItemMasterWithFlag(id: string, formData: any) {
    formData['status'] = 'Delete';
    console.log('deleteinspectionItemMaster ', formData, id);
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'master',
      // page: 'locationMaster',
      page: 'inspectionItem',
      action: 'delete',
      title: formData.itemName,
      documentId: id,
    };

    return this.backendService
      .updateDocumentNew('inspectionItemMaster', id, formData, activityObj)
      .then(() => {
        console.log('locationMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Inspection Item Master Deleted');
        return true;
      })
      .catch(error => {
        console.error('deleteinspectionItemMaster error', error);
        this.toasterService.showToasterWithAction(
          'Inspection Item Master Deleted Failed',
          'Ok'
        );
        return false;
      });
  }
}
