import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference, where } from '@angular/fire/firestore';
import { map, Observable } from 'rxjs';
import { TyreRotation } from 'src/app/shared/interfaces/tyre/tyre-rotation';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root'
})
export class TyreRotationService {


  tyreRotation$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.initialize();
  }

  initialize() {
    this.getAllTyreRotation();
  }

  //create tyreRotation
  /**
   * Creates a new tyre rotation
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createTyreRotation(formData: TyreRotation, VehicleNo: string) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Rotation',
      action: 'create',
      title: VehicleNo,
    };
    //check if duplicate employee/driver name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
      'tyreRotation',
      'vehicleId',
      formData.vehicle.toString()
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Tyre Rotation Creation Failed: Duplicate Tyre',
        'Ok'
      );
      return false;
    }
    return this.backendService
      .addDocumentNew('tyreRotation', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('tyreRotation success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Rotation Created');
        this.saveDocIdInFileUpload(documentReference);
        return true;
      })
      .catch(error => {
        console.error('creatTyreRotation error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Rotation Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  //get tyreRotation
  /**
   * Gets the data for tyre rotation
   * @returns Observable of documents
   * @example
   * getTyreRotation().subscribe((document) => {
   * console.log('getTyreRotation', document);
   * });
   *
   * */
  getAllTyreRotation(type?: string) {

    if (type === "Active") {
      let queries = [where('status', '==', 'Active'), where("isSampleMode", "==", this.backendService.isSampleMode.value.isSampleMode)]
      this.tyreRotation$ = this.backendService.getCollection('tyreRotation', queries);
      return this.tyreRotation$;
    }
    if (type === "both") {
      // let queries = [where('status', '==', 'Active'), where("isSampleMode", "==", this.backendService.isSampleMode.value.isSampleMode)]
      // this.tyreRotation$ = this.backendService.getCollection('tyreRotation', queries);
      // return this.tyreRotation$;

      this.tyreRotation$ = this.backendService.getCollection('tyreRotation').pipe(
        map((docs: any[]) => docs.filter(doc => !doc.status || doc.status !== 'Delete'))
      );

      return this.tyreRotation$
    }

    this.tyreRotation$ = this.backendService.getCollection('tyreRotation');
    return this.tyreRotation$;
  }

  // get single tyreRotation
  /**
   * Gets the data for a tyre rotation
   * @param id - The id of the document
   * @returns Observable of document
   * @example
   * getTyreRotation('1234567890').subscribe((document) => {
   *  console.log('getTyreRotation', document);
   * });
   * */
  getTyreRotation(id: string) {
    return this.backendService.getDocument('tyreRotation', id);
  }

  //update tyreRotation
  /**
   * Updates a tyre rotation
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   * @example
   * updateTyreRotation(formData).then((success) => {
   * console.log('updateTyreRotation', success);
   * });
   * */

  async updateTyreRotation(id: string, formData: TyreRotation, VehicleNo: string) {
    console.log('updateTyreRotation', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Rotation',
      action: 'update',
      title: VehicleNo,
      documentId: id,
    };
    //check if duplicate employee/driver name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
      'tyreRotation',
      'vehicleId',
      formData.vehicle.toString(),
      id
    );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Tyre Rotation Updation Failed: Duplicate Location Name',
    //     'Ok'
    //   );
    //   return false;
    // }

    return this.backendService
      .updateDocumentNew('tyreRotation', id, formData, activityObj)
      .then(() => {
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Rotation Updated');
        return true;
      })
      .catch(error => {
        console.error('updateTyreRotation error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Rotation Update Failed',
          'Ok'
        );
        return false;
      });
  }

  // delete a tyreRotation
  /**
   * Deletes a tyre rotation
   * @param id - The id of the document
   * @returns boolean - true if successful, false if failed
   * */

  deleteTyreRotation(id: string, vehicleNo: string) {
    console.log('deleteTyreRotation', id);
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Rotation',
      action: 'delete',
      title: vehicleNo,
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('tyreRotation', id, activityObj)
      .then(() => {
        console.log('deleteTyreRotation success');
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Rotation Deleted');
        return true;
      })
      .catch(error => {
        console.error('deleteTyreRotation error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Rotation Deletion Failed',
          'Ok'
        );
        return false;
      });
  }
  async deleteTyreRotationWithFlag(id: string, vehicleNo: string, formData: any) {
    formData['status'] = 'Delete';
    console.log('deleteTyreRotation', id, formData);
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Rotation',
      action: 'delete',
      title: vehicleNo,
      documentId: id,
    };

    return this.backendService
      .updateDocumentNew('tyreRotation', id, formData, activityObj)
      .then(() => {
        console.log('Tyre Rotation Delete Success');
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Rotation Deleted');
        return true;
      })
      .catch(error => {
        console.error('Tyre Rotation error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Rotation Deleted Failed',
          'Ok'
        );
        return false;
      });
  }


  saveDocIdInFileUpload(doc: any) {
    this.getTyreRotation(doc.id)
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
