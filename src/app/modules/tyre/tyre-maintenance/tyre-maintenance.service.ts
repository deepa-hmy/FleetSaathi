import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference, orderBy, where } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { TyreMaintenance } from 'src/app/shared/interfaces/tyre/tyre-maintenance';
import { BackendService } from 'src/app/shared/services/backend.service';
import { DocAllocationService } from 'src/app/shared/services/doc-allocation.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root'
})
export class TyreMaintenanceService {

  tyreMaintenance$: Observable<DocumentData[]>;
  tyreEntry$: Observable<DocumentData[]>;
  filteredTyreEntries$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService,
    private docService: DocAllocationService,
  ) {
    this.initialize();
  }

  initialize() {
    this.getAllTyreMaintenance();
  }



  //create tyreMaintenance
  /**
   * Creates a new tyre maintenance
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createTyreMaintenance(formData: TyreMaintenance, tyreId: string) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Maintenance',
      action: 'create',
      title: tyreId,
    };
    console.log("formData", formData, tyreId);

    const data = await this.docService.docAllocation(
      'TyreMaintenance',
      formData.maintenanceDate
    );

    console.log("data", data);

    //check if duplicate employee/driver name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'tyreRetreadingOut',
    //   'tyre',
    //   formData.tyreId.toString()
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Tyre Retreading Creation Failed: Duplicate Tyre',
    //     'Ok'
    //   );
    //   return false;
    // }
    if (data) {

      formData.refId = formData.refId || data;
      //check if duplicate employee/driver name exists
      // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
      //   'tyreMaintenance',
      //   'tyre',
      //   formData.tyre.toString()
      // );
      // if (nameExists) {
      //   this.toasterService.showToasterWithAction(
      //     'Tyre Maintenance Failed: Duplicate Tyre',
      //     'Ok'
      //   );
      //   return false;
      // }
      return this.backendService
        .addDocumentNew('tyreMaintenance', formData, activityObj)
        .then((documentReference: DocumentReference) => {
          // the documentReference provides access to the newly created document
          console.log('tyreMaintenance success', documentReference);
          this.toasterService.closeLoader();
          this.toasterService.success('Tyre Maintenance Created');
          this.saveDocIdInFileUpload(documentReference);
          return true;
        })
        .catch(error => {
          console.error('creattyreMaintenance error', error);
          this.toasterService.showToasterWithAction(
            'Tyre Maintenance Creation Failed',
            'Ok'
          );
          return false;
        });
    } else {
      this.toasterService.showToasterWithAction(
        'No documents found for the specified page',
        'Ok'
      );


      return false;
    }
  }

  async getFilteredTyres(type?: string) {
    try {
      const q = [where('status', 'in', ['Mounted', 'InStock']), orderBy('tyreId', 'asc')]


      if (type === "Active") {
        q.push(where('tyreStatus', '==', 'Active'));
      } else if (type === "both") {
        q.push(where('tyreStatus', 'in', ['Active', 'Inactive']));
      }
      // q.push()
      this.tyreEntry$ = this.backendService.getCollection('tyreEntry', q.length ? q : undefined);
      return this.tyreEntry$;

    } catch (error) {
      throw error;
    }
    // try {

    // let q = [where('status', '!=', 'RetreadOut')]
    // if (type === "Active") {
    //   q.push(where('tyreStatus', '==', 'Active'))
    // }
    // else if (type === 'both') {
    //   q.push(where('tyreStatus', 'in', ['Active', 'Inactive']))
    // }

    // q.push(orderBy('tyreId', 'asc'))
    // this.tyreEntry$ = this.backendService.getCollection('tyreEntry', q)
    // return this.tyreEntry$
    // } catch (error) {
    //   console.error("error fetching the tyres", error);

    // }
    // return
  }



  //get tyreMaintenance
  /**
   * Gets the data for tyre maintenance
   * @returns Observable of documents
   * @example
   * getTyreMaintenance().subscribe((document) => {
   * console.log('getTyreMaintenance', document);
   * });
   *
   * */
  getAllTyreMaintenance() {
    let queries = [
      where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"]), orderBy('maintenanceDate', 'asc')]
    this.tyreMaintenance$ = this.backendService.getCollection('tyreMaintenance', queries);
    return this.tyreMaintenance$;
  }

  // get single tyreMaintenance
  /**
   * Gets the data for a tyre maintenance
   * @param id - The id of the document
   * @returns Observable of document
   * @example
   * getTyreMaintenance('1234567890').subscribe((document) => {
   *  console.log('getTyreMaintenance', document);
   * });
   * */
  getTyreMaintenance(id: string) {
    return this.backendService.getDocument('tyreMaintenance', id);
  }

  //update tyreMaintenance
  /**
   * Updates a tyre maintenance
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   * @example
   * updateTyreMaintenance(formData).then((success) => {
   * console.log('updateTyreMaintenance', success);
   * });
   * */

  async updateTyreMaintenance(id: string, tyreId: string, formData: TyreMaintenance, newactivityObjData?: any,
    currentactivityObjData?: any) {
    console.log("Final formData being sent to Firestore:", JSON.stringify(formData, null, 2));
    console.log('updateTyreMaintenance', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Maintenance',
      action: 'update',
      title: tyreId,
      documentId: id,
    };

    formData.beforeFix = formData.beforeFix.map(String);
    formData.afterFix = formData.afterFix.map(String);


    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData

    }

    return this.backendService
      .updateDocumentNew('tyreMaintenance', id, formData, activityObj, activityCompareData)
      .then((documentReference: DocumentReference) => {
        console.log("documentReference", documentReference);

        this.toasterService.closeLoader();
        this.saveDocIdInFileUpload(documentReference);
        this.toasterService.success('Tyre Maintenance Updated');
        return true;
      })
      .catch(error => {
        console.error('updateTyreMaintenance error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Maintenance Update Failed',
          'Ok'
        );
        return false;
      });
  }

  // delete a tyreMaintenance
  /**
   * Deletes a tyre maintenance
   * @param id - The id of the document
   * @returns boolean - true if successful, false if failed
   * */
  deleteTyreMaintenance(id: string, tyre: number) {
    console.log('deleteTyreMaintenance', id);
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Maintenance',
      action: 'delete',
      title: tyre?.toString(),
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('tyreMaintenance', id, activityObj)
      .then(() => {
        console.log('deleteTyreMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Maintenance Deleted');
        return true;
      })
      .catch(error => {
        console.error('deleteTyreMaintenance error', error);
        this.toasterService.showToasterWithAction(
          error || 'Tyre Maintenance Deletion Failed',
          'Ok'
        );
        return false;
      });
  }

  saveDocIdInFileUpload(doc: any) {
    console.log("addDoc doc", doc);
    this.getTyreMaintenance(doc.id)
      .then((scm: DocumentData | any) => {
        const tempArray: any = [];
        scm.afterFix.map(async (x: any) => {
          await tempArray.push(x);
        });
        scm.beforeFix.map(async (x: any) => {
          await tempArray.push(x);
        });
        console.log("tempArray", tempArray);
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

  getFileImages(id: string) {
    return this.backendService
      .getDocument('fileUpload', id)
  }
}
