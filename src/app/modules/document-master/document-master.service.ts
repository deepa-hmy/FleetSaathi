import { Injectable } from '@angular/core';
import { BackendService } from '../../shared/services/backend.service';
import {
  CollectionReference,
  DocumentReference,
  Query,
  QueryCompositeFilterConstraint,
  QueryConstraint,
  QueryFieldFilterConstraint,
  collection,
  getDocs,
  or,
  orderBy,
  query,
  where,
} from '@angular/fire/firestore';
import { ToasterService } from '../../shared/services/toaster.service';
import { firstValueFrom, Observable } from 'rxjs';
import { DocumentData } from '@angular/fire/firestore';
import { DocumentMaster } from 'src/app/shared/interfaces/document-master';
@Injectable({
  providedIn: 'root',
})
export class DocumentMasterService {
  documentMaster$: Observable<DocumentData[]>;
  documentTypes$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.getAllDocumentMaster();
  }

  //get documentMaster
  /**
   * Gets the data for document master
   * @returns Observable of documents
   * @example
   * getdocumentMaster().subscribe((document) => {
   * console.log('getAllDocumentMaster', document);
   * });
   *
   * */
  // getAllDocumentMaster(type?: string) {

  //   try {
  //     if (type === "active") {
  //       const queries = [where('status', '==', 'Active')];
  //       this.documentMaster$ = this.backendService.getCollection(
  //         'documentMaster', queries
  //       );
  //       return this.documentMaster$;
  //     }
  //     if (type === "both") {
  //       const queries = [where('status', '==', 'Active')];
  //       this.documentMaster$ = this.backendService.getCollection(
  //         'documentMaster', queries
  //       );
  //       return this.documentMaster$;
  //     }
  //     // this.documentMaster$ = this.backendService.getCollection('documentMaster');
  //     // return this.documentMaster$;
  //     // const queries = [where('status', 'in', ['Active', 'Inactive'])];
  //     this.documentMaster$ = this.backendService.getCollection(
  //       'documentMaster'
  //     );
  //     return this.documentMaster$;

  //   } catch (error) {

  //     throw error;

  //   }

  // }

  getAllDocumentMaster(type?: string) {
    try {
      const whereClouse = [where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];

      if (type === "Active") {
        whereClouse.push(where('status', '==', 'Active'));
      } else if (type === "both") {
        whereClouse.push(where('status', 'in', ['Active', 'Inactive']));
      }

      this.documentMaster$ = this.backendService.getCollection('documentMaster', [...whereClouse, orderBy('title', 'asc')]);
      return this.documentMaster$;

    } catch (error) {
      throw error;
    }
  }
  getAllDocumentTypes() {
    try {
      this.documentTypes$ = this.backendService.getCollection('DocumentType');
      return this.documentTypes$;
    } catch (error) {
      throw error;
    }
  }


  //create documentMaster
  /**
   * Creates a new document master
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createDocumentMaster(formData: DocumentMaster) {
    console.log('creatdocumentMaster', formData);
    this.toasterService.showLoader('Creating...');

    const activityObj = {
      module: 'master',
      page: 'documentMaster',
      action: 'create',
      title: 'documentMaster'
    };

    // const query = where('title', '==', formData.title);
    // let dataExistOrNot = await this.backendService.checkForeginKeyExist('documentMaster', query)
    // console.log("dataExistOrNot", dataExistOrNot);
    // if (dataExistOrNot) {
    //   this.toasterService.showToasterWithAction(
    //     'Document Title Is Already Exist',
    //     'Ok'
    //   );
    //   return false;
    // }
    // else {
    return this.backendService
      .addDocumentNew('documentMaster', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('creatDocumentMaster success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Document Master Created');
        return true;
      })
      .catch(error => {
        console.error('creatDocumentMaster error', error);
        this.toasterService.showToasterWithAction(
          'Document Master Creation Failed',
          'Ok'
        );
        return false;
      });
    // }
  }

  // get documentMaster
  /**
   * Gets the data for a document master
   * @param id - The id of the document
   * @returns Observable of document
   * @example
   * getDocumentMaster('1234567890').subscribe((document) => {
   *  console.log('getDocumentMaster', document);
   * });
   * */
  getDocumentMaster(id: string) {
    return this.backendService.getDocument('documentMaster', id);
  }

  //update documentMaster
  /**
   * Updates an existing document master
   * @param id - The id of document to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   *
   */
  updateDocumentMaster(id: string, formData: DocumentMaster,
    newactivityObjData: any,
    currentactivityObjData: any) {
    console.log('updatedocumentMaster', formData);
    this.toasterService.showLoader('Updating...');

    const activityObj = {
      module: 'master',
      page: 'documentMaster',
      action: 'update',
      title: 'documentMaster',
      documentId: id

    };

    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData
    }

    return this.backendService
      .updateDocumentNew('documentMaster', id, formData, activityObj, activityCompareData)
      .then(async () => {
        let query = [where('documentId', '==', id)];
        let fileData: any = await firstValueFrom(this.backendService.getCollection('fileUpload', query));
        let name = this.toCamelCase(formData?.title)
        console.log('fileData,name', fileData, name);
        let data = { label: name }
        for (let i = 0; i < fileData.length; i++) {
          const element = fileData[i];
          console.log('element', element);
          this.backendService.updateSpecificKeyDocument('fileUpload', element.id, data);
        }
        this.toasterService.closeLoader();
        this.toasterService.success('Document Master Updated');
        return true;
      }).catch(error => {
        console.error('updatedocumentMaster error', error);
        this.toasterService.showToasterWithAction(
          'Document Master Update Failed',
          'Ok'
        );
        return false;
      });
  }

  toCamelCase(str: string): string {
    return str
      .replace(/\s+/g, ' ') // normalize spaces
      .trim()
      .toLowerCase()
      .replace(/(?:^\w|[A-Z]|\b\w)/g, (word, index) =>
        index === 0 ? word.toLowerCase() : word.toUpperCase()
      )
      .replace(/\s+/g, ''); // remove spaces
  }

  //delete documentMaster
  /**
   * Deletes an existing document master
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  async deleteDocumentMasterWithFlag(id: string, formData: any) {
    formData['status'] = 'Delete'
    console.log('updatedocumentMaster', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'documentMaster',
      action: 'delete',
      title: 'documentMaster',
      documentId: id

    };

    return this.backendService
      .updateDocumentNew('documentMaster', id, formData, activityObj)
      .then(() => {
        console.log('updateDocumentMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('documentMaster Deleted');
        return true;
      })
      .catch(error => {
        console.error('updateDocumentMaster error', error);
        this.toasterService.showToasterWithAction(
          'DocumentMaster Deleted Failed',
          'Ok'
        );
        return false;
      });
  }
  // deleteDocumentMaster(id: string) {
  //   this.toasterService.showLoader('Deleting...');
  //   return this.backendService
  //     .deleteDocument('documentMaster', id)
  //     .then(() => {
  //       console.log('deletedocumentMaster success');
  //       this.toasterService.closeLoader();
  //       this.toasterService.success('Document Master Deleted');
  //       return true;
  //     })
  //     .catch(error => {
  //       console.error('deletedocumentMaster error', error);
  //       this.toasterService.showToasterWithAction(
  //         'Document Master Delete Failed',
  //         'Ok'
  //       );
  //       return false;
  //     });
  // }
}
