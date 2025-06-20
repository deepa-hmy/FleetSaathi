import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference } from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';
import { TyreSell } from 'src/app/shared/interfaces/tyre/tyre-sale';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class TyreSaleService {
  tyreSale$: Observable<DocumentData[]>;
  filteredCustomers$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.initialize();
  }

  initialize() {
    this.getAllTyreSale();
  }

  //create tyreSale
  /**
   * Creates a new Tyre Sale
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createTyreSale(formData: TyreSell, tyreId?: string) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Sale',
      action: 'create',
      title: tyreId || formData.tyre.toString(),
    };
    //check if duplicate employee/driver name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
      'tyreSale',
      'tyre',
      formData.tyre.toString()
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Tyre Sale Creation Failed: Duplicate Tyre',
        'Ok'
      );
      return false;
    }
    return this.backendService
      .addDocumentNew('tyreSale', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('tyreSale success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Sale Created');
        this.saveDocIdInFileUpload(documentReference);
        return true;
      })
      .catch(error => {
        console.error('creatTyreSale error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Sale Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  //get tyreSale
  /**
   * Gets the data for Tyre Sale
   * @returns Observable of documents
   * @example
   * getTyreSale().subscribe((document) => {
   * console.log('getTyreSale', document);
   * });
   *
   * */
  getAllTyreSale(type?: string) {

    if (type && type === "both") {
      this.tyreSale$ = this.backendService.getCollection('tyreSale').pipe(
        map((docs: any[]) => docs.filter(doc => !doc.status || doc.status !== 'Delete'))
      );
      return this.tyreSale$;
    }

    this.tyreSale$ = this.backendService.getCollection('tyreSale');
    return this.tyreSale$;
  }

  // get single tyreSale
  /**
   * Gets the data for a Tyre Sale
   * @param id - The id of the document
   * @returns Observable of document
   * @example
   * getTyreSale('1234567890').subscribe((document) => {
   *  console.log('getTyreSale', document);
   * });
   * */
  getTyreSale(id: string) {
    return this.backendService.getDocument('tyreSale', id);
  }

  //update tyreSale
  /**
   * Updates a Tyre Sale
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   * @example
   * updateTyreSale(formData).then((success) => {
   * console.log('updateTyreSale', success);
   * });
   * */

  async updateTyreSale(id: string, formData: TyreSell, newactivityObjData?: any,
    currentactivityObjData?: any, tyreId?: any) {
    console.log('updateTyreSale', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Sale',
      action: 'update',
      title: tyreId || formData.tyre.toString(),
      documentId: id,
    };
    //check if duplicate employee/driver name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
      'tyreSale',
      'tyre',
      formData.tyre.toString(),
      id
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Tyre Sale Updation Failed: Duplicate Location Name',
        'Ok'
      );
      return false;
    }

    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData

    }
    return this.backendService
      .updateDocumentNew('tyreSale', id, formData, activityObj, activityCompareData)
      .then(() => {
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Sale Updated');
        return true;
      })
      .catch(error => {
        console.error('updateTyreSale error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Sale Update Failed',
          'Ok'
        );
        return false;
      });
  }

  // delete a tyreSale
  /**
   * Deletes a Tyre Sale
   * @param id - The id of the document
   * @returns boolean - true if successful, false if failed
   * */

  deleteTyreSale(id: string, vehicle: string) {
    console.log('deleteTyreSale', id);
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Sale',
      action: 'delete',
      title: vehicle.toString(),
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('tyreSale', id, activityObj)
      .then(() => {
        console.log('deleteTyreSale success');
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Sale Deleted');
        return true;
      })
      .catch(error => {
        console.error('deleteTyreSale error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Sale Deletion Failed',
          'Ok'
        );
        return false;
      });
  }

  async deleteTyreSaleWithFlag(id: string, formData: any, tyreId: string) {
    formData['status'] = 'Delete';
    console.log('deleteTyreSale', formData, id);
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Sale',
      action: 'delete',
      title: tyreId,
      documentId: id,
    };

    return this.backendService
      .updateDocumentNew('tyreSale', id, formData, activityObj)
      .then(() => {
        console.log('tyreSale success');
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Sale Deleted');
        return true;
      })
      .catch(error => {
        console.error('Tyre Sale error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Sale Deleted Failed',
          'Ok'
        );
        return false;
      });
  }

  saveDocIdInFileUpload(doc: any) {
    this.getTyreSale(doc.id)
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

  getCustomersForTyreSale() {
    this.filteredCustomers$ = this.backendService
      .getCollection('tyreSale')
      .pipe(
        map(collection => {
          // Extract all customerName fields from the documents
          return collection.map(doc => doc['customerName']);
        })
      );
    return this.filteredCustomers$;
  }
}
