import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference, where } from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { Accounts } from '../../interfaces/accounts';

@Injectable({
  providedIn: 'root'
})
export class AccountsService {
  accounts$ : Observable<DocumentData[]>;
  constructor(
    private backendService:BackendService,
    private toasterService:ToasterService
  ) { 
    this.getAllAccounts();  
  }

  
// create accounts
/**
 * create accounts
 * @param formData -The data to be added 
 * @returns boolean - true if successful,false if failed
 * 
 */
async createAccounts(formData:Accounts,accountName:string){
  this.toasterService.showLoader('Creating...');
  const activityObj={
    module:'userauthorization',
    page:'accounts',
    action:'create',
    title:accountName,
  };
  return this.backendService
  .addDocumentNew('accounts',formData,activityObj)
  .then((documentReference:DocumentReference)=>{
    console.log('Accounts Create success', documentReference);
    this.toasterService.closeLoader();
    this.toasterService.success('Accounts Created');
    return true;
  })
  .catch(error => {
console.log('Accounts error',error);
this.toasterService.showToasterWithAction(
  'Accounts Creation Failed',
  'Ok'
);
return false;
  });
}



  // update accounts
  /**
   * Updates an existing accounts
   * @param id - The id of accounts to be updated 
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updateAccounts(id: string, formData: Accounts,accountName:string) {
    console.log('accounts', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'userauthorization',
      page: 'accounts',
      action: 'update',
      title: accountName ,
      documentId: id,
    };    
    return this.backendService
      .updateDocumentNew('accounts', id, formData, activityObj)
      .then(() => {
        console.log('update accounts success');
        this.toasterService.closeLoader();
        this.toasterService.success('Accounts Updated');
        return true;
      })
      .catch(error => {
        console.error('Accounts error', error);
        this.toasterService.showToasterWithAction(
          'Accounts Update Failed',
          'Ok'
        );
        return false;
      });
  }


//get accounts
/**
 * Gets the data for accounts
 * @returns Observable of accounts
 */
getAllAccounts(){
  this.accounts$ = this.backendService.getCollection('accounts');
  return this.accounts$;
}


//get accounts
/**
 * Gets the data for a accounts
 * @param id -The id of the accounts
 * @returns Observable of accounts
 **/

getAccountsById(id:string){
  return this.backendService.getDocument('accounts',id);
}
//delete accounts
/**
 * Delete an existing accounts
 * @Param id - The id of document to be deleted
 * @returns boolean-true if successful,false if failed
 */

 deleteAccounts(id:string ,name:string){
   this.toasterService.showLoader('Deleting...');
   const activityObj={
     module:'userauthorization',
     page:'accounts',
     action:'delete',
     title:name,
     documentId: id,
   };
   const checkForeignKey = {
    collection: ['masterFeatures'],
    compareKey: 'featureId',
    id: id,
  };
   return this.backendService
   .deleteDocumentNew('accounts',id,activityObj,checkForeignKey)
   .then(()=>{
     console.log('delete Accounts success');
     this.toasterService.closeLoader();
     this.toasterService.success('Accounts Deleted');
     return true;
   })
   .catch(error =>{
     console.error('Accounts delete error',error);
     this.toasterService.showToasterWithAction(
    'Subscription Delete Failed',
    'Ok'
    );
   return false;
   });
   
    }





}














