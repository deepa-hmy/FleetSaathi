import { Injectable, inject } from '@angular/core';
import {
  DocumentData,
  Firestore,
  DocumentReference,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  where,
  QueryConstraint,
} from '@angular/fire/firestore';
import { Functions } from '@angular/fire/functions';
import { Observable } from 'rxjs';
import { PetroCardRecharge } from 'src/app/shared/interfaces/petro-card';
import { BackendService } from 'src/app/shared/services/backend.service';
import { DocAllocationService } from 'src/app/shared/services/doc-allocation.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class PetroCardRechargeService {
  petroCardReacharge$: Observable<DocumentData[]>;
  db: Firestore = inject(Firestore); // inject Cloud Firestore
  functions: Functions = inject(Functions);

  constructor(
    private toasterService: ToasterService,
    private docService: DocAllocationService,
    private backendService: BackendService
  ) {
    this.getAllPetroCardRecharge();
  }

  async createPetroCardRecharge(formData: PetroCardRecharge) {
    console.log('formData', formData);
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'fuel',
      page: 'petroCardRecharge',
      action: 'create',
      title: formData.referenceNumber,
    };
    //check if duplicate card number exists
    // const numberExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'petroCardMaster',
    //   'cardNumber',
    //   formData.cardNumber
    // );
    // if (numberExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Petro Card Creation Failed: Duplicate Card Number',
    //     'Ok'
    //   );
    //   return false;
    // }

    try {
      console.log('data', formData.referenceDate);
      const data = await this.docService.docAllocation(
        'petroCardRecharge',
        formData.referenceDate
      );
      console.log('data', data);
      if (data) {
        formData.referenceNumber = data;
        return this.backendService
          .addDocumentNew('petroCardRecharge', formData, activityObj)
          .then((documentReference: DocumentReference) => {
            // the documentReference provides access to the newly created document
            console.log('petroCardRecharge success', documentReference);
            this.toasterService.closeLoader();
            this.toasterService.success('Petro Card Recharge Created');
            return true;
          })
          .catch(error => {
            console.error('creatPetroCardRecharge error', error);
            this.toasterService.showToasterWithAction(
              'Petro Card Recharge Failed',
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
      console.error('Error getting last inserted record:', error);
      return false;
    }
  }

  // get petroCardRecharge
  /**
   * Gets the data for Petro Card Recharge
   * @returns Observable of Petro Card Recharge
   * */
  // getAllPetroCardRecharge(type?: string) {
  //   const q = []

  //   if (type && type === "both") {
  //     q.push(where('status', '==', 'Active'))
  //     q.push(where("isSampleMode", "==", this.backendService.isSampleMode.value.isSampleMode))
  //   }
  //   q.push(where("isSampleMode", "==", this.backendService.isSampleMode.value.isSampleMode))
  //   q.push(orderBy('referenceNumber', 'asc'))



  //   this.petroCardReacharge$ =
  //     this.backendService.getCollection('petroCardRecharge', q);
  //   return this.petroCardReacharge$;
  // }

  getAllPetroCardRecharge(type?: string) {
    const q: QueryConstraint[] = [
      where("isSampleMode", "==", this.backendService.isSampleMode.value.isSampleMode)
    ];

    if (type && type === "both") {
      q.push(where('status', '==', 'Active'));
    }

    q.push(orderBy('referenceNumber', 'desc'));

    this.petroCardReacharge$ = this.backendService.getCollection('petroCardRecharge', q);
    return this.petroCardReacharge$;
  }


  // get petroCardRecharge
  /**
   * Gets the data for a petro card recharge
   * @param id - The id of the petro card recharge
   * @returns Observable of petro card recharge
   * */
  getPetroCardRecharge(id: string) {
    return this.backendService.getDocument('petroCardRecharge', id);
  }

  // update Petro card recharge
  /**
   * Updates an existing Petro card recharge
   * @param id - The id of Petro card recharge to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updatePetroCardRecharge(id: string, formData: PetroCardRecharge, newactivityObjData?: any,
    currentactivityObjData?: any) {
    console.log('updatePetroCard', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'fuel',
      page: 'petroCardRecharge',
      action: 'update',
      title: formData.referenceNumber,
      documentId: id,
    };
    //check if duplicate Report Issue Entry name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'petroCardMaster',
    //   'cardName',
    //   formData.cardName,
    //   id
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Petro Card Updation Failed: Duplicate Petro Card Name',
    //     'Ok'
    //   );
    //   return false;
    // }

    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData

    }

    return this.backendService
      .updateDocumentNew('petroCardRecharge', id, formData, activityObj, activityCompareData)
      .then(() => {
        console.log('petroCardRecharge success');
        this.toasterService.closeLoader();
        this.toasterService.success('Petro Card Recharge Updated');
        return true;
      })
      .catch(error => {
        console.error('Petro Card Recharge error', error);
        this.toasterService.showToasterWithAction(
          'Petro Card Recharge Update Failed',
          'Ok'
        );
        return false;
      });
  }

  //delete petroCardRecharge
  /**
   * Deletes an existing Petro Card Recharge
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  async deletePetroCardRecharge(id: string, name: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'fuel',
      page: 'petroCardRecharge',
      action: 'delete',
      title: name,
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('petroCardRecharge', id, activityObj)
      .then(() => {
        console.log('deletePetroCardRecharge success');
        this.toasterService.closeLoader();
        this.toasterService.success('Petro Card Recharge Deleted');
        return true;
      })
      .catch(error => {
        console.error('deletePetroCardRecharge error', error);
        this.toasterService.showToasterWithAction(
          error || 'Petro Card Recharge Delete Failed',
          'Ok'
        );
        return false;
      });


  }

  async deletePetroCardRechargeWithFlag(id: string, formData: any) {
    formData['status'] = 'Delete';
    console.log('deletelocationMaster', formData, id);
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'fuel',
      page: 'petroCardRecharge',
      action: 'delete',
      title: formData.referenceNumber,
      documentId: id,
    };

    // const query = where('petroCardId', '==', id);
    // const foreignKeyExists = await this.backendService.checkForeginKeyExist('petroCardLedger', query);
    // console.log("foreignKeyExists", foreignKeyExists);

    // if (foreignKeyExists) {
    //   this.toasterService.success("This Action can't be performed because it's used in Petro Recharge Entry");
    //   // this.toasterService.closeLoader();
    //   return false;
    // }

    // try {
    //   const fuelEntryMasterData = await firstValueFrom(this.backendService.getCollection('fuelEntryMaster'));
    //   console.log("fuelEntryMasterData response", fuelEntryMasterData);

    //   const hasRelatedEntries = fuelEntryMasterData.some((doc: { [x: string]: { paymentMode: string; }[]; }) =>
    //     doc['itemList'].some((item: { paymentMode: string; }) => item.paymentMode === id)
    //   );

    //   if (hasRelatedEntries) {
    //     this.toasterService.success("This Action can't be performed because it's used in Fuel Entry");
    //     // this.toasterService.closeLoader();
    //     return false;
    //   }

    await this.backendService
      .updateDocumentNew('petroCardRecharge', id, formData, activityObj)
      .then(() => {
        console.log('deletePetroCardRecharge success');
        this.toasterService.closeLoader();
        this.toasterService.success('Petro Card Recharge Deleted');
        return true;
      }).
      catch((error) => {
        console.error('deletePetroCardMaster error', error);
        this.toasterService.showToasterWithAction('Petro Card Delete Failed', 'Ok');
        this.toasterService.closeLoader();
        return false;
      })

    // } catch (error) {
    //   console.error('deletePetroCardMaster error', error);
    //   this.toasterService.showToasterWithAction('Petro Card Delete Failed', 'Ok');
    //   this.toasterService.closeLoader();
    //   return false;
    // }
    return
    // return 
    //   .catch (error => {
    //   console.error('Petro Card Master error', error);
    //   this.toasterService.showToasterWithAction(
    //     'Petro Card Master Deleted Failed',
    //     'Ok'
    //   );
    //   return false;
    // });
  }
}
