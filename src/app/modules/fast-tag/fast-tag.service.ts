import { BackendService } from 'src/app/shared/services/backend.service';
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
import { FastTag } from 'src/app/shared/interfaces/petro-card';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root'
})
export class FastTagService {

  fastTagCard$: Observable<DocumentData[]>;
  db: Firestore = inject(Firestore); // inject Cloud Firestore
  functions: Functions = inject(Functions);

  constructor(
    private toasterService: ToasterService,
    private backendService: BackendService
  ) {
    this.getAllFastTag();
  }

  getAllFastTagMaster() {
    return this.backendService.getCollection('fastTag');
  }

  getAllBanksData() {
    return this.backendService.getCollection('fastTag');
  }

  getAllBankName() {
    return this.backendService.getCollection('bankName');
  }

  getAllVehicleData() {
    return this.backendService.getCollection('vehicleMaster');
  }

  async createFastTag(formData: any) {
  // async createPetroCard(formData: any) {
    console.log('formData', formData);
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'Fuel',
      page: 'FastTag',
      action: 'create',
      title: formData.fastTagId,
    };
    // check if duplicate card number exists
    // const numberExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'fastTagMaster',
    //   'fastTagId',
    //   formData.fastTagId
    // );
    // if (numberExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Fast Tag Creation Failed:  Duplicate Fast Tag Id',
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
    // return false;
    // }
    return this.backendService
      .addDocumentNew('fastTagMaster', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('fastTag success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('FastTag card Created');
        return true;
      })
      .catch(error => {
        console.error('Fast Tag Creation Error', error);
        this.toasterService.showToasterWithAction(
          'Fast Tag card Creation Failed',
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
  getAllFastTag(type?: string) {


    if (type && type === "both") {
      const q = [where("status", "in", ['Active', 'Inactive']), orderBy('fastTagId', 'asc'),where('isSampleMode', 'in', [this.backendService.isSampleMode.value.isSampleMode,'both'])]
      this.fastTagCard$ = this.backendService.getCollection('fastTagMaster', q);
      return this.fastTagCard$;
    }
    if (type && type === "Active") {
      const q = [where("status", "==", 'Active')]
      this.fastTagCard$ = this.backendService.getCollection('fastTagMaster', q);
      return this.fastTagCard$;
    }
    this.fastTagCard$ = this.backendService.getCollection('fastTagMaster');
    return this.fastTagCard$;
  }

  // get petroCardMaster
  /**
   * Gets the data for a petro card master
   * @param id - The id of the petro card master
   * @returns Observable of petro card master
   * */
  getFastTag(id: string) {
    return this.backendService.getDocument('fastTagMaster', id);
  }

  // update Petro card master
  /**
   * Updates an existing Petro card master
   * @param id - The id of Petro card master to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updateFastTagCard(id: string, formData: FastTag, flag: string, newactivityObjData?: any,
    currentactivityObjData?: any) {
    console.log('updatePetroCard', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'fuel',
      page: 'FastTag',
      action: 'update',
      title: formData.fastTagId,
      documentId: id,
    };
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'fastTagMaster',
    //   'fastTagId',
    //   formData.fastTagId!,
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
      .updateDocumentNew('fastTagMaster', id, formData, activityObj, activityCompareData)
      .then(() => {
        console.log('fastTag Update success');
        this.toasterService.closeLoader();
        return true;
      })
      .catch(error => {
        console.error('fastTag Card error', error);
        this.toasterService.showToasterWithAction(
          'Fast Tag Card Update Failed',
          'Ok'
        );
        return false;
      });
  }


  async deleteFastTag(id: string, name: string) {
    console.log("id", id);
    console.log("name", name);

    this.toasterService.showLoader('Deleting...');

    const activityObj = {
      module: 'fuel',
      page: 'FastTag',
      action: 'delete',
      title: name,
      documentId: id,
    };

    try {
      await this.backendService.deleteDocumentNew('fastTagMaster', id, activityObj);
      console.log('fastTagMaster success');
      this.toasterService.success('FastTag Card Deleted');
      return true;

    } catch (error) {
      console.error('fastTagMaster error', error);
      this.toasterService.showToasterWithAction('FastTag Card Delete Failed', 'Ok');
      this.toasterService.closeLoader();
      return false;
    }
  }
  async deleteFastTagWithFlag(id: string, formData: any) {
    formData['status'] = 'Delete';
    console.log('fastTagMaster', formData, id);
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'fuel',
      page: 'FastTag',
      action: 'delete',
      title: formData.fastTagId,
      documentId: id,
    };

    return this.backendService
      .updateDocumentNew('fastTagMaster', id, formData, activityObj)
      .then(() => {
        console.log('fastTagMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('fastTagMaster Deleted');
        return true;
      })
      .catch(error => {
        console.error('fastTagMaster error', error);
        this.toasterService.showToasterWithAction(
          'fastTagMaster Failed',
          'Ok'
        );
        return false;
      });
  }

}
