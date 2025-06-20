import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference } from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';
import { TyreSell } from 'src/app/shared/interfaces/tyre/tyre-sale';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class TyreSellService {
  tyreSell$: Observable<DocumentData[]>;
  filteredCustomers$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.initialize();
  }

  initialize() {
    this.getAllTyreSell();
  }

  //create tyreSell
  /**
   * Creates a new Tyre Sell
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createTyreSell(formData: TyreSell) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Sell',
      action: 'create',
      title: formData.tyre.toString(),
    };
    //check if duplicate employee/driver name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
      'tyreSell',
      'tyre',
      formData.tyre.toString()
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Tyre Sell Creation Failed: Duplicate Tyre',
        'Ok'
      );
      return false;
    }
    return this.backendService
      .addDocumentNew('tyreSell', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('tyreSell success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Sell Created');
        this.saveDocIdInFileUpload(documentReference);
        return true;
      })
      .catch(error => {
        console.error('creatTyreSell error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Sell Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  //get tyreSell
  /**
   * Gets the data for Tyre Sell
   * @returns Observable of documents
   * @example
   * getTyreSell().subscribe((document) => {
   * console.log('getTyreSell', document);
   * });
   *
   * */
  getAllTyreSell() {
    this.tyreSell$ = this.backendService.getCollection('tyreSell');
    return this.tyreSell$;
  }

  // get single tyreSell
  /**
   * Gets the data for a Tyre Sell
   * @param id - The id of the document
   * @returns Observable of document
   * @example
   * getTyreSell('1234567890').subscribe((document) => {
   *  console.log('getTyreSell', document);
   * });
   * */
  getTyreSell(id: string) {
    return this.backendService.getDocument('tyreSell', id);
  }

  //update tyreSell
  /**
   * Updates a Tyre Sell
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   * @example
   * updateTyreSell(formData).then((success) => {
   * console.log('updateTyreSell', success);
   * });
   * */

  async updateTyreSell(id: string, formData: TyreSell) {
    console.log('updateTyreSell', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Sell',
      action: 'update',
      title: formData.tyre.toString(),
      documentId: id,
    };
    //check if duplicate employee/driver name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
      'tyreSell',
      'tyre',
      formData.tyre.toString(),
      id
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Tyre Sell Updation Failed: Duplicate Location Name',
        'Ok'
      );
      return false;
    }

    return this.backendService
      .updateDocumentNew('tyreSell', id, formData, activityObj)
      .then(() => {
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Sell Updated');
        return true;
      })
      .catch(error => {
        console.error('updateTyreSell error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Sell Update Failed',
          'Ok'
        );
        return false;
      });
  }

  // delete a tyreSell
  /**
   * Deletes a Tyre Sell
   * @param id - The id of the document
   * @returns boolean - true if successful, false if failed
   * */

  deleteTyreSell(id: string, vehicle: string) {
    console.log('deleteTyreSell', id);
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Sell',
      action: 'delete',
      title: vehicle.toString(),
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('tyreSell', id, activityObj)
      .then(() => {
        console.log('deleteTyreSell success');
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Sell Deleted');
        return true;
      })
      .catch(error => {
        console.error('deleteTyreSell error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Sell Deletion Failed',
          'Ok'
        );
        return false;
      });
  }

  saveDocIdInFileUpload(doc: any) {
    this.getTyreSell(doc.id)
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

  getCustomersForTyreSell() {
    this.filteredCustomers$ = this.backendService
      .getCollection('tyreSell')
      .pipe(
        map(collection => {
          // Extract all customerName fields from the documents
          return collection.map(doc => doc['customerName']);
        })
      );
    return this.filteredCustomers$;
  }
}
