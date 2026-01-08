import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference } from '@angular/fire/firestore';
import { map, Observable } from 'rxjs';
import { TyreRotationScheduler } from 'src/app/shared/interfaces/tyre/tyre-rotation-scheduler';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root'
})
export class RotationSchedulerService {

  tyreRotationScheduler$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.initialize();
  }

  initialize() {
    this.getAllTyreRotationScheduler();
  }

  //create tyreRotationScheduler
  /**
   * Creates a new tyre rotation scheduler
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createTyreRotationScheduler(formData: TyreRotationScheduler) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Rotation Scheduler',
      action: 'create',
      title: formData.vehicle.toString(),
    };
    //check if duplicate employee/driver name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
      'tyreRotationScheduler',
      'vehicle',
      formData.vehicle.toString(),
      { ignoreDeleted: true }
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Tyre Rotation Scheduler Creation Failed: Duplicate Tyre',
        'Ok'
      );
      return false;
    }
    return this.backendService
      .addDocumentNew('tyreRotationScheduler', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('tyreRotationScheduler success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Rotation Scheduler Created');
        this.saveDocIdInFileUpload(documentReference);
        return true;
      })
      .catch(error => {
        console.error('creatTyreRotation error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Rotation Scheduler Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  //get tyreRotationScheduler
  /**
   * Gets the data for tyre rotation scheduler
   * @returns Observable of documents
   * @example
   * getTyreRotationScheduler().subscribe((document) => {
   * console.log('getTyreRotationScheduler', document);
   * });
   *
   * */
  // getAllTyreRotationScheduler() {
  //   this.tyreRotationScheduler$ = this.backendService.getCollection('tyreRotationScheduler');
  //   return this.tyreRotationScheduler$;
  // }
  

  getAllTyreRotationScheduler(): Observable<TyreRotationScheduler[]> {
  return this.backendService
    .getCollection<TyreRotationScheduler>('tyreRotationScheduler')
    .pipe(
      map((data: any[]) =>
        data
          // delete flag filter
          .filter(item => item?.['status'] !== 'Delete')

          // 🔥 DESCENDING ORDER (latest first)
          .sort((a, b) => {
            const aTime = a?.['createdAt']
              ? new Date(a['createdAt']).getTime()
              : 0;
            const bTime = b?.['createdAt']
              ? new Date(b['createdAt']).getTime()
              : 0;
            return bTime - aTime;
          })
      )
    );
}



  // get single tyreRotationScheduler
  /**
   * Gets the data for a tyre rotation scheduler
   * @param id - The id of the document
   * @returns Observable of document
   * @example
   * getTyreRotationScheduler('1234567890').subscribe((document) => {
   *  console.log('getTyreRotationScheduler', document);
   * });
   * */
  getTyreRotationScheduler(id: string) {
    // return this.backendService.getDocument('tyreRotationScheduler', id);
    return this.backendService.getDocument('tyreRotationScheduler', id);
  }

  //update tyreRotationScheduler
  /**
   * Updates a tyre rotation scheduler
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   * @example
   * updateTyreRotationScheduler(formData).then((success) => {
   * console.log('updateTyreRotationScheduler', success);
   * });
   * */

  async updateTyreRotationScheduler(id: string, formData: TyreRotationScheduler) {
    console.log('updateTyreRotationScheduler', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Rotation Scheduler',
      action: 'update',
      title: formData.vehicle.toString(),
      documentId: id,
    };
    //check if duplicate employee/driver name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
      'tyreRotationScheduler',
      'vehicle',
      formData.vehicle.toString(),
      id
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Tyre Rotation Scheduler Updation Failed: Duplicate Location Name',
        'Ok'
      );
      return false;
    }

    return this.backendService
      .updateDocumentNew('tyreRotationScheduler', id, formData, activityObj)
      .then(() => {
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Rotation Scheduler Updated');
        return true;
      })
      .catch(error => {
        console.error('updateTyreRotationScheduler error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Rotation Scheduler Update Failed',
          'Ok'
        );
        return false;
      });
  }

  // delete a tyreRotationScheduler
  /**
   * Deletes a tyre rotation scheduler
   * @param id - The id of the document
   * @returns boolean - true if successful, false if failed
   * */

  deleteTyreRotationScheduler(id: string, vehicle: string) {
    console.log('deleteTyreRotationScheduler', id);
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Rotation Scheduler',
      action: 'delete',
      title: vehicle.toString(),
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('tyreRotationScheduler', id, activityObj)
      .then(() => {
        console.log('deleteTyreRotationScheduler success');
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Rotation Scheduler Deleted');
        return true;
      })
      .catch(error => {
        console.error('deleteTyreRotationScheduler error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Rotation Scheduler Deletion Failed',
          'Ok'
        );
        return false;
      });
  }

  async deleteTyreRotationSchedulerWithFlag(id: string, formData: any) {
    formData['status'] = 'Delete';
    console.log('Tyre Rotation Scheduler', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      // page: 'locationMaster',
      page: 'Tyre Rotation Scheduler',
      action: 'delete',
      title: formData.vehicle.toString(),
      documentId: id,
    };

    return this.backendService
      .updateDocumentNew('tyreRotationScheduler', id, formData, activityObj)
      .then(() => {
        console.log('Tyre Rotation Scheduler success');
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Rotation Scheduler Deleted');
        return true;
      })
      .catch(error => {
        console.error('Tyre Rotation Scheduler error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Rotation Scheduler Deleted Failed',
          'Ok'
        );
        return false;
      });
  }


  // saveDocIdInFileUpload(doc: any) {
  //   this.getTyreRotationScheduler(doc.id)
  //     .then((scm: DocumentData | any) => {
  //       const tempArray: any = [];
  //       scm.afterFix.map(async (x: any) => {
  //         await tempArray.push(x);
  //       });
  //       scm.beforeFix.map(async (x: any) => {
  //         await tempArray.push(x);
  //       });
  //       this.backendService.updateMultiple('fileUpload', doc.id, tempArray);
  //     })
  //     .catch(error => {
  //       return error;
  //     });
  // }

  //=========
  saveDocIdInFileUpload(doc: any) {
    this.getTyreRotationScheduler(doc.id)
      .then((scm: DocumentData | any) => {
        const tempArray: any[] = [];

        if (Array.isArray(scm?.afterFix)) {
          scm.afterFix.forEach((x: any) => tempArray.push(x));
        }

        if (Array.isArray(scm?.beforeFix)) {
          scm.beforeFix.forEach((x: any) => tempArray.push(x));
        }

        if (tempArray.length > 0) {
          this.backendService.updateMultiple('fileUpload', doc.id, tempArray);
        }
      })
      .catch(() => { });
  }

}
