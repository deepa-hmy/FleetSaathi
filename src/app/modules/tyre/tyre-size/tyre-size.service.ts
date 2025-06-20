import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference, orderBy, where } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { TyreSize } from 'src/app/shared/interfaces/tyre/tyre-size';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class TyreSizeService {
  tyreSizes$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.initialize();
  }

  initialize() {
    this.getAllTyreSize();
  }

  //create tyreSize
  /**
   * Creates a new tyre size
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createTyreSize(formData: TyreSize) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Size',
      action: 'create',
      title: formData.sizeCode.toString(),
    };
    //check if duplicate employee/driver name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
      'tyreSize',
      'sizeCode',
      formData.sizeCode.toString()
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Tyre Size Creation Failed: Duplicate Tyre',
        'Ok'
      );
      return false;
    }
    return this.backendService
      .addDocumentNew('tyreSize', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('tyreSize success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Size Created');
        this.saveDocIdInFileUpload(documentReference);
        return true;
      })
      .catch(error => {
        console.error('creattyreSize error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Size Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  //get tyreSize
  /**
   * Gets the data for tyre size
   * @returns Observable of documents
   * @example
   * getTyreSize().subscribe((document) => {
   * console.log('getTyreSize', document);
   * });
   *
   * */
  // getAllTyreSize(type: string = '') {
  //   // this.tyreSizes$ = this.backendService.getCollection('tyreSize');
  //   // return this.tyreSizes$;
  //   try {

  //     if (type === "Active") {
  //       const queries = [where('status', '==', 'Active')];
  //       this.tyreSizes$ = this.backendService.getCollection(
  //         'tyreSize', queries
  //       );
  //       return this.tyreSizes$;
  //     }
  //     if (type === "both") {
  //       const queries = [where('status', 'in', ['Active', 'Inactive'])];
  //       this.tyreSizes$ = this.backendService.getCollection(
  //         'tyreSize', queries
  //       );
  //       return this.tyreSizes$;
  //     }

  //     // const queries = [where('status', 'in', ['Active', 'Inactive'])];
  //     this.tyreSizes$ = this.backendService.getCollection(
  //       'tyreSize'
  //     );
  //     return this.tyreSizes$;

  //   } catch (error) {

  //     throw error;

  //   }
  // }


  getAllTyreSize(type: string = '') {
    try {
      const queries = [
        where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"])
        , orderBy('sizeCode', 'asc')
      ];


      if (type === "Active") {
        queries.push(where('status', '==', 'Active'));
      } else if (type === "both") {
        queries.push(where('status', 'in', ['Active', 'Inactive']));
      }

      this.tyreSizes$ = this.backendService.getCollection('tyreSize', queries.length ? queries : undefined);
      return this.tyreSizes$;

    } catch (error) {
      throw error;
    }
  }


  // get single tyreSize
  /**
   * Gets the data for a tyre size
   * @param id - The id of the document
   * @returns Observable of document
   * @example
   * getTyreSize('1234567890').subscribe((document) => {
   *  console.log('getTyreSize', document);
   * });
   * */
  getTyreSize(id: string) {
    return this.backendService.getDocument('tyreSize', id);
  }

  //update tyreSize
  /**
   * Updates a tyre size
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   * @example
   * updateTyreSize(formData).then((success) => {
   * console.log('updateTyreSize', success);
   * });
   * */

  async updateTyreSize(id: string, formData: TyreSize) {
    console.log('updateTyreSize', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Size',
      action: 'update',
      title: formData.sizeCode.toString(),
      documentId: id,
    };
    //check if duplicate employee/driver name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
      'tyreSize',
      'sizeCode',
      formData.sizeCode.toString(),
      id
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Tyre Size Updation Failed: Duplicate Location Name',
        'Ok'
      );
      return false;
    }

    return this.backendService
      .updateDocumentNew('tyreSize', id, formData, activityObj)
      .then(() => {
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Size Updated');
        return true;
      })
      .catch(error => {
        console.error('updateTyreSize error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Size Update Failed',
          'Ok'
        );
        return false;
      });
  }

  // delete a tyreSize
  /**
   * Deletes a tyre size
   * @param id - The id of the document
   * @returns boolean - true if successful, false if failed
   * */

  // async deleteTyreSize(id: string, sizeCode: string) {
  //   console.log('deleteTyreSize', id);
  //   this.toasterService.showLoader('Deleting...');
  //   const activityObj = {
  //     module: 'tyre',
  //     page: 'Tyre Size',
  //     action: 'delete',
  //     title: sizeCode.toString(),
  //     documentId: id,
  //   };
  //   let query = where('size', '==', id)
  //   let data = await this.backendService.checkForeginKeyExist('tyreEntry', query)
  //   console.log("data", data);
  //   if (data) {
  //     this.toasterService.showToasterWithAction(
  //       'Tyre Used In Tyre Entry',
  //       'Ok'
  //     );
  //     return false;
  //   }
  //   else {
  //     return this.backendService
  //       .deleteDocumentNew('tyreSize', id, activityObj)
  //       .then(() => {
  //         console.log('deleteTyreSize success');
  //         this.toasterService.closeLoader();
  //         this.toasterService.success('Tyre Size Deleted');
  //         return true;
  //       })
  //       .catch(error => {
  //         console.error('deleteTyreSize error', error);
  //         this.toasterService.showToasterWithAction(
  //           'Tyre Size Deletion Failed',
  //           'Ok'
  //         );
  //         return false;
  //       });
  //   }
  // }

  async deleteTyreSizeWithFlag(id: string, formData: any) {
    formData['status'] = 'Delete'
    console.log('updateTyreSizeMaster', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Size',
      action: 'delete',
      title: formData.sizeCode.toString(),
      documentId: id

    };

    return this.backendService
      .updateDocumentNew('tyreSize', id, formData, activityObj)
      .then(() => {
        console.log('updatetyreSizeMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('tyreSize Master Deleted');
        return true;
      })
      .catch(error => {
        console.error('updatetyreSizeMaster error', error);
        this.toasterService.showToasterWithAction(
          'tyreSize Master Deleted Failed',
          'Ok'
        );
        return false;
      });
  }

  saveDocIdInFileUpload(doc: any) {
    this.getTyreSize(doc.id)
      .then((scm: DocumentData | any) => {
        const tempArray: any = [];
        scm.afterFix.map(async (x: any) => {
          await tempArray.push(x);
        });
        scm.beforeFix.map(async (x: any) => {
          await tempArray.push(x);
        });
        this.backendService.updateMultiple('fileUpload', doc.id, tempArray);
      })
      .catch(error => {
        return error;
      });
  }
}
