import { Injectable } from '@angular/core';
import {
  DocumentData,
  DocumentReference,
  documentId,
  orderBy,
  where,
} from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class TyreEntryService {
getAllTyreModels() {
  const q = [orderBy('value', 'asc')];
  return this.backendService.getCollection('tyreModals', q);
}

  tyreEntries$: Observable<DocumentData[]>;
  filteredTyreEntries$: Observable<DocumentData[]>;
  tyreBrands$: Observable<DocumentData[]>;
  tyreModals$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.initialize();
  }

  initialize() {
    this.getAllTyreEntry();
  }

  //create tyreEntry
  /**
   * Creates a new tyre entry
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  // async createTyreEntry(formData: TyreEntry) {
  //   this.toasterService.showLoader('Creating...');
  //   const activityObj = {
  //     module: 'tyre',
  //     page: 'Tyre Entry',
  //     action: 'create',
  //     title: formData.tyreId.toString(),
  //   };
  //   //check if duplicate employee/driver name exists
  //   const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
  //     'tyreEntry',
  //     'tyreId',
  //     formData.tyreId.toString()
  //   );
  //   if (nameExists) {
  //     this.toasterService.showToasterWithAction(
  //       'Tyre Creation Failed: Duplicate Tyre',
  //       'Ok'
  //     );
  //     return false;
  //   }
  //   return this.backendService
  //     .addDocumentNew('tyreEntry', formData, activityObj)
  //     .then((documentReference: DocumentReference) => {
  //       // the documentReference provides access to the newly created document
  //       console.log('tyreEntry success', documentReference);
  //       this.toasterService.closeLoader();
  //       this.toasterService.success('Tyre Entry Created');
  //       this.saveDocIdInFileUpload(documentReference);
  //       return true;
  //     })
  //     .catch(error => {
  //       console.error('creattyreEntry error', error);
  //       this.toasterService.showToasterWithAction(
  //         'Tyre Entry Creation Failed',
  //         'Ok'
  //       );
  //       return false;
  //     });
  // }

  async createTyreEntry(formData: TyreEntry, tyreIds: string[] = []) {
    this.toasterService.showLoader('Creating...');
    const createdBulkTyreIds: any = [];
    // If no tyreIds are provided, create just one record that is mentioned in formData
    if (tyreIds.length === 0) {
      try {
        const documentReference = await this.backendService.addDocumentNew(
          'tyreEntry',
          formData,
          {
            module: 'tyre',
            page: 'Tyre Entry',
            action: 'create',
            title: formData.tyreId.toString(),
          }
        );
        this.saveDocIdInFileUpload(documentReference);
        this.toasterService.success('Tyre Entry Created');
        return documentReference.id; // Return true on success
      } catch (error) {
        console.error('Tyre Entry Creation Failed', error);
        this.toasterService.showToasterWithAction('Tyre Entry Creation Failed', 'Ok');
        return null; // Return false on failure
      }
    } else {
      // Create records concurrently if tyreIds are passed
      const createEntries = tyreIds.map(async tyreId => {
        const updatedFormData = { ...formData, tyreId };

        const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
          'tyreEntry',
          'tyreId',
          tyreId,

        );
        if (!nameExists) {
          try {
            const documentReference = await this.backendService.addDocumentNew(
              'tyreEntry',
              updatedFormData,
              {
                module: 'tyre',
                page: 'Tyre Entry',
                action: 'create',
                title: tyreId,
              }
            );
            createdBulkTyreIds.push(documentReference.id);
            this.saveDocIdInFileUpload(documentReference);
            this.toasterService.success(`Tyre Entry Created`);
          } catch (error) {
            console.error(`Tyre Entry Creation Failed for ${tyreId}`, error);
            this.toasterService.showToasterWithAction(`Tyre Entry Creation Failed for ${tyreId}`, 'Ok');
          }
        } else {
          this.toasterService.showToasterWithAction(`Duplicate Tyre ${tyreId}`, 'Ok');
        }
      });

      // Wait for all tyre entries to be created
      await Promise.all(createEntries);
      this.toasterService.closeLoader();
      this.toasterService.success('All Tyre Entries created');
      const validTyreId = createdBulkTyreIds.filter((id: any) => id != undefined);
      return validTyreId; // Return true when all entries are created
    }
  }


  //get tyreEntry
  /**
   * Gets the data for tyre entry
   * @returns Observable of documents
   * @example
   * getTyreEntry().subscribe((document) => {
   * console.log('getTyreEntry', document);
   * });
   *
   * */
  // getAllTyreEntry() {
  //   let queries = [where('status', '!=', 'Delete')]
  //   this.tyreEntries$ = this.backendService.getCollection('tyreEntry', queries);
  //   return this.tyreEntries$;
  // }

  getAllTyreEntry(status?: string) {
    let queries: any[] = [where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']), orderBy('tyreId', 'asc')];

    if (status === "Active") {
      queries.push(where('tyreStatus', '==', 'Active'));
    } else if (status === "both") {
      queries.push(where('tyreStatus', 'in', ['Active', 'Inactive']));
    }

    this.tyreEntries$ = this.backendService.getCollection('tyreEntry', queries);
    return this.tyreEntries$;
  }


  // get single tyreEntry
  /**
   * Gets the data for a tyre entry
   * @param id - The id of the document
   * @returns Observable of document
   * @example
   * getTyreEntry('1234567890').subscribe((document) => {
   *  console.log('getTyreEntry', document);
   * });
   * */
  getTyreEntry(id: string) {
    return this.backendService.getDocument('tyreEntry', id);
  }

  getTyreBrands() {
    const q = [orderBy('value', 'asc')]
    this.tyreBrands$ = this.backendService.getCollection('tyreBrands', q);
    return this.tyreBrands$
  }

  getModelsFromTyreEntry(id: string | null = null) {
    let query;
    if (id) {
      query = [where('tyreBrandId', '==', id), orderBy('value', 'asc')];
      this.tyreModals$ = this.backendService.getCollection(
        'tyreModals',
        query
      );
      return this.tyreModals$;
    }
    else {
      query = [orderBy('value', 'asc')]
      this.tyreModals$ = this.backendService.getCollection(
        'tyreModals',
        query
      );
      return this.tyreModals$;
    }

  }

  // get filtered tyreEntry
  /**
   * Gets the data for tyreEntry based on locationType
   * @param queries - The condition to apply
   * @returns Observable of documents
   *
   * */
  getFilteredTyreEntry(type?: string) {
    const queries = [where('locationType', '==', 'warehouse'), orderBy('tyreId', 'asc')];
    // const queries = [where('locationType', 'array-contains', 'warehouse'), orderBy('tyreId', 'asc')];

    if (type && type === "Active") {
      queries.push(where('status', '==', 'Active'))
    }
    this.filteredTyreEntries$ = this.backendService.getCollection(
      'tyreEntry',
      queries
    );
    return this.filteredTyreEntries$;

  }

  // getFilteredTyreEntry() {
  //   // Fetch used tyre IDs from tyreMountUnMount and filter tyre entries
  //   this.backendService.getCollection('tyreMountUnmount').subscribe(tyreMountUnMountRecords => {
  //     const usedTyreIds = tyreMountUnMountRecords.map(record => record['tyre'] );
  //     const queries = [
  //       where('locationType', '==', 'warehouse'),
  //       where(documentId(), 'not-in', usedTyreIds)
  //     ];      
  //     // Fetch the filtered tyre entries
  //     this.filteredTyreEntries$ = this.backendService.getCollection('tyreEntry', queries);
  //   });

  //   return this.filteredTyreEntries$;
  // }


  //update tyreEntry
  /**
   * Updates a tyre entry
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   * @example
   * updateTyreEntry(formData).then((success) => {
   * console.log('updateTyreEntry', success);
   * });
   * */

  async updateTyreEntry(id: string, formData: TyreEntry, newactivityObjData?: any, currentactivityObjData?: any) {
    console.log('updateTyreEntry', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Entry',
      action: 'update',
      title: formData.tyreId.toString(),
      documentId: id,
    };

    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData
    }
    //check if duplicate employee/driver name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
      'tyreEntry',
      'tyreId',
      formData.tyreId.toString(),
      id
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Tyre Updation Failed: Duplicate Tyre Id',
        'Ok'
      );
      return false;
    }

    return this.backendService
      .updateDocumentNew('tyreEntry', id, formData, activityObj, activityCompareData)
      .then(() => {
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Entry Updated');
        return true;
      })
      .catch(error => {
        console.error('updateTyreEntry error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Entry Update Failed',
          'Ok'
        );
        return false;
      });
  }

  // delete a tyreEntry
  /**
   * Deletes a tyre entry
   * @param id - The id of the document
   * @returns boolean - true if successful, false if failed
   * */
  async deleteTyreEntry(id: string, tyreId: number) {
    console.log('deleteTyreEntry', id);
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Entry',
      action: 'delete',
      title: tyreId.toString(),
      documentId: id,
    };
    let tyreData = await this.backendService.getCollection('tyreMountUnmount')
    tyreData.subscribe((data) => {
      let axleTyreData = data;
      // Check if any document's axleConfiguration array contains the tyreSN equal to tyreId
      let tyreExist = axleTyreData.some(document =>
        document['axleConfiguration'] &&
        document['axleConfiguration'].some((config: { tyreSN: any; }) => config.tyreSN === tyreId)
      );
      console.log("tyreExist", tyreExist);
      if (!tyreExist) {
        return this.backendService
          .deleteDocumentNew('tyreEntry', id, activityObj)
          .then(() => {
            console.log('deleteTyreMaster success');
            this.toasterService.closeLoader();
            this.toasterService.success('Tyre Entry Deleted');
            return true;
          })
          .catch(error => {
            console.error('deleteTyreEntry error', error);
            this.toasterService.showToasterWithAction(
              error || 'Tyre Entry Deletion Failed',
              'Ok'
            );
            return false;
          });
      }
      else {
        this.toasterService.showToasterWithAction(
          "This action can't be peformed beacause the Tyre is Mounted",
          'Ok'
        );
        return false;
      }
    })
  }

  async deleteTyreEntryWithFlag(id: string, formData: any) {
    formData['tyreStatus'] = 'Delete';
    console.log('updateTyreEntry', formData, id);
    this.toasterService.showLoader('Updating...');
    // const activityObj = {
    //   module: 'master',
    //   page: 'locationMaster',
    //   page: 'locationMaster',
    //   action: 'delete',
    //   title: formData.numberPlate,
    //   documentId: id,
    // };

    const activityObj = {
      module: 'tyre',
      page: 'Tyre Entry',
      action: 'delete',
      title: formData.tyreId.toString(),
      documentId: id,
    };

    return this.backendService
      .updateDocumentNew('tyreEntry', id, formData, activityObj)
      .then(() => {
        console.log('updateTyreEntry success');
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Entry Deleted');
        return true;
      })
      .catch(error => {
        console.error('updateTyreEntry error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Entry Deleted Failed',
          'Ok'
        );
        return false;
      });
  }
  saveDocIdInFileUpload(doc: any) {
    this.getTyreEntry(doc.id)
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


  getLocVehicleByUser(id: any) {
    const queries = [where('UserID', '==', id)];
    return this.backendService.getCollection(
      'userLocationAssociation',
      queries);
  }
}
