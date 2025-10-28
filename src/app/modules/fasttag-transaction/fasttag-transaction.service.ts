import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference, orderBy, where } from '@firebase/firestore';
import { Observable } from 'rxjs';
import { BackendService } from 'src/app/shared/services/backend.service';
import { DocAllocationService } from 'src/app/shared/services/doc-allocation.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root'
})
export class FasttagTransactionService {

  constructor(
    private toasterService: ToasterService,
    private backendService: BackendService,
    private docService: DocAllocationService
  ) {
    // this.getAllFastTagTransaction();
  }

  fastTagTransaction$: Observable<DocumentData[]>;
  plazaData$: Observable<DocumentData[]>;

  async createFastTagTransaction(formData: any) {
    console.log('formData', formData);
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'FasTag',
      page: 'FastTagTransaction',
      action: 'create',
      title: formData.transactionId,
    };
    console.log('data', formData.refDate);

    const data = await this.docService.docAllocation(
      'FastTagTransaction',
      formData.refDate
    );
    console.log('data refNumber', data);

    if (data) {
      formData.refId = formData?.refId || data;
      return this.backendService
        .addDocumentNew('fastTagTransaction', formData, activityObj)
        .then((documentReference: DocumentReference) => {
          // the documentReference provides access to the newly created document
          console.log('fastTagTransaction success', documentReference);
          this.toasterService.closeLoader();
          this.toasterService.success('FastTag Transaction Created');
          return documentReference?.id;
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


  async createPlazaMaster(formData: any) {
    console.log('formData', formData);
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'FasTag',
      page: 'FastTagTransaction',
      action: 'create',
      title: formData.tollplazaName,
    };
    return this.backendService
      .addDocumentNew('plazaMaster', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('Plaza Record success', documentReference?.id, documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Plaza Record Created');
        return documentReference?.id;
      })
      .catch(error => {
        console.error('Plaza Record Creation Error', error);
        this.toasterService.showToasterWithAction(
          'Plaza Record Failed',
          'Ok'
        );
        return false;
      });
  }


  async updatePlazaMaster(formData: any, id: string) {
    const activityObj = {
      module: 'FasTag',
      page: 'FastTagTransaction',
      action: 'update',
      title: formData.tollplazaName,
    };
    console.log("this.cityStateForm.value", formData, id);
    await this.backendService.updateDocumentNew('plazaMaster', id, formData, activityObj).then((result) => {
      this.toasterService.showToasterWithAction(
        'Plaza Record Updated',
        'Ok'
      );
      return true;
    }).catch(() => {
      this.toasterService.showToasterWithAction(
        'Plaza Record Failed',
        'Ok'
      );
      return false;
    })
    return false;
  }

  // get FastTagTransaction
  /**
   * Gets the data for FastTag Transaction
   * @returns Observable of FastTag Transaction
   * */
  getAllFastTagTransaction(type: string) {
    console.log("getAllFastTagTransaction type", type)
    if (type == 'Active') {
      const q = [where("status", "==", 'Active'), where('isSampleMode', 'in', [this.backendService.isSampleMode.value.isSampleMode, 'both'])]
      this.fastTagTransaction$ = this.backendService.getCollection('fastTagTransaction', q);
      return this.fastTagTransaction$;
    }
    else if (type == 'both') {
      const q = [where("status", "in", ['Active', 'Inactive']), where('isSampleMode', 'in', [this.backendService.isSampleMode.value.isSampleMode, 'both'])]
      this.fastTagTransaction$ = this.backendService.getCollection('fastTagTransaction', q);
      return this.fastTagTransaction$;
    }
    else {
      this.fastTagTransaction$ = this.backendService.getCollection('fastTagTransaction');
      return this.fastTagTransaction$;
    }
  }

  // get FastTag Transaction
  /**
   * Gets the data for a FastTag Transaction
   * @param id - The id of the FastTag Transaction
   * @returns Observable of FastTag Transaction
   * */
  getFastTagTransactionById(id: string) {
    return this.backendService.getDocument('fastTagTransaction', id);
  }

  getPlazaMasterById(id: string) {
    return this.backendService.getDocument('plazaMaster', id);
  }

  getAllPlazaMaster() {
    this.plazaData$ = this.backendService.getCollection('plazaMaster');
    return this.plazaData$;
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
  async updateFastTagTransaction(id: string, formData: any, flag: string, newactivityObjData?: any,
    currentactivityObjData?: any) {
    console.log('update fastTagTransaction', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'FastTag',
      page: 'FastTagTransaction',
      action: 'update',
      title: formData.transactionId,
      documentId: id,
    };
    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData

    }
    return this.backendService
      .updateDocumentNew('fastTagTransaction', id, formData, activityObj, activityCompareData)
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
      page: 'FastTagTransaction',
      action: 'delete',
      title: name,
      documentId: id,
    };

    try {
      await this.backendService.deleteDocumentNew('fastTagTransaction', id, activityObj);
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
      page: 'FastTagTransaction',
      action: 'delete',
      title: formData.transactionId,
      documentId: id,
    };

    await this.backendService
      .updateDocumentNew('fastTagTransaction', id, formData, activityObj)
      .then(() => {
        console.log('fastTagTransaction success');
        this.toasterService.closeLoader();
        this.toasterService.success('FastTag Transaction Deleted');
        return true;
      }).
      catch((error) => {
        console.error('delete FastTag Transaction error', error);
        this.toasterService.showToasterWithAction('FastTag Transaction Delete Failed', 'Ok');
        this.toasterService.closeLoader();
        return false;
      })
    return
  }
}
