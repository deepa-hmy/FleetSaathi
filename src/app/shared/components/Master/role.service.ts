
import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference, orderBy } from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { RoleMaster } from '../../interfaces/role-master';

@Injectable({
  providedIn: 'root',
})
export class RoleService {
  rolesMaster$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.getAllRolesMaster();
   
  }


  // create roleMaster
  /**
   * Creates a new Role Master
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createRolesMaster(formData: RoleMaster) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'userauthorization',
      page: 'role',
      action: 'create',
      title: formData.roleName,
    };
    //check if duplicate role title exists
    const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
      'rolesMaster',
      'roleName',
      formData.roleName
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Role Creation Failed: Duplicate Role',
        'Ok'
      );
      return false;
    }   
    return this.backendService
      .addDocumentNew('rolesMaster', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('rolesMaster success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Roles Master Created');
        return true;
      })
      .catch(error => {
        console.error('rolesMaster error', error);
        this.toasterService.showToasterWithAction(
          'Roles Master Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  // get rolesMaster
  /**
   * Gets the data for roles master
   * @returns Observable of roles master
   * */
  getAllRolesMaster() {
    const queries = [orderBy('roleName', 'asc')];
    this.rolesMaster$ = this.backendService.getCollection('rolesMaster',queries);
    return this.rolesMaster$;
  }  

  // get rolesMaster
  /**
   * Gets the data for a rolesMaster
   * @param id - The id of the rolesMaster
   * @returns Observable of rolesMaster
   * */
  getRolesMaster(id: string) {
    return this.backendService.getDocument('rolesMaster', id);
  }

  // update rolesMaster
  /**
   * Updates an existing rolesMaster
   * @param id - The id of rolesMaster to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updateRolesMaster(id: string, formData: RoleMaster) {
    console.log('updateRolesMaster', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'userauthorization',
      page: 'role',
      action: 'update',
      title: formData.roleName,
      documentId: id,
    };
    //check if duplicate roleName name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
      'rolesMaster',
      'roleName',
      formData.roleName,
      id
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Updation Failed: Duplicate Roles',
        'Ok'
      );
      return false;
    }   
    return this.backendService
      .updateDocumentNew('rolesMaster', id, formData, activityObj)
      .then(() => {
        console.log('updateRolesMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Roles Master Updated');
        return true;
      })
      .catch(error => {
        console.error('updateRolesMaster error', error);
        this.toasterService.showToasterWithAction(
          'Roles Master Update Failed',
          'Ok'
        );
        return false;
      });
  }

  //delete rolesMaster
  /**
   * Deletes an existing roles master 
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  deleteRolesMaster(id: string, name: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'userauthorization',
      page: 'role',
      action: 'delete',
      title: name,
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('rolesMaster', id, activityObj)
      .then(() => {
        console.log('delete Role success');
        this.toasterService.closeLoader();
        this.toasterService.success('Role Master Deleted');
        return true;
      })
      .catch(error => {
        console.error('delete Role error', error);
        this.toasterService.showToasterWithAction(
          'Role Master Delete Failed',
          'Ok'
        );
        return false;
      });
  }
}

