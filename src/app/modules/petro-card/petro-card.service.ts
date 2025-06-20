import { Injectable, inject } from '@angular/core';
import {
  DocumentData,
  DocumentReference,
  Firestore,
  orderBy,
  query,
  where,
} from '@angular/fire/firestore';
import { Functions } from '@angular/fire/functions';
import { firstValueFrom, Observable } from 'rxjs';
import { PetroCard } from 'src/app/shared/interfaces/petro-card';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class PetroCardService {
  petroCard$: Observable<DocumentData[]>;
  db: Firestore = inject(Firestore); // inject Cloud Firestore
  functions: Functions = inject(Functions);

  constructor(
    private toasterService: ToasterService,
    private backendService: BackendService
  ) {
    this.getAllPetroCard();
  }

  async createPetroCard(formData: PetroCard) {
    console.log('formData', formData);
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'fuel',
      page: 'petroCard',
      action: 'create',
      title: formData.cardNumber,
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
    // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'petroCardMaster',
    //   'cardName',
    //   formData.cardName
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Petro Card Creation Failed: Duplicate Card Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .addDocumentNew('petroCardMaster', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('petroCard success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Petro card Created');
        return true;
      })
      .catch(error => {
        console.error('creatEmployeeMaster error', error);
        this.toasterService.showToasterWithAction(
          'Petro card Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  // get petroCardMaster
  /**
   * Gets the data for Petro Card
   * @returns Observable of Petro Card
   * */
  getAllPetroCard(type?: string) {
    const q = [where("isSampleMode", "==", this.backendService.isSampleMode.value.isSampleMode), orderBy('cardNumber', 'asc')]
    if (type && type === "both") {
      q.push(where("status", "in", ['Active', 'Inactive']))
    }
    if (type && type === "Active") {
      q.push(where("status", "==", 'Active'))
    }
    // q.push()
    this.petroCard$ = this.backendService.getCollection('petroCardMaster', q);
    return this.petroCard$;
  }

  // get petroCardMaster
  /**
   * Gets the data for a petro card master
   * @param id - The id of the petro card master
   * @returns Observable of petro card master
   * */
  getPetroCard(id: string) {
    return this.backendService.getDocument('petroCardMaster', id);
  }

  // update Petro card master
  /**
   * Updates an existing Petro card master
   * @param id - The id of Petro card master to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updatePetroCard(id: string, formData: PetroCard, flag: string, newactivityObjData?: any,
    currentactivityObjData?: any) {
    console.log('updatePetroCard', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'fuel',
      page: 'petroCard',
      action: 'update',
      title: formData.cardNumber,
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
    // const numberExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'petroCardMaster',
    //   'cardNumber',
    //   formData.cardNumber,
    //   id
    // );
    // if (numberExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Petro Card Updation Failed: Duplicate Petro Card Number',
    //     'Ok'
    //   );
    //   return false;
    // }

    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData

    }
    return this.backendService
      .updateDocumentNew('petroCardMaster', id, formData, activityObj, activityCompareData)
      .then(() => {
        console.log('petroCard success');
        this.toasterService.closeLoader();
        if (flag === 'update')
          this.toasterService.success('Petro Card Updated');
        if (flag === 'deleteVehicle')
          this.toasterService.success('Vehicle Removed');
        if (flag === 'addVehicle')
          this.toasterService.success('Vehicle Assigned');
        return true;
      })
      .catch(error => {
        console.error('Petro Card error', error);
        this.toasterService.showToasterWithAction(
          'Petro Card Update Failed',
          'Ok'
        );
        return false;
      });
  }



  //delete petroCardMaster
  /**
   * Deletes an existing Petro Card Master
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  // async deletePetroCard(id: string, name: string) {
  //   console.log("id", id);
  //   console.log("name", name);

  //   this.toasterService.showLoader('Deleting...');
  //   const activityObj = {
  //     module: 'fuel',
  //     page: 'petroCard',
  //     action: 'delete',
  //     title: name,
  //     documentId: id,
  //   };
  //   let query = where('petroCardId', '==', id)
  //   let data = await this.backendService.checkForeginKeyExist('petroCardLedger', query)
  //   console.log("data", data);

  //   if (data) {
  //     return this.toasterService.success("This Action can't be performed because it's used in Petro Recharge Entry");
  //   }
  //   else {
  //     let fuelEntryMasterData = await this.backendService.getCollection('fuelEntryMaster');
  //     fuelEntryMasterData.subscribe(res=>{
  //       console.log("response",res);

  //       let filteredData = res.some((doc) => 
  //         doc['itemList'].some((item: { paymentMode: string; }) => item.paymentMode === id)
  //       );
  //       console.log("filteredData",filteredData);
  //       if(filteredData)
  //       {
  //         return this.toasterService.success("This Action can't be performed because it's used in Fuel Entry");
  //       }
  //       else{
  //         return this.backendService
  //         .deleteDocumentNew('petroCardMaster', id, activityObj)
  //         .then(() => {
  //           console.log('deletePetroCardMaster success');
  //           this.toasterService.closeLoader();
  //           this.toasterService.success('Petro Card Deleted');
  //           return true;
  //         })
  //         .catch(error => {
  //           console.error('deletePetroCardMaster error', error);
  //           this.toasterService.showToasterWithAction(
  //             error || 'Petro Card Delete Failed',
  //             'Ok'
  //           );
  //           return false;
  //         });
  //       }

  //     })
  //     // let query = where('itemList', 'array-contains', { 'paymentMode':id })
  //     // let data = await this.backendService.checkForeginKeyExist('fuelEntryMaster', query)
  //   }
  // }


  async deletePetroCard(id: string, name: string) {
    console.log("id", id);
    console.log("name", name);

    this.toasterService.showLoader('Deleting...');

    const activityObj = {
      module: 'fuel',
      page: 'petroCard',
      action: 'delete',
      title: name,
      documentId: id,
    };

    const query = where('petroCardId', '==', id);
    const foreignKeyExists = await this.backendService.checkForeginKeyExist('petroCardLedger', query);
    console.log("foreignKeyExists", foreignKeyExists);

    if (foreignKeyExists) {
      this.toasterService.success("This Action can't be performed because it's used in Petro Recharge Entry");
      // this.toasterService.closeLoader();
      return false;
    }

    try {
      const fuelEntryMasterData = await firstValueFrom(this.backendService.getCollection('fuelEntryMaster'));
      console.log("fuelEntryMasterData response", fuelEntryMasterData);

      const hasRelatedEntries = fuelEntryMasterData.some((doc: { [x: string]: { paymentMode: string; }[]; }) =>
        doc['itemList'].some((item: { paymentMode: string; }) => item.paymentMode === id)
      );

      if (hasRelatedEntries) {
        this.toasterService.success("This Action can't be performed because it's used in Fuel Entry");
        // this.toasterService.closeLoader();
        return false;
      }

      await this.backendService.deleteDocumentNew('petroCardMaster', id, activityObj);
      console.log('deletePetroCardMaster success');
      // this.toasterService.closeLoader();
      this.toasterService.success('Petro Card Deleted');
      return true;

    } catch (error) {
      console.error('deletePetroCardMaster error', error);
      this.toasterService.showToasterWithAction('Petro Card Delete Failed', 'Ok');
      this.toasterService.closeLoader();
      return false;
    }
  }

  async deletePetroCardWithFlag(id: string, formData: any) {
    formData['status'] = 'Delete';
    console.log('deletelocationMaster', formData, id);
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'fuel',
      page: 'petroCard',
      action: 'delete',
      title: formData.cardName,
      documentId: id,
    };

    const query = where('petroCardId', '==', id);
    const foreignKeyExists = await this.backendService.checkForeginKeyExist('petroCardLedger', query);
    console.log("foreignKeyExists", foreignKeyExists);

    if (foreignKeyExists) {
      this.toasterService.success("This Action can't be performed because it's used in Petro Recharge Entry");
      // this.toasterService.closeLoader();
      return false;
    }

    try {
      const fuelEntryMasterData = await firstValueFrom(this.backendService.getCollection('fuelEntryMaster'));
      console.log("fuelEntryMasterData response", fuelEntryMasterData);

      const hasRelatedEntries = fuelEntryMasterData.some((doc: { [x: string]: { paymentMode: string; }[]; }) =>
        doc['itemList'].some((item: { paymentMode: string; }) => item.paymentMode === id)
      );

      if (hasRelatedEntries) {
        this.toasterService.success("This Action can't be performed because it's used in Fuel Entry");
        // this.toasterService.closeLoader();
        return false;
      }

      await this.backendService
        .updateDocumentNew('petroCardMaster', id, formData, activityObj)
        .then(() => {
          console.log('Petro Card Master success');
          this.toasterService.closeLoader();
          this.toasterService.success('Petro Card Master Deleted');
          return true;
        })

    } catch (error) {
      console.error('deletePetroCardMaster error', error);
      this.toasterService.showToasterWithAction('Petro Card Delete Failed', 'Ok');
      this.toasterService.closeLoader();
      return false;
    }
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
