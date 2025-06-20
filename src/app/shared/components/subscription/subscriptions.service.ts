import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference, where } from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { Subscriptions } from '../../interfaces/subscriptions';

@Injectable({
  providedIn: 'root'
})
export class SubscriptionsService {
  subscription$ : Observable<DocumentData[]>;
  constructor(
    private backendService:BackendService,
    private toasterService:ToasterService
  ) { 
    this.getAllSubscriptions();  
  }



  
// create Subscription
/**
 * create Subscription
 * @param formData -The data to be added 
 * @returns boolean - true if successful,false if failed
 * 
 */
async createSubscription(formData:Subscriptions){
  this.toasterService.showLoader('Creating...');
  const activityObj={
    module:'userauthorization',
    page:'subscription',
    action:'create',
    title:formData.name,
  };
  return this.backendService
  .addDocumentNew('subscription',formData,activityObj)
  .then((documentReference:DocumentReference)=>{
    console.log('Subscription Create success', documentReference);
    this.toasterService.closeLoader();
    this.toasterService.success('Subscription Created');
    return true;
  })
  .catch(error => {
console.log('subscription error',error);
this.toasterService.showToasterWithAction(
  'Subscription Creation Failed',
  'Ok'
);
return false;
  });
}



  // update rolesBasedAuthorization
  /**
   * Updates an existing rolesBasedAuthorization
   * @param id - The id of rolesBasedAuthorization to be updated 
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updateRolesBasedAuthorization(id: string, formData: Subscriptions) {
    console.log('subscription', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'userauthorization',
      page: 'subscription',
      action: 'update',
      title: formData.name ,
      documentId: id,
    };    
    return this.backendService
      .updateDocumentNew('subscription', id, formData, activityObj)
      .then(() => {
        console.log('update subscription success');
        this.toasterService.closeLoader();
        this.toasterService.success('Subscription Updated');
        return true;
      })
      .catch(error => {
        console.error('Subscription error', error);
        this.toasterService.showToasterWithAction(
          'Subscription Update Failed',
          'Ok'
        );
        return false;
      });
  }


//get subscription
/**
 * Gets the data for subscription
 * @returns Observable of Subscription
 */
getAllSubscriptions(){
  this.subscription$ = this.backendService.getCollection('subscription');
  return this.subscription$;
}


//get subscription
/**
 * Gets the data for a subscription
 * @param id -The id of the subscription
 * @returns Observable of subscription
 **/

getSubscriptionByID(id:string){
  return this.backendService.getDocument('subscription',id);
}



//delete subscription
/**
 * Delete an existing subscription
 * @Param id - The id of document to be deleted
 * @returns boolean-true if successful,false if failed
 */

 deletesubscription(id:string ,name:string){
   this.toasterService.showLoader('Deleting...');
   const activityObj={
     module:'userauthorization',
     page:'subscription',
     action:'delete',
     title:name,
     documentId: id,
   };

   const checkForeignKey = {
    collection: ['accounts'],
    compareKey: 'accountId',
    id: id,
  };
   return this.backendService
   .deleteDocumentNew('subscription',id,activityObj,checkForeignKey)
   .then(()=>{
     console.log('delete Subscription success');
     this.toasterService.closeLoader();
     this.toasterService.success('Subscription Deleted');
     return true;
   })
   .catch(error =>{
     console.error('Subscription delete error',error);
     this.toasterService.showToasterWithAction(
    'Subscription Delete Failed',
    'Ok'
    );
   return false;
   });
   
    }





}











