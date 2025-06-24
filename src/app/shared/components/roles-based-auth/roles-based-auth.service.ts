import { Injectable } from '@angular/core';
import {
  DocumentData,
  DocumentReference,
  where,
} from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { RolesBasedAuthData, RolesBasedAuthorization } from '../../interfaces/roles-based-auth';
@Injectable({
  providedIn: 'root',
})
export class RolesBasedAuthService {
  rolesBasedAuthorization$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.getAllRolesBasedAuthorization();
   
  }

  // create RolesBased Authorization
  /**
   * create RolesBased Authorization
   * @param formData -The data to be added
   * @returns boolean - true if successful,false if failed
   *
   */
  // async createRolesBasedAuthorization(
  //   formData: RolesBasedAuthData,
  //   roleName: string,
  //   moduleName:string
  // ) {
  //   this.toasterService.showLoader('Creating...');
  //   const activityObj = {
  //     module: 'authorization',
  //     page: 'rolesbasedauthorization',
  //     action: 'create',
  //     title: 'Role:' + roleName  +'- Module:'+ moduleName ,
  //   };
  //   return this.backendService
  //     .addDocumentNew('rolesBasedAuthorization', formData, activityObj)
  //     .then((documentReference: DocumentReference) => {
  //       console.log('rolesBasedAuthorization success', documentReference);
  //       this.toasterService.closeLoader();
  //       this.toasterService.success('Record Created Successfully');
  //       return true;
  //     })
  //     .catch(error => {
  //       console.log('Roles Based Authorization error', error);
  //       this.toasterService.showToasterWithAction(
  //         'Roles Based Autorization Creation Failed',
  //         'Ok'
  //       );
  //       return false;
  //     });
  // }

  async createRolesBasedAuthorization(
    formData: any,
    roleName: string
  ) {
    this.toasterService.showLoader('Creating...');   
    const activityObj = {
      module: 'authorization',
      page: 'rolesBasedAuthorization',
      action: 'create',
      title: 'Role:' + roleName  ,
    };
    return this.backendService
      .addRoleBaseAuthDoc('rolesBasedAuthorization', formData, activityObj)
      .then((documentReference: any) => {
        console.log('rolesBasedAuthorization success', documentReference);
        this.toasterService.closeLoader();
         this.toasterService.success('Record Updated Successfully');
        return true;
      })
      .catch(error => {
        console.log('Roles Based Authorization error', error);
        this.toasterService.showToasterWithAction(
          'Roles Based Autorization Updated Failed',
          'Ok'
        );
        return false;
      });
  }

  //get rolesBasedAuthorization
  /**
   * Gets the data for rolesBasedAuthorization
   * @returns Observable of Roles Based Authorization
   */
  getAllRolesBasedAuthorization() {
    this.rolesBasedAuthorization$ = this.backendService.getCollection(
      'rolesBasedAuthorization'
    );
    return this.rolesBasedAuthorization$;
  }

  //get rolesBasedAutorization
  /**
   * Gets the data for a rolesBasedAuthorization
   * @param id -The id of the rolesBasedauthorization
   * @returns Observable of rolesBaseAuthorization
   **/

  // getRolesBasedAuthorization(id:string){
  //   return this.backendService.getDocument('rolesBasedAuthorization',id);
  // }

  // getRolesBasedAuthorization(roleId:string ,module:string)
  // {
  //     const queries=[where('roleId','==',roleId),where('module','==',module) ];
  //     return this.backendService.getCollection('rolesBasedAuthorization', queries);
  // }

  getRolesBasedAuthorization(userId: string, module: string, page: string) {
    return this.backendService
      .getRoleBasedAuthData(userId, module, page)
      .then(data => {
        console.log("getRolesBasedAuthorization",data);
        return data;
      })
      .catch(err => {
        console.log('error while fetching data');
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
  async updateRolesBasedAuthorization(
    id: string,
    formData: RolesBasedAuthorization,
    roleName: string,
    moduleName: String
  ) {
    console.log('rolesBasedAuthorization', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'authorization',
      page: 'rolesBasedAuthorization',
      action: 'update',
      title: 'Role:' + roleName + ',' + ' module: ' + moduleName,
      documentId: id,
    };
    return this.backendService
      .updateDocumentNew('rolesBasedAuthorization', id, formData, activityObj)
      .then(() => {
        console.log('updaterolesBasedAuthorization success');
        this.toasterService.closeLoader();
        this.toasterService.success('Record Updated');
        return true;
      })
      .catch(error => {
        console.error('RolesBasedAuthorization error', error);
        this.toasterService.showToasterWithAction(
          'Roles Based Authorization Update Failed',
          'Ok'
        );
        return false;
      });
  }

  //delete rolesBasedAuthorization
  /**
   * Delete an existing Roles Based Authorization
   * @Param id - The id of document to be deleted
   * @returns boolean-true if successful,false if failed
   */

  deleteRolesBasedAuthorization(id: string, roleName: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'userauthorization',
      page: 'rolesbasedauthorization',
      action: 'delete',
      title: roleName,
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('rolesBasedAuthorization', id, activityObj)
      .then(() => {
        console.log('delete Roles Based Authorization success');
        this.toasterService.closeLoader();
        this.toasterService.success('Roles Based Authorization Deleted');
        return true;
      })
      .catch(error => {
        console.error('Roles Based Authorization error', error);
        this.toasterService.showToasterWithAction(
          'Roles Based Authorization Failed',
          'Ok'
        );
        return false;
      });
  }

  getMasterFeature(){
   return this.backendService.getRootCollection("masterFeatures");

  }


  getRoleBasedAuthByRoleID(roleId:string){
    const queries = [where('roleId','==',roleId)];
    return this.backendService.getCollection('rolesBasedAuthorization',queries);
  }
}
