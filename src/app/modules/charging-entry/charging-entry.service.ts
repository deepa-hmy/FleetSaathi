import { Injectable, inject } from '@angular/core';
import {
  collection,
  DocumentData,
  DocumentReference,
  Firestore,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from '@angular/fire/firestore';
import { Functions } from '@angular/fire/functions';
import { Observable } from 'rxjs';
import { ChargingEntryMaster } from 'src/app/shared/interfaces/charging-entry';
import { BackendService } from 'src/app/shared/services/backend.service';
import { DocAllocationService } from 'src/app/shared/services/doc-allocation.service';
import { OdometerService } from 'src/app/shared/services/odometer.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class ChargingEntryService {
  chargingEntry$: Observable<DocumentData[]>;
  db: Firestore = inject(Firestore); // inject Cloud Firestore
  functions: Functions = inject(Functions);

  constructor(
    private toasterService: ToasterService,
    private docService: DocAllocationService,
    private odometerService: OdometerService,
    private backendService: BackendService
  ) {
    this.getAllChargingEntry();
  }

  async createChargingEntry(formData: ChargingEntryMaster) {
    let fuelEntryId: any = "";
    console.log('formData', formData);
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'fuel',
      page: 'chargingEntry',
      action: 'create',
      title: formData.referenceNumber,
    };
    // check if duplicate reference number exists
    // const numberExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'chargingEntryMaster',
    //   'referenceNumber',
    //   formData.referenceNumber
    // );
    // if (numberExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Invalid Reference Number Failed: Duplicate Reference Number',
    //     'Ok'
    //   );
    //   return false;
    // }

    try {
      console.log('data', formData.referenceDate);
      const data = await this.docService.docAllocation(
        'chargingEntry',
        formData.referenceDate
      );
      console.log('data', data);
      if (data) {
        formData.referenceNumber = data;
        const q = query(
          collection(this.db, 'chargingEntryMaster'),
          orderBy('referenceDate', 'desc'),
          limit(1)
        );
        const querySnapshot = await getDocs(q);
        const lastRecord: any =
          querySnapshot && querySnapshot.docs && querySnapshot.docs.length > 0
            ? querySnapshot.docs[0].data()
            : null;

        // const q = query(
        //   collection(this.db, 'chargingEntryMaster'),
        //   orderBy('referenceDate', 'desc'),
        //   limit(1)
        // );
        // const querySnapshot = await getDocs(q);
        // const lastRecord: any =
        //   querySnapshot && querySnapshot.docs && querySnapshot.docs.length > 0
        //     ? querySnapshot.docs[0].data()
        //     : null;

        return this.backendService
          .addDocumentNew('chargingEntryMaster', formData, activityObj)
          .then((documentReference: DocumentReference) => {
            // the documentReference provides access to the newly created document
            console.log('chargingEntryMaster success', documentReference);
            this.toasterService.success('Charging Entry Master Created');
            this.toasterService.success(
              `Charging Entry Created against ref. no.: ${data}`
            );

            getDoc(documentReference).then(docSnapshot => {
              if (docSnapshot.exists()) {
                const dataWithId: any = {
                  id: docSnapshot.id,
                  ...docSnapshot.data(),
                };

                fuelEntryId = dataWithId.id;
                console.log("docId", documentReference.id)
                console.log("documentReference dataWithId", dataWithId);
                let activityObj = {
                  module: 'fuel',
                  page: 'chargingEntry',
                  collection: 'chargingEntryMaster',
                  action: 'create',
                };
                dataWithId['date'] = dataWithId.itemList[0]?.chargingStartDate;


                console.log("dataWithId", dataWithId);
                console.log("activityObj", activityObj);

                this.odometerService.updateVehicleMaster(dataWithId, 'create', activityObj);
              }
            })
            this.toasterService.closeLoader();
            return true;
          })
          .catch(error => {
            console.error('Charging Entry Master error', error);
            this.toasterService.showToasterWithAction(
              'Charging Entry Master Failed',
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
    } catch (error) {
      console.error('Charging Entry Master Failed', error);
      return false;
    }
  }

  // get getAllChargingEntry
  /**
   * Gets the data charging entries
   * @returns Observable of charging entry
   * */
  // getAllChargingEntry() {
  //   this.chargingEntry$ = this.backendService.getCollection(
  //     'chargingEntryMaster'
  //   );
  //   return this.chargingEntry$;
  // }

  getAllChargingEntry(type?: string) {
    try {
      let whereClauses = [where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];

      if (type === "active") {
        whereClauses.push(where("status", "==", "Active"));
      } else if (type === "both") {
        whereClauses.push(where("status", "in", ["Active", "Inactive"]));
      }

      this.chargingEntry$ = this.backendService.getCollection(
        "chargingEntryMaster",
        whereClauses
      );

      return this.chargingEntry$;
    } catch (error) {
      throw error;
    }
  }

  // get chargingEntryMaster
  /**
   * Gets the data for a charging entry master
   * @param id - The id of the charging entry master
   * @returns Observable of charging entry master
   * */
  getChargingEntry(id: string) {
    return this.backendService.getDocument('chargingEntryMaster', id);
  }

  // update charging Entry master
  /**
   * Updates an existing charging entry master
   * @param id - The id of charging entry master to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updateChargingEntry(id: string, formData: ChargingEntryMaster, newactivityObjData?: any,
    currentactivityObjData?: any) {
    console.log('updateChargingEntry', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'fuel',
      page: 'chargingEntry',
      action: 'update',
      title: formData.referenceNumber,
      documentId: id,
    };

    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData

    }
    //check if duplicate charging entry reference number exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'chargingEntryMaster',
    //   'referenceNumber',
    //   formData.referenceNumber,
    //   id
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Charging Entry Updation Failed: Duplicate Reference Number',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .updateDocumentNew('chargingEntryMaster', id, formData, activityObj, activityCompareData)
      .then((documentReference) => {
        console.log('chargingEntryMaster success');
        this.toasterService.closeLoader();

        getDoc(documentReference).then((docSnapshot: any) => {
          if (docSnapshot.exists()) {
            const dataWithId = {
              id: docSnapshot.id,
              ...docSnapshot.data(),
            };
            let activityObj = {
              module: 'fuel',
              page: 'chargingEntry',
              collection: 'chargingEntryMaster',
              action: 'update',
            };
            //dataWithId['date'] = dataWithId.fuelDate;
            dataWithId['date'] = dataWithId.itemList[0].fuelDate;

            this.odometerService.updateVehicleMaster(dataWithId, 'update', activityObj);
          }
        });
        this.toasterService.success('Charging Entry Updated');
        return true;
      })
      .catch(error => {
        console.error('Charging Entry error', error);
        this.toasterService.showToasterWithAction(
          'Charging Entry Update Failed',
          'Ok'
        );
        return false;
      });
  }

  //delete chargingEntry
  /**
   * Deletes an existing Charging Entry Master
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  deleteChargingEntry(id: string, name: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'fuel',
      page: 'chargingEntryMaster',
      action: 'delete',
      title: name,
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('chargingEntryMaster', id, activityObj)
      .then(() => {
        console.log('deleteChargingEntryMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Charging Entry Deleted');
        return true;
      })
      .catch(error => {
        console.error('deleteChargingEntryMaster error', error);
        this.toasterService.showToasterWithAction(
          error || 'Charging Entry Delete Failed',
          'Ok'
        );
        return false;
      });
  }

  async deleteChargingEntryWithFlag(id: string, formData: any) {
    formData['status'] = 'Delete';
    console.log('Fuel Entry Master', formData, id);
    this.toasterService.showLoader('Deleting...');
    // const activityObj = {
    //   module: 'fuel',
    //   page: 'petroCard',
    //   action: 'delete',
    //   title: formData.cardName,
    //   documentId: id,
    // };
    const activityObj = {
      module: 'fuel',
      page: 'chargingEntryMaster',
      action: 'delete',
      title: formData?.referenceNumber,
      documentId: id,
    };

    try {
      await this.backendService
        .updateDocumentNew('chargingEntryMaster', id, formData, activityObj)
        .then(() => {
          console.log('Charging Entry Master success');
          this.toasterService.closeLoader();
          this.toasterService.success('Charging Entry Master Deleted');
          return true;
        })

    } catch (error) {
      console.error('Charging Entry Master error', error);
      this.toasterService.showToasterWithAction('Charging Entry Master Failed', 'Ok');
      this.toasterService.closeLoader();
      return false;
    }
    return
  }
}
