import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import {
  DocumentData,
  DocumentReference,
  Firestore,
  orderBy,
  query,
  where,
} from '@angular/fire/firestore';
@Injectable({
  providedIn: 'root'
})
export class FasttagCreationService {
  bankNames$: Observable<DocumentData[]>;
  bankNamesData$: Observable<DocumentData[]>;


  constructor(private backendService: BackendService, private toasterService: ToasterService) { }




  getAllBanksData() {
    this.bankNamesData$ = this.backendService.getCollection('bankName');
    return this.bankNamesData$;
  }



  getAllBankCreationData(type?: string) {
    if (type && type === "both") {
      const q = [where("status", "in", ['Active', 'Inactive']), orderBy('accountNo', 'asc'), where('isSampleMode', 'in', [this.backendService.isSampleMode.value.isSampleMode, 'both'])]
      this.bankNames$ = this.backendService.getCollection('fastTag', q);
      return this.bankNames$;
    }
    if (type && type === "Active") {
      const q = [where("status", "==", 'Active')]
      this.bankNames$ = this.backendService.getCollection('fastTag', q);
      return this.bankNames$;
    }
    return this.backendService.getCollection('fastTag');
  }

  getFastTagById(id: string) {
    return this.backendService.getDocument('fastTag', id);
  }

  createFastTag(formData: any) {
    console.log('formData', formData);
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'Fuel',
      page: 'FastTag',
      action: 'create',
      title: formData.accountNo,
    };
    return this.backendService
      .addDocumentNew('fastTag', formData, activityObj)
      .then((documentReference: DocumentReference) => {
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

  async deleteFastTagWithFlag(id: string, formData: any) {
    formData['status'] = 'Delete';
    console.log('fastTagMaster', formData, id);
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'fuel',
      page: 'FastTag',
      action: 'delete',
      title: formData.accountNo,
      documentId: id,
    };

    return this.backendService
      .updateDocumentNew('fastTag', id, formData, activityObj)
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


  async updateFastTagCard(id: string, formData: any, flag: string, newactivityObjData?: any,
    currentactivityObjData?: any) {
      this.toasterService.showLoader('Updating...');
      const activityObj = {
        module: 'fuel',
        page: 'FastTag',
        action: 'update',
        title: formData.accountNo,
        documentId: id,
      };
      let activityCompareData = {
        newactivityObjData,
        currentactivityObjData
      }
      console.log('updateFastTagCard', formData, id,activityCompareData);
    return this.backendService
      .updateDocumentNew('fastTag', id, formData, activityObj, activityCompareData)
      .then(() => {
        if (flag === 'update')
          this.toasterService.success('Petro Card Updated');
        if (flag === 'deleteVehicle')
          this.toasterService.success('Vehicle Removed');
        if (flag === 'addVehicle')
          this.toasterService.success('Vehicle Assigned');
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

}
