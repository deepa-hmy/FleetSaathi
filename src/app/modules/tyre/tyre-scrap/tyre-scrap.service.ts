import { Injectable } from '@angular/core';
import {
  DocumentData,
  DocumentReference,
  where,
} from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';
import { TyreScrap } from 'src/app/shared/interfaces/tyre/tyre-scrap';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class TyreScrapService {
  tyreScrap$: Observable<DocumentData[]>;
  filteredTyres$: Observable<DocumentData[]>;
  filteredScrapReason$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.initialize();
  }

  initialize() {
    this.getAllTyreScrap();
  }

  //create tyreScrap
  /**
   * Creates a new Tyre Scrap
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createTyreScrap(formData: TyreScrap, tyreId?: string) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Scrap',
      action: 'create',
      title: tyreId || formData.tyre.toString(),
    };
    //check if duplicate employee/driver name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
      'tyreScrap',
      'tyre',
      formData.tyre.toString()
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Tyre Scrap Creation Failed: Duplicate Tyre',
        'Ok'
      );
      return false;
    }
    return this.backendService
      .addDocumentNew('tyreScrap', formData, activityObj)
      .then(async (documentReference: DocumentReference) => {

        console.log('tyreScrap success', documentReference);

        //VERY IMPORTANT — UPDATE ORIGINAL TYRE ENTRY
        await this.backendService.updateDocumentNew(
          'tyreEntry',
          formData.tyre, // this is tyreEntry document id
          { tyreStatus: 'Scrap' },
          {
            module: 'tyre',
            page: 'Tyre Entry',
            action: 'update',
            title: tyreId || formData.tyre.toString(),
            documentId: formData.tyre
          }
        );
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Scrap Created');
        this.saveDocIdInFileUpload(documentReference);
        return true;
      })
      .catch(error => {
        console.error('creattyreScrap error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Scrap Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  //get tyreScrap
  /**
   * Gets the data for Tyre Scrap
   * @returns Observable of documents
   * @example
   * gettyreScrap().subscribe((document) => {
   * console.log('gettyreScrap', document);
   * });
   *
   * */
  getAllTyreScrap(type?: string) {

    if (type && type === "both") {
      this.tyreScrap$ = this.backendService.getCollection('tyreScrap').pipe(
        map((docs: any[]) => docs.filter(doc => !doc.status || doc.status !== 'Delete'))
      );
      return this.tyreScrap$;
    }
    this.tyreScrap$ = this.backendService.getCollection('tyreScrap');
    return this.tyreScrap$;
  }

  // get single tyreScrap
  /**
   * Gets the data for a Tyre Scrap
   * @param id - The id of the document
   * @returns Observable of document
   * @example
   * gettyreScrap('1234567890').subscribe((document) => {
   *  console.log('gettyreScrap', document);
   * });
   * */
  getTyreScrap(id: string) {
    return this.backendService.getDocument('tyreScrap', id);
  }

  //update tyreScrap
  /**
   * Updates a Tyre Scrap
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   * @example
   * updatetyreScrap(formData).then((success) => {
   * console.log('updatetyreScrap', success);
   * });
   * */

  async updateTyreScrap(id: string, formData: TyreScrap, newactivityObjData?: any,
    currentactivityObjData?: any, tyreId?: any) {
    console.log('updatetyreScrap', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Scrap',
      action: 'update',
      title: tyreId || formData.tyre.toString(),
      documentId: id,
    };
    //check if duplicate employee/driver name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
      'tyreScrap',
      'tyre',
      formData.tyre.toString(),
      id
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Tyre Scrap Updation Failed: Duplicate Location Name',
        'Ok'
      );
      return false;
    }


    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData

    }

    return this.backendService
      .updateDocumentNew('tyreScrap', id, formData, activityObj, activityCompareData)
      .then(() => {
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Scrap Updated');
        return true;
      })
      .catch(error => {
        console.error('updatetyreScrap error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Scrap Update Failed',
          'Ok'
        );
        return false;
      });
  }

  // delete a tyreScrap
  /**
   * Deletes a Tyre Scrap
   * @param id - The id of the document
   * @returns boolean - true if successful, false if failed
   * */

  deleteTyreScrap(id: string, vehicle: string) {
    console.log('deletetyreScrap', id);
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Scrap',
      action: 'delete',
      title: vehicle.toString(),
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('tyreScrap', id, activityObj)
      .then(() => {
        console.log('deletetyreScrap success');
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Scrap Deleted');
        return true;
      })
      .catch(error => {
        console.error('deletetyreScrap error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Scrap Deletion Failed',
          'Ok'
        );
        return false;
      });
  }

  async deleteTyreScrapWithFlag(id: string, formData: any, tyreId: string) {
    formData['status'] = 'Delete';
    console.log('deleteTyreRetreading', formData, id);
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Scrap',
      action: 'delete',
      title: tyreId,
      documentId: id,
    };

    return this.backendService
      .updateDocumentNew('tyreScrap', id, formData, activityObj)
      .then(() => {
        console.log('tyreScrap success');
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Scrap Deleted');
        return true;
      })
      .catch(error => {
        console.error('Tyre Scrap error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Scrap Deleted Failed',
          'Ok'
        );
        return false;
      });
  }

  saveDocIdInFileUpload(doc: any) {
    this.getTyreScrap(doc.id)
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

  // get filtered tyreEntry
  /**
   * Gets the data for tyreEntry based on locationType
   * @param queries - The condition to apply
   * @returns Observable of documents
   *
   * */
  getFilteredTyres() {
    const locationType = ['warehouse'];
    const queries = [where('locationType', 'in', locationType)];

    this.filteredTyres$ = this.backendService.getCollection(
      'tyreEntry',
      queries
    );
    return this.filteredTyres$;
  }

  getTyreScrapReasons() {
    this.filteredScrapReason$ = this.backendService
      .getCollection('tyreScrap')
      .pipe(
        map(collection => {
          // Extract all customerName fields from the documents
          return collection.map(doc => doc['scrapReason']);
        })
      );
    return this.filteredScrapReason$;
  }
}
