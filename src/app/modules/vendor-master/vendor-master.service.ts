import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference, orderBy, where } from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { VendorMaster } from '../../shared/interfaces/vendor-master';
@Injectable({
  providedIn: 'root',
})
export class VendorMasterService {
  vendorMaster$: Observable<DocumentData[]>;
  vendorServices$: Observable<DocumentData[]>;
  filteredVendorMaster$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.getVendorServices();
    this.getFilteredVendorMaster();
  }

  // create vendorMaster
  /**
   * Creates a new vendor master
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createVendorMaster(formData: VendorMaster) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'vendor',
      action: 'create',
      title: formData.vendorName,
    };
    //check if duplicate vendor name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'vendorMaster',
    //   'vendorName',
    //   formData.vendorName
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Vendor Creation Failed: Duplicate Vendor Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .addDocumentNew('vendorMaster', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('vendorMaster success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Vendor Master Created');
        return true;
      })
      .catch(error => {
        console.error('creatVendorMaster error', error);
        this.toasterService.showToasterWithAction(
          'Vendor Master Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  //get vendorMaster
  /**
   * Gets the data for vendor master
   * @returns Observable of vendor
   * */
  // getAllVendorMaster(status?: string, type?: string) {
  //   // this.vendorMaster$ = this.backendService.getCollection('vendorMaster');
  //   // return this.vendorMaster$;
  //   try {
  //     if (status === 'active' && type === null || status === 'active' && type === '') {
  //       const queries = [where('status', '==', 'Active'), where("vendorService", "array-contains", "serviceCenter")];
  //       this.vendorMaster$ = this.backendService.getCollection(
  //         'vendorMaster', queries
  //       );
  //     }
  //     else if (status === 'both' && type === null || status === 'both' && type === '') {
  //       const queries = [where('status', 'in', ['Active', 'Inactive'])];
  //       this.vendorMaster$ = this.backendService.getCollection(
  //         'vendorMaster', queries
  //       );
  //     }

  //     else if (status === 'active' && type == 'serviceCenter') {
  //       const queries = [where('status', '==', 'Active'), where("vendorService", "array-contains", "serviceCenter")];
  //       this.vendorMaster$ = this.backendService.getCollection(
  //         'vendorMaster', queries
  //       );
  //     }
  //     // if () {
  //     // if () {
  //     // }
  //     else if (status === 'both' && type == 'serviceCenter') {
  //       const queries = [where('status', 'in', ['Active', 'Inactive']), where("vendorService", "array-contains", "serviceCenter")];
  //       this.vendorMaster$ = this.backendService.getCollection(
  //         'vendorMaster', queries
  //       );
  //     }
  //     // const queries = [where('status', '==', 'Active'), where("vendorService", "array-contains", "serviceCenter")];
  //     this.vendorMaster$ = this.backendService.getCollection(
  //       'vendorMaster'
  //     );
  //     // }
  //     return this.vendorMaster$;

  //   } catch (error) {

  //     throw error;

  //   }
  // }

  getAllVendorMaster(status?: string, type?: string) {
    try {
      const queries = [
        where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"]), orderBy('vendorName', 'asc')
      ];


      if (status === 'Active') {
        queries.push(where('status', '==', 'Active'));
      } else if (status === 'both') {
        queries.push(where('status', 'in', ['Active', 'Inactive']));
      }

      if (type === 'serviceCenter') {
        queries.push(where("vendorService", "array-contains", "serviceCenter"));
      }

      this.vendorMaster$ = this.backendService.getCollection('vendorMaster', queries);
      return this.vendorMaster$;

    } catch (error) {
      console.error("Error fetching vendor master data:", error);
      throw error;
    }
  }


  // get vendorMaster
  /**
   * Gets the data for vendorMaster based on locationType
   * @param queries - The condition to apply
   * @returns Observable of documents
   *
   * */
  getFilteredVendorMaster() {
    const vendorServices = ['tyres']
    // const queries = [where('vendorService', 'in', vendorServices)];
    const queries = [where('vendorService', 'array-contains', 'tyres'), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']), where('status', '==', 'Active')];
    this.filteredVendorMaster$ = this.backendService.getCollection(
      'vendorMaster',
      queries
    );
    return this.filteredVendorMaster$;
  }

  // get vendorMaster
  /**
   * Gets the data for a vendor master
   * @param id - The id of the vendor
   * @returns Observable of vendor
   * */
  getVendorMaster(id: string) {
    return this.backendService.getDocument('vendorMaster', id);
  }

  // getServiceCenterVendorMaster(key: string, type?: string) {
  //   // const queries = arrayContains('vendorService', key);
  //   if (type && type === "active") {
  //     const queries = [where('vendorService', 'array-contains', key), where("status", "==", "Active"), where("isSampleMode", "==", this.backendService.isSampleMode.value.isSampleMode)];
  //     return this.backendService.getDocumentsWithQuery('vendorMaster', queries);
  //   }
  //   if (type && type === "both") {
  //     const queries = [where('vendorService', 'array-contains', key), where("status", "in", ["Active", "Inactive"]), where("isSampleMode", "==", this.backendService.isSampleMode.value.isSampleMode)];
  //     return this.backendService.getDocumentsWithQuery('vendorMaster', queries);
  //   }
  //   const queries = [where('vendorService', 'array-contains', key), where("isSampleMode", "==", this.backendService.isSampleMode.value.isSampleMode)];
  //   return this.backendService.getDocumentsWithQuery('vendorMaster', queries);
  // }

  getServiceCenterVendorMaster(key: string, type?: string) {
    const queries = [
      where('vendorService', 'array-contains', key),
      where("isSampleMode", "in", [this.backendService.isSampleMode.value?.isSampleMode, "both"]), where("status", "==", 'Active')
    ];

    if (type === "Active") {
      queries.push(where("status", "==", "Active"));
    } else if (type === "both") {
      queries.push(where("status", "in", ["Active", "Inactive"]));
    }

    return this.backendService.getDocumentsWithQuery('vendorMaster', queries);
  }

  //update vendorMaster
  /**
   * Updates an existing vendor master
   * @param id - The id of vendor to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   *
   */
  async updateVendorMaster(id: string, formData: VendorMaster) {
    console.log('updateVendorMaster', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'vendor',
      action: 'update',
      title: formData.vendorName,
      documentId: id,
    };
    //check if duplicate vendor name exists
    // cons           
    return this.backendService
      .updateDocumentNew('vendorMaster', id, formData, activityObj)
      .then(() => {
        console.log('updateVendorMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Vendor Master Updated');
        return true;
      })
      .catch(error => {
        console.error('updateVendorMaster error', error);
        this.toasterService.showToasterWithAction(
          'Vendor Master Update Failed',
          'Ok'
        );
        return false;
      });
  }

  //delete vendorMaster
  /**
   * Deletes an existing vendor master
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  async deleteVendorMasterWithFlag(id: string, formData: any) {
    formData['status'] = 'Delete'
    console.log('updateVendorMasterr', formData, id);
    this.toasterService.showLoader('Updating...');

    const activityObj = {
      module: 'master',
      page: 'vendor',
      action: 'delete',
      title: formData.name,
      documentId: id,
    };

    return this.backendService
      .updateDocumentNew('vendorMaster', id, formData, activityObj)
      .then(() => {
        console.log('updateVendorMasterMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Vendor Master Deleted');
        return true;
      })
      .catch(error => {
        console.error('updateVendorMaster error', error);
        this.toasterService.showToasterWithAction(
          'vendor Master Deleted Failed',
          'Ok'
        );
        return false;
      });
  }
  // deleteVendorMaster(id: string, name: string) {
  //   this.toasterService.showLoader('Deleting...');
  //   const activityObj = {
  //     module: 'master',
  //     page: 'vendor',
  //     action: 'delete',
  //     title: name,
  //     documentId: id,
  //   };
  //   return this.backendService
  //     .deleteDocumentNew('vendorMaster', id, activityObj)
  //     .then(() => {
  //       console.log('deleteVendorMaster success');
  //       this.toasterService.closeLoader();
  //       this.toasterService.success('Vendor Master Deleted');
  //       return true;
  //     })
  //     .catch(error => {
  //       console.error('deleteVendorMaster error', error);
  //       this.toasterService.showToasterWithAction(
  //         'Vendor Master Delete Failed',
  //         'Ok'
  //       );
  //       return false;
  //     });
  // }

  // vendor services
  /**
   * Gets the data for vendor services
   * @returns Observable of documents
   *
   * */
  getVendorServices() {
    this.vendorServices$ = this.backendService
      .getCollection('vendorServices')
      .pipe(
        map((data: DocumentData[]) => {
          return data.sort((a, b) => a['value'].localeCompare(b['value']));
        })
      );

    return this.vendorServices$
  }

}
function arrayContains(arg0: string, key: string) {
  throw new Error('Function not implemented.');
}

