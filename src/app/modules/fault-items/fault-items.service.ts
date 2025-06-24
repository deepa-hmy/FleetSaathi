import { Injectable } from '@angular/core';
import { DocumentData, documentId, DocumentReference, FieldPath, orderBy, where } from '@angular/fire/firestore';
import { BehaviorSubject, Observable } from 'rxjs';
import { FaultItemMaster } from 'src/app/shared/interfaces/fault-item';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root'
})
export class FaultItemsService {

  constructor(private backendService: BackendService, private toasterService: ToasterService) { }

  faultItems$: Observable<DocumentData[]>;
  category$: Observable<DocumentData[]>;
  faultTypesData$: Observable<DocumentData[]>;

  private faultTypesSubject = new BehaviorSubject<DocumentData[]>([]);
  faultTypes$ = this.faultTypesSubject.asObservable();

  // get FaultItems By Id
  /**
   * Gets the data for a fault items
   * @param id - The id of the fault items
   * @returns Observable of report issue entry
   * */
  getFaultItemsById(id: any) {
    let query = [where(documentId(), '==', id)]
    this.faultItems$ = this.backendService.getCollection('faultItems', query);
    return this.faultItems$

  }

  /*
    * Gets the data for Fault Items
    * @returns Observable of Fault Items
    * */
  // getAllFaultItems() {
  //   // this.faultItems$ = this.backendService.getCollection('faultItems');
  //   // return this.faultItems$
  //   try {
  //     const queries = [where('status', 'in', ['Active', 'Inactive'])];
  //     this.faultItems$ = this.backendService.getCollection(
  //       'faultItems', queries
  //     );
  //     return this.faultItems$;

  //   } catch (error) {

  //     throw error;

  //   }
  // }

  getAllFaultItems(type?: string) {
    try {
      const queries = [where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']), orderBy('faultType', 'asc')];

      if (type === 'Active') {
        queries.push(where('status', '==', 'Active'));
      }
      else if (type === "both") {
        queries.push(where('status', 'in', ['Active', 'Inactive']));
      }

      this.faultItems$ = this.backendService.getCollection(
        'faultItems',
        queries
      );

      return this.faultItems$;

    } catch (error) {
      console.error("Error fetching fault items:", error);
      throw error;
    }
  }


  /*
    * Gets the data for Fault Items
    * @returns Observable of Fault Items
    * */
  // getAllCategoryMaster(type: any = null) {
  //   let query = [where(type, '==', true), where("isSampleMode", "==", this.backendService.isSampleMode.value.isSampleMode)];
  //   this.category$ = this.backendService.getCollection('serviceCategoryMaster', query);
  //   return this.category$
  // }

  getAllCategoryMaster(type: any = null) {
    console.log("type", type);
    if (type == "Active") {
      let queries = [where('status', '==', 'Active'),
      where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']),
      orderBy('categoryName', 'asc')]
      this.category$ = this.backendService.
        getCollection('serviceCategoryMaster', queries);
      return this.category$;
    }
    if (type == "both") {
      let queries = [where('status', 'in', ['Active', 'Inactive']),
      where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']),
      orderBy('categoryName', 'asc')]
      this.category$ = this.backendService.
        getCollection('serviceCategoryMaster', queries);
      return this.category$;
    }
    if (type) {
      let query = [where(type, '==', true),
      orderBy("categoryName", "asc"),
      where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']),
      where('status', 'in', ['Active', 'Inactive'])];
      this.category$ = this.backendService
        .getCollection(
          'serviceCategoryMaster', query
        );
      return this.category$;
    }
    else {
      // let query = [where('status', 'in', ['Active', 'Inactive'])];
      this.category$ = this.backendService.getCollection(
        'serviceCategoryMaster'
      );
      return this.category$;

    }
  }

  /*
    * Gets the data for Fault Items
    * @returns Observable of Fault Items
    * */
  getAllFaultsTypes() {
    this.faultTypesData$ = this.backendService.getCollection('faultType');
    return this.faultTypesData$
  }

  /*
    * Gets the data for Fault Items
    * @returns Observable of Fault Items
    * */
  getFaultsTypesByID(id: any) {
    this.faultTypesSubject.next([]);
    console.log("categoryId id", id);

    let query = [where('optionFaultId', '==', id)]
    this.faultTypes$ = this.backendService.getCollection('faultType', query);
    return this.faultTypes$
  }


  async createaFaultItemMaster(formData: FaultItemMaster) {
    const activityObj = {
      module: 'master',
      page: 'faultItems',
      action: 'create',
      title: 'faultItems',
    };
    //check if make and model are unique

    formData['faultType'] = formData.faultType.toUpperCase();
    //check if duplicate name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'maintenanceTemplate',
    //   'faultType',
    //   formData.faultType
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'faultType Creation Failed: Duplicate fault Type',
    //     'Ok'
    //   );
    //   return false;
    // }
    // else {
    this.toasterService.showLoader('Creating...');
    return this.backendService
      .addDocumentNew('faultItems', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        this.toasterService.closeLoader();
        this.toasterService.success('Fault Items Created');
        return true;
      })
      .catch(error => {
        console.error('creatVehicleTypeMaster error', error);
        this.toasterService.showToasterWithAction(
          'Fault Items Creation Failed',
          'Ok'
        );
        return false;
      });
    // }
  }


  async updateFaultItemMaster(id: any, formData: FaultItemMaster,
    newactivityObjData: any,
    currentactivityObjData: any
  ) {
    const activityObj = {
      module: 'master',
      page: 'faultItems',
      action: 'update',
      title: 'faultItems',
      documentId: id,
    };

    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData
    }


    console.log('id', id);
    this.toasterService.showLoader('Updating...');
    try {
      await this.backendService
        .updateDocumentNew('faultItems', id, formData,
          activityObj, activityCompareData);
      this.toasterService.closeLoader();
      this.toasterService.success('Fault Items Updated');
      return true;
    } catch (error) {
      console.error('updateVehicleTypeMaster error', error);
      this.toasterService.showToasterWithAction(
        'Fault Items Update Failed',
        'Ok'
      );
      return false;
    }
  }

  // deleteItemMaster(id: string) {
  //   this.toasterService.showLoader('Deleting...');
  //   const activityObj = {
  //     module: 'master',
  //     page: 'faultItems',
  //     action: 'delete',
  //     title: 'faultItems',
  //     documentId: id

  //   };
  //   return this.backendService
  //     .deleteDocumentNew('faultItems', id, activityObj)
  //     .then(() => {
  //       this.toasterService.closeLoader();
  //       this.toasterService.success('Fault Items Deleted');
  //       return true;
  //     })
  //     .catch(error => {
  //       console.error('deleteVehicleTypeMaster error', error);
  //       this.toasterService.showToasterWithAction(
  //         'Fault Items Deletion Failed',
  //         'Ok'
  //       );
  //       return false;
  //     });
  // }
  async deleteItemMasterWithFlag(id: string, formData: any) {
    formData['status'] = 'Delete'
    console.log('updateVehicleTypeMaster', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'faultItems',
      action: 'delete',
      title: 'faultItems',
      documentId: id

    };

    return this.backendService
      .updateDocumentNew('faultItems', id, formData, activityObj)
      .then(() => {
        console.log('updateVehicleTypeMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('VehicleTypeMaster Deleted');
        return true;
      })
      .catch(error => {
        console.error('updateVehicleTypeMaster error', error);
        this.toasterService.showToasterWithAction(
          'VehicleTypeMaster Deleted Failed',
          'Ok'
        );
        return false;
      });
  }


}
