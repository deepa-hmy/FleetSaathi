import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference, orderBy, where } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { ServiceCategoryMaster } from 'src/app/shared/interfaces/service-category-master';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class ServiceCategoryMasterService {
  serviceCategoryMaster$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    // this.getAllCategoryMaster();
  }

  // create serviceCategory
  /**
   * Creates a new Service Category Master
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createCategoryMaster(formData: ServiceCategoryMaster) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'serviceCategory',
      action: 'create',
      title: formData.categoryName,
    };
    //check if duplicate name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'serviceCategoryMaster',
    //   'categoryName',
    //   formData.categoryName
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Service Category Creation Failed: Duplicate Service Category Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .addDocumentNew('serviceCategoryMaster', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('serviceCategory success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Service Category Master Created');
        return true;
      })
      .catch(error => {
        console.error('serviceCategory error', error);
        this.toasterService.showToasterWithAction(
          'Service Category Master Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  // get serviceCategory
  /**
   * Gets the data for service category master
   * @returns Observable of service category
   * */
  // getAllCategoryMaster(type: any = null) {
  //   console.log("type", type);
  //   if (type == "Active") {
  //     let queries = [where('status', '==', 'Active'),
  //     where("isSampleMode", "==",
  //       this.backendService.isSampleMode.value.isSampleMode),
  //     orderBy('categoryName', 'asc')]
  //     this.serviceCategoryMaster$ = this.backendService.
  //       getCollection('serviceCategoryMaster', queries);
  //     return this.serviceCategoryMaster$;
  //   }
  //   if (type == "both") {
  //     let queries = [where('status', 'in', ['Active', 'Inactive']),
  //     where("isSampleMode", "==",
  //       this.backendService.isSampleMode.value.isSampleMode),
  //     orderBy('categoryName', 'asc')]
  //     this.serviceCategoryMaster$ = this.backendService.
  //       getCollection('serviceCategoryMaster', queries);
  //     return this.serviceCategoryMaster$;
  //   }
  //   if (type) {
  //     let query = [where(type, '==', true),
  //     orderBy("categoryName", "asc"),
  //     where("isSampleMode", "==", 
  //       this.backendService.isSampleMode.value.isSampleMode),
  //     where('status', 'in', ['Active', 'Inactive'])];
  //     this.serviceCategoryMaster$ = this.backendService
  //       .getCollection(
  //         'serviceCategoryMaster', query
  //       );
  //     return this.serviceCategoryMaster$;
  //   }
  //   else {
  //     // let query = [where('status', 'in', ['Active', 'Inactive'])];
  //     this.serviceCategoryMaster$ = this.backendService.getCollection(
  //       'serviceCategoryMaster'
  //     );
  //     return this.serviceCategoryMaster$;

  //   }
  // }

  getAllCategoryMaster(type: string | null = null) {
    console.log("type", type);
    try {
      const queries = [
        where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"]),
        orderBy("categoryName", "asc"),
      ];

      if (type === "Active") {
        queries.push(where("status", "==", "Active"));
      } else if (type === "both") {
        queries.push(where("status", "in", ["Active", "Inactive"]));
      }

      this.serviceCategoryMaster$ = this.backendService.getCollection(
        "serviceCategoryMaster",
        queries.length ? queries : undefined
      );

      return this.serviceCategoryMaster$;
    } catch (error) {
      console.error("Error fetching category master:", error);
      throw error;
    }
  }

  getAllCategoryMasterForReports(type: string | null = null) {
    console.log("type", type);
    try {
      const queries = [
        where("isSampleMode", "in", ["On", "both","Off"]),
        orderBy("categoryName", "asc"),
      ];

      if (type === "Active") {
        queries.push(where("status", "==", "Active"));
      } else if (type === "both") {
        queries.push(where("status", "in", ["Active", "Inactive"]));
      }

      this.serviceCategoryMaster$ = this.backendService.getCollection(
        "serviceCategoryMaster",
        queries.length ? queries : undefined
      );

      return this.serviceCategoryMaster$;
    } catch (error) {
      console.error("Error fetching category master:", error);
      throw error;
    }
  }



  // get serviceCategory
  /**
   * Gets the data for a service category master
   * @param id - The id of the service category
   * @returns Observable of service category
   * */
  getCategoryMaster(id: string) {
    return this.backendService.getDocument('serviceCategoryMaster', id);
  }

  // update serviceCategory
  /**
   * Updates an existing service category master
   * @param id - The id of service category to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updateCategoryMaster(id: string, formData: ServiceCategoryMaster,
    newactivityObjData: any,
    currentactivityObjData: any) {
    console.log('updateServiceCategoryMaster', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'serviceCategory',
      action: 'update',
      title: formData.categoryName,
      documentId: id,
    };


    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData

    }
    //check if duplicate service category name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'serviceCategoryMaster',
    //   'categoryName',
    //   formData.categoryName,
    //   id
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Service Category Updation Failed: Duplicate Service Category Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .updateDocumentNew('serviceCategoryMaster', id, formData, activityObj, activityCompareData)
      .then(() => {
        console.log('serviceCategoryMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Service Category Master Updated');
        return true;
      })
      .catch(error => {
        console.error('serviceCategoryMaster error', error);
        this.toasterService.showToasterWithAction(
          'Service Category Master Update Failed',
          'Ok'
        );
        return false;
      });
  }

  //delete serviceCategory
  /**
   * Deletes an existing service category master
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  // deleteCategoryMaster(id: string, name: string) {
  //   this.toasterService.showLoader('Deleting...');
  //   const activityObj = {
  //     module: 'master',
  //     page: 'serviceCategory',
  //     action: 'delete',
  //     title: name,
  //     documentId: id,
  //   };
  //   const checkForeignKey = {
  //     collection: ['serviceItemMaster'],
  //     compareKey: 'category',
  //     id: id,
  //   };
  //   return this.backendService
  //     .deleteDocumentNew(
  //       'serviceCategoryMaster',
  //       id,
  //       activityObj,
  //       checkForeignKey
  //     )
  //     .then(() => {
  //       console.log('deleteServiceCategoryMaster success');
  //       this.toasterService.closeLoader();
  //       this.toasterService.success('Service Category Master Deleted');
  //       return true;
  //     })
  //     .catch(error => {
  //       console.error('deleteServiceCategoryMaster error', error);
  //       this.toasterService.showToasterWithAction(
  //         error || 'Service Category Master Delete Failed',
  //         'Ok'
  //       );
  //       return false;
  //     });
  // }
  async deleteCategoryMasterWithFlag(id: string, formData: any) {
    formData['status'] = 'Delete'
    console.log('updateServiceCategoryMaster', formData, id);
    this.toasterService.showLoader('Updating...');

    const activityObj = {
      module: 'master',
      page: 'serviceCategory',
      action: 'delete',
      title: formData.categoryName,
      documentId: id,
    };

    return this.backendService
      .updateDocumentNew('serviceCategoryMaster', id, formData, activityObj)
      .then(() => {
        console.log('updateServiceCategoryMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Service Category Master Deleted');
        return true;
      })
      .catch(error => {
        console.error('updateServiceCategoryMaster error', error);
        this.toasterService.showToasterWithAction(
          'Service Category Master Deleted Failed',
          'Ok'
        );
        return false;
      });
  }
}
