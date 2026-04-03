import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { TyreInspection } from 'src/app/shared/interfaces/tyre/tyre-inspection';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root'
})
export class TyreInspectionService {

  tyreInspection$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.initialize();
  }

  initialize() {
    this.getAllTyreInspection();
  }

  //create tyreInspection
  /**
   * Creates a new tyre entry
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createTyreInspection(formData: TyreInspection) {
    this.toasterService.showLoader('Creating...');
    const tyreSN = formData.tyreSN ?? 'UNKNOWN';
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Inspection',
      action: 'create',
      title: String(tyreSN),
    };

    const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
      'tyreInspection',
      'tyreSN',
      String(tyreSN)
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Tyre Creation Failed: Duplicate Tyre',
        'Ok'
      );
      return false;
    }
    return this.backendService
      .addDocumentNew('tyreInspection', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('tyreInspection success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Inspection Created');
        this.saveDocIdInFileUpload(documentReference);
        return true;
      })
      .catch(error => {
        console.error('creattyreInspection error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Inspection Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  //get tyreInspection
  /**
   * Gets the data for tyre entry
   * @returns Observable of documents
   * @example
   * getTyreInspection().subscribe((document) => {
   * console.log('getTyreInspection', document);
   * });
   *
   * */
  getAllTyreInspection() {
    this.tyreInspection$ = this.backendService.getCollection(
      'tyreInspection',
      (ref: any) => ref.orderBy('inspectionDate', 'desc')
    );
    return this.tyreInspection$;
  }

  // get single tyreInspection
  /**
   * Gets the data for a tyre entry
   * @param id - The id of the document
   * @returns Observable of document
   * @example
   * getTyreInspection('1234567890').subscribe((document) => {
   *  console.log('getTyreInspection', document);
   * });
   * */
  getTyreInspection(id: string) {
    return this.backendService.getDocument('tyreInspection', id);
  }

  //update tyreInspection
  /**
   * Updates a tyre entry
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   * @example
   * updateTyreInspection(formData).then((success) => {
   * console.log('updateTyreInspection', success);
   * });
   * */

  async updateTyreInspection(id: string, formData: TyreInspection) {
    console.log('updateTyreInspection', formData);
    this.toasterService.showLoader('Updating...');
    const tyreSN = formData.tyreSN ?? 'UNKNOWN';

    const activityObj = {
      module: 'tyre',
      page: 'Tyre Inspection',
      action: 'update',
      title: String(tyreSN),
      documentId: id,
    };

    const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
      'tyreInspection',
      'tyreSN',
      String(tyreSN),
      id
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Tyre Updation Failed: Duplicate Location Name',
        'Ok'
      );
      return false;
    }

    return this.backendService
      .updateDocumentNew('tyreInspection', id, formData, activityObj)
      .then(() => {
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Inspection Updated');
        return true;
      })
      .catch(error => {
        console.error('updateTyreInspection error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Inspection Update Failed',
          'Ok'
        );
        return false;
      });
  }

  // delete a tyreInspection
  /**
   * Deletes a tyre entry
   * @param id - The id of the document
   * @returns boolean - true if successful, false if failed
   * */
  deleteTyreInspection(id: string, tyreSN: number) {
    console.log('deleteTyreInspection', id);
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Inspection',
      action: 'delete',
      title: String(tyreSN),
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('tyreInspection', id, activityObj)
      .then(() => {
        console.log('deleteTyreMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Inspection Deleted');
        return true;
      })
      .catch(error => {
        console.error('deleteTyreInspection error', error);
        this.toasterService.showToasterWithAction(
          error || 'Tyre Inspection Deletion Failed',
          'Ok'
        );
        return false;
      });
  }

  saveDocIdInFileUpload(doc: any) {
    this.getTyreInspection(doc.id)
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

  updateTags(array: any[], values: any) {
    array.map(x => {
      this.backendService
        .getDocument('fileUpload', x)
        .then(async (docs: any) => {
          const tags = await (docs.tags || []).map((y: any) => {
            const replacement = values.find((rep: any) => rep.oldValue === y);
            return replacement ? replacement.newValue : y;
          });
          docs.tags = tags;
          this.backendService
            .updateDoc('fileUpload', x, docs)
            .then(result => {
              console.log('result', result);
            })
            .catch(err => {
              console.log('err', err);
            });
        })
        .catch(err => {
          console.log('errr', err);
        });
    });
  }
}

