import { inject, Injectable } from '@angular/core';
import { collection, DocumentData, DocumentReference, Firestore, getDocs, query, where } from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { UserRolesAssociation } from '../../interfaces/user-roles-association';


export interface UserRoleAssociation {
  roleId: string;
  userId: string;
}

@Injectable({
  providedIn: 'root',
})
export class UserRolesAssociationService {
   db: Firestore = inject(Firestore); // inject Cloud Firestore
  userRoleAssociation$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.getAllUserRoleAssociation();
   
  }


  // create UserRoleAssociation
  /**
   * Creates a new UserRoleAssociation
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createUserRoleAssociation(formData: UserRolesAssociation,roleName:string ,userName:String) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'userauthorization',
      page: 'userrolesassociation',
      action: 'create',
      title: 'Role:' + roleName + ','+' User: '+ userName ,
    };
    //check if duplicate User and Role exists
    const roleUserExists = await this.checkRoleUserExists(
      formData.roleId,
      formData.userId
    );
    if (roleUserExists) {
      this.toasterService.showToasterWithAction(
        'User Role Association Creation Failed. User and Role Already Exists',
        'Ok'
      );
      return false;
    } 
    return this.backendService
      .addDocumentNew('userRoleAssociation', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('userRoleAssociation success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('User Role Association Created');
        return true;
      })
      .catch(error => {
        console.error('User Role Association error', error);
        this.toasterService.showToasterWithAction(
          'User Role Association Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  // get userRoleAssociation
  /**
   * Gets the data for User Role Association
   * @returns Observable of User Role Association
   * */
  getAllUserRoleAssociation() {
    this.userRoleAssociation$ = this.backendService.getCollection('userRoleAssociation');
    return this.userRoleAssociation$;
  }


  // get userRoleAssociation
  /**
   * Gets the data for a userRoleAssociation
   * @param roleId - The roleId of the userRoleAssociation
   * @returns userRoleAssociation for roleID
   * */
  getUserRoleAssociationByRoleId(roleId: string) {
    const queries=[where('roleId','==',roleId)];
     return this.backendService.getCollection<UserRoleAssociation>('userRoleAssociation', queries);
  }


  
  // get userRoleAssociation
  /**
   * Gets the data for a userRoleAssociation
   * @param userId - The userId of the userRoleAssociation
   * @returns userRoleAssociation for userId
   * */
  getUserRoleAssociationByUserId(userId: string) {
    const queries=[where('userId','==',userId) ];
     return this.backendService.getCollection('userRoleAssociation', queries);
  }



   // get userRoleAssociation
  /**
   * Gets the data for a userRoleAssociation
   * @param id - The id of the userRoleAssociation
   * @returns Observable of userRoleAssociation
   * */
  getUserRoleAssociation(id: string) {
    return this.backendService.getDocument('userRoleAssociation', id);
  }

  // update userRoleAssociation
  /**
   * Updates an existing userRoleAssociation
   * @param id - The id of userRoleAssociation to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updateUserRoleAssociation(id: string, formData: UserRolesAssociation,roleName:string ,userName:String) {
    console.log('userRoleAssociation', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'userauthorization',
      page: 'userrolesassociation',
      action: 'update',
      title: 'Role:' + roleName + ','+' User: '+ userName ,
      documentId: id,
    };    
    return this.backendService
      .updateDocumentNew('userRoleAssociation', id, formData, activityObj)
      .then(() => {
        console.log('updateUserRoleAssociation success');
        this.toasterService.closeLoader();
        this.toasterService.success('User Role Association Updated');
        return true;
      })
      .catch(error => {
        console.error('userRoleAssociation error', error);
        this.toasterService.showToasterWithAction(
          'User Role Association Update Failed',
          'Ok'
        );
        return false;
      });
  }

  //delete userRoleAssociation
  /**
   * Deletes an existing User Role Association
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  deleteUserRoleAssociation(id: string, name: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'userauthorization',
      page: 'userrolesassociation',
      action: 'delete',
      title: name,
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('userRoleAssociation', id, activityObj)
      .then(() => {
        console.log('delete User Role Association success');
        this.toasterService.closeLoader();
        this.toasterService.success('User Role Association Deleted');
        return true;
      })
      .catch(error => {
        console.error('delete User Role Association error', error);
        this.toasterService.showToasterWithAction(
          'User Role Association Delete Failed',
          'Ok'
        );
        return false;
      });
  }

 //check if user role exists
  /**
   *  Checks if a user role  exists
   * @param userId - The userId of the userRolesAssociation
   * @param model - The roleId of the userRolesAssociation
   * @returns Promise<boolean>
   * */
  async checkRoleUserExists(role: string, user: string) {
    try {
      // get a reference to the required collection
      const dbCollection = collection(this.db, 'userRoleAssociation');
      // Create a query against the collection.
      const q = query(dbCollection, where('role', '==', role) ,where('user','==',user));
      const querySnapshot = await getDocs(q);
      // if role  and user does not exist return false
      if (querySnapshot.empty) return false;     
      return true;
    } catch (error: any) {
      console.log('Error getting document:', error);
      return true;
    }
  }


}





