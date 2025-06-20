import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference, orderBy, where } from '@firebase/firestore';
import { Observable } from 'rxjs';
import { PetroCardRecharge } from 'src/app/shared/interfaces/petro-card';
import { BackendService } from 'src/app/shared/services/backend.service';
import { DocAllocationService } from 'src/app/shared/services/doc-allocation.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root'
})
export class PetroCardWithdrawService {

  constructor(private backendService:BackendService, private toasterService: ToasterService,private docService: DocAllocationService) { }

  petroCardWithdraw$: Observable<DocumentData[]>;
    getAllPetroCardWithdraw(type?: string) {
      const q =  [where("isSampleMode", "==", this.backendService.isSampleMode.value.isSampleMode),orderBy('referenceNumber', 'asc')];
  
      if (type && type === "both") {
        q.push(where('status', 'in', ['Active', 'Inactive']));
      }
  
      if (type && type === "Active") {
        q.push(where('status', '==', 'Active'));
      }
    
      this.petroCardWithdraw$ = this.backendService.getCollection('petroCardWithdraw', q);
      return this.petroCardWithdraw$;
    }

    async deletePetroCardWithdraweWithFlag(id: string, formData: any) {
      formData['status'] = 'Delete';
      console.log('deletelocationMaster', formData, id);
      this.toasterService.showLoader('Deleting...');
      const activityObj = {
        module: 'fuel',
        page: 'petroCardWithdraw',
        action: 'delete',
        title: formData.referenceNumber,
        documentId: id,
      };
  
      await this.backendService
        .updateDocumentNew('petroCardWithdraw', id, formData, activityObj)
        .then(() => {
          console.log('deletepetroCardWithdraw success');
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
      return
    }

     async createPetroCardWithdraw(formData: any,updatePetroData:any) {
        console.log('formData', formData);
        this.toasterService.showLoader('Creating...');
        const activityObj = {
          module: 'fuel',
          page: 'petroCardRecharge',
          action: 'create',
          title: formData.referenceNumber,
        };
        try {
          console.log('data', formData.referenceDate);
          const data = await this.docService.docAllocation(
            'petroCardWithdraw',
            formData.referenceDate
          );
          console.log('data', data);
          if (data) {
            formData.referenceNumber = data;
            return this.backendService
              .addDocumentNew('petroCardWithdraw', formData, activityObj)
              .then(async(documentReference: DocumentReference) => {
                await this.backendService.updateSpecificKeyDocument('petroCardMaster', formData.petroCardNumber, updatePetroData);
                // the documentReference provides access to the newly created document
                console.log('petroCardWithdraw success', documentReference);
                this.toasterService.closeLoader();
                this.toasterService.success('Petro Card Withdraw Success');
                return true;
              })
              .catch(error => {
                console.error('creatpetroCardWithdraw error', error);
                this.toasterService.showToasterWithAction(
                  'Petro Card Withdraw Failed',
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
       * Gets the data for a petro card recharge
       * @param id - The id of the petro card recharge
       * @returns Observable of petro card recharge
       * */
      getPetroCardRecharge(id: string) {
        return this.backendService.getDocument('petroCardWithdraw', id); 
      }
    
      // update Petro card recharge
      /**
       * Updates an existing Petro card recharge
       * @param id - The id of Petro card recharge to be updated
       * @param formData - The data to be updated
       * @returns boolean - true if successful, false if failed
       */
      async updatePetroCardRecharge(id: string, formData:any, newactivityObjData?: any,
        currentactivityObjData?: any,updatePetroData?:any) {
        console.log('updatePetroCard', formData, id);
        this.toasterService.showLoader('Updating...');
        const activityObj = {
          module: 'fuel',
          page: 'petroCardWithdraw',
          action: 'update',
          title: formData.referenceNumber,
          documentId: id,
        };
    
        let activityCompareData = {
          newactivityObjData,
          currentactivityObjData
    
        }
    
        return this.backendService
          .updateDocumentNew('petroCardWithdraw', id, formData, activityObj, activityCompareData)
          .then(() => {
            if(newactivityObjData.amount !== currentactivityObjData.amount){
              this.backendService.updateSpecificKeyDocument('petroCardMaster', formData.petroCardNumber, updatePetroData);
            }
            console.log('petroCardRecharge success');
            this.toasterService.closeLoader();
            this.toasterService.success('Petro Card Withdraw Updated');
            return true;
          })
          .catch(error => {
            console.error('Petro Card Recharge error', error);
            this.toasterService.showToasterWithAction(
              'Petro Card Withdraw Update Failed',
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

      getAllEmployee(){
        let query = [where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode),where('type', '==', 'driver'),where('status', '==', 'Active')];
        return this.backendService.getCollection('employeeMaster',query);
      }
    
  
}
