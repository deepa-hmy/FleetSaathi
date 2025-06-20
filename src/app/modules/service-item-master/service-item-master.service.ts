import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference, orderBy, where } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { ServiceCategoryMaster } from 'src/app/shared/interfaces/service-category-master';
import { ServiceItemMaster } from 'src/app/shared/interfaces/service-item-master';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class ServiceItemMasterService {
  serviceItemMaster$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.getAllItemMaster();
  }

  // create serviceItem
  /**
   * Creates a new Service Item Master
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createItemMaster(formData: ServiceItemMaster) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'serviceItem',
      action: 'create',
      title: formData.itemName,
    };
    //check if duplicate name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'serviceItemMaster',
    //   'itemName',
    //   formData.itemName
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Service Item Creation Failed: Duplicate Service Item Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .addDocumentNew('serviceItemMaster', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('serviceItem success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Service Item Master Created');
        return true;
      })
      .catch(error => {
        console.error('serviceItem error', error);
        this.toasterService.showToasterWithAction(
          'Service Item Master Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  // get serviceItem
  /**
   * Gets the data for service item master
   * @returns Observable of service item
   * */
  // getAllItemMaster(type: any = null) {
  //   // this.serviceItemMaster$ =
  //   //   this.backendService.getCollection('serviceItemMaster');
  //   // return this.serviceItemMaster$;
  //   try {
  //     if (type == 'Active') {
  //       const queries = [
  //         // orderBy('itemName','asc'),
  //         where('status', '==', 'Active')
  //       ];
  //       this.serviceItemMaster$ = this.backendService.getCollection(
  //         'serviceItemMaster', queries
  //       );
  //       return this.serviceItemMaster$;
  //     }
  //     else {
  //       const queries = [where('status', 'in', ['Active', 'Inactive'])];
  //       this.serviceItemMaster$ = this.backendService.getCollection(
  //         'serviceItemMaster', queries
  //       );
  //       return this.serviceItemMaster$;
  //     }


  //   } catch (error) {

  //     throw error;

  //   }
  // }

  getAllItemMaster(type?: string) {
    try {
      const whereClauses = [
        where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"])
      ];

      if (type === "Active") {
        whereClauses.push(where("status", "==", "Active"));
      } else if (type === "both") {
        whereClauses.push(where("status", "in", ["Active", "Inactive"]));
      }

      this.serviceItemMaster$ = this.backendService.getCollection(
        "serviceItemMaster", [
        ...whereClauses, // Spread where conditions first
        orderBy("itemName", "asc") // OrderBy must always be at the end
      ]
      );

      return this.serviceItemMaster$;
    } catch (error) {
      throw error;
    }
  }


  getAllItemMasterForReports(type?: string) {
    try {    
      const whereClauses = [
        where("isSampleMode", "in", ["On", "both","Off"])
      ];

      // if (type === "Active") {
      //   whereClauses.push(where("status", "==", "Active"));
      // } else if (type === "both") {
      //   whereClauses.push(where("status", "in", ["Active", "Inactive"]));
      // }

      this.serviceItemMaster$ = this.backendService.getCollection(
        "serviceItemMaster",
         whereClauses
      );

      return this.serviceItemMaster$;
    } catch (error) {
      throw error;
    }
  }


  // get serviceItem
  /**
   * Gets the data for a service item master
   * @param id - The id of the service item
   * @returns Observable of service item
   * */
  getItemMaster(id: string) {
    return this.backendService.getDocument('serviceItemMaster', id);
  }

  // update serviceItem
  /**
   * Updates an existing service item master
   * @param id - The id of service item to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updateItemMaster(id: string, formData: ServiceItemMaster,
    newactivityObjData: any, currentactivityObjData: any) {
    console.log('updateServiceItemMaster', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'serviceItem',
      action: 'update',
      title: formData.itemName,
      documentId: id,
    };
    let activityCompareData = {
      newactivityObjData, currentactivityObjData
    }
    //check if duplicate service item name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
      'serviceItemMaster',
      'itemName',
      formData.itemName,
      id
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Service Item Updation Failed: Duplicate Service Item Name',
        'Ok'
      );
      return false;
    }
    return this.backendService
      .updateDocumentNew('serviceItemMaster', id, formData, activityObj, activityCompareData)
      .then(() => {
        console.log('serviceItemMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Service Item Master Updated');
        return true;
      })
      .catch(error => {
        console.error('serviceItemMaster error', error);
        this.toasterService.showToasterWithAction(
          'Service Item Master Update Failed',
          'Ok'
        );
        return false;
      });
  }

  //delete serviceItem
  /**
   * Deletes an existing service item master
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  // deleteItemMaster(id: string, name: string) {
  //   this.toasterService.showLoader('Deleting...');
  //   const activityObj = {
  //     module: 'master',
  //     page: 'serviceItem',
  //     action: 'delete',
  //     title: name,
  //     documentId: id,
  //   };
  //   return this.backendService
  //     .deleteDocumentNew('serviceItemMaster', id, activityObj)
  //     .then(() => {
  //       console.log('deleteServiceItemMaster success');
  //       this.toasterService.closeLoader();
  //       this.toasterService.success('Service Item Master Deleted');
  //       return true;
  //     })
  //     .catch(error => {
  //       console.error('deleteServiceITemMaster error', error);
  //       this.toasterService.showToasterWithAction(
  //         'Service Item Master Delete Failed',
  //         'Ok'
  //       );
  //       return false;
  //     });
  // }
  async deleteItemMasteWithFlag(id: string, formData: any) {
    formData['status'] = 'Delete'
    console.log('updateServiceItemMaster', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'serviceItem',
      action: 'delete',
      title: formData.itemName,
      documentId: id,
    };

    return this.backendService
      .updateDocumentNew('serviceItemMaster', id, formData, activityObj)
      .then(() => {
        console.log('updateServiceItemMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('ServiceItemMaster Deleted');
        return true;
      })
      .catch(error => {
        console.error('updateServiceItemMaster error', error);
        this.toasterService.showToasterWithAction(
          'Service Item Master Deleted Failed',
          'Ok'
        );
        return false;
      });
  }
}
