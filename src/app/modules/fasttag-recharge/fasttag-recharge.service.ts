import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference, orderBy, where } from '@firebase/firestore';
import { Observable } from 'rxjs';
import { BackendService } from 'src/app/shared/services/backend.service';
import { DocAllocationService } from 'src/app/shared/services/doc-allocation.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root'
})
export class FasttagRechargeService {


  constructor(
    private toasterService: ToasterService,
    private backendService: BackendService,
    private docService: DocAllocationService
  ) {
    // this.getAllFastTagRecharge();
  }

  fastTagTransaction$: Observable<DocumentData[]>;
  plazaData$: Observable<DocumentData[]>;

  async createFastTagRecharge(formData: any) {
    console.log('formData', formData);
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'FasTag',
      page: 'fastTagRecharge',
      action: 'create',
      title: formData.transactionId,
    };
    console.log('data', formData.refDate);

    const data = await this.docService.docAllocation(
      'FastTagRecharge',
      formData.referenceDate
    );
    console.log('data refNumber', data);

    if (data) {
      formData.referenceNumber = formData?.referenceNumber || data;
      return this.backendService
        .addDocumentNew('fastTagRecharge', formData, activityObj)
        .then((documentReference: DocumentReference) => {
          // the documentReference provides access to the newly created document
          console.log('fastTagTransaction success', documentReference);
          this.toasterService.closeLoader();
          this.toasterService.success('FastTag Transaction Created');
          return true;
        })
        .catch(error => {
          console.error('FastTag Transaction Creation Error', error);
          this.toasterService.showToasterWithAction(
            'FastTag Transaction Creation Failed',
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

  // get FastTagTransaction
  /**
   * Gets the data for FastTag Transaction
   * @returns Observable of FastTag Transaction
   * */
  getAllFastTagRecharge(type: string) {
    console.log("getAllFastTagRecharge type", type)
    if (type == 'Active') {
      const q = [where("status", "==", 'Active'), where('isSampleMode', 'in', [this.backendService.isSampleMode.value.isSampleMode, 'both'])]
      this.fastTagTransaction$ = this.backendService.getCollection('fastTagRecharge', q);
      return this.fastTagTransaction$;
    }
    else if (type == 'both') {
      const q = [where("status", "in", ['Active', 'Inactive']), where('isSampleMode', 'in', [this.backendService.isSampleMode.value.isSampleMode, 'both'])]
      this.fastTagTransaction$ = this.backendService.getCollection('fastTagRecharge', q);
      return this.fastTagTransaction$;
    }
    else {
      this.fastTagTransaction$ = this.backendService.getCollection('fastTagRecharge');
      return this.fastTagTransaction$;
    }
  }

  // get FastTag Transaction
  /**
   * Gets the data for a FastTag Transaction
   * @param id - The id of the FastTag Transaction
   * @returns Observable of FastTag Transaction
   * */
  getFastTagRechargeById(id: string) {
    return this.backendService.getDocument('fastTagRecharge', id);
  }


  getAllVehicleOfLoggedinUser() {
    return this.backendService.getAllVehicleMasterOfLoggedInUser('Active');
  }

  getAllVehicleMaster() {
    return this.backendService.getCollection('vehicleMaster');
  }

  // update FastTag Transaction
  /**
   * Updates an existing FastTag Transaction
   * @param id - The id of FastTag Transaction
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updateFastTagRecharge(id: string, formData: any, flag: string, newactivityObjData?: any,
    currentactivityObjData?: any) {
    console.log('update fastTagTransaction', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'FastTag',
      page: 'fastTagRecharge',
      action: 'update',
      title: formData.transactionId,
      documentId: id,
    };
    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData

    }
    return this.backendService
      .updateDocumentNew('fastTagRecharge', id, formData, activityObj, activityCompareData)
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


  async deleteFastTagTransaction(id: string, name: string) {
    console.log("id", id);
    console.log("name", name);

    this.toasterService.showLoader('Deleting...');

    const activityObj = {
      module: 'FastTag',
      page: 'fastTagRecharge',
      action: 'delete',
      title: name,
      documentId: id,
    };

    try {
      await this.backendService.deleteDocumentNew('fastTagRecharge', id, activityObj);
      console.log('fastTagTransaction success');
      this.toasterService.success('fastTag Transaction Card Deleted');
      return true;

    } catch (error) {
      console.error('fastTagTransaction error', error);
      this.toasterService.showToasterWithAction('fastTag Transaction Card Delete Failed', 'Ok');
      this.toasterService.closeLoader();
      return false;
    }
  }


  async deleteFastTagWithFlag(id: string, formData: any) {
    formData['status'] = 'Delete';
    console.log('deletelocationMaster', formData, id);
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'FastTag',
      page: 'fastTagRecharge',
      action: 'delete',
      title: formData.transactionId,
      documentId: id,
    };

    await this.backendService
      .updateDocumentNew('fastTagRecharge', id, formData, activityObj)
      .then(() => {
        console.log('fastTagTransaction success');
        this.toasterService.closeLoader();
        this.toasterService.success('FastTag Transaction Deleted');
        return true;
      }).
      catch((error: any) => {
        console.error('delete FastTag Transaction error', error);
        this.toasterService.showToasterWithAction('FastTag Transaction Delete Failed', 'Ok');
        this.toasterService.closeLoader();
        return false;
      })
    return
  }
}
