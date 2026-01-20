import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference, orderBy, where } from '@angular/fire/firestore';
import { Observable, take } from 'rxjs';
import { AuthorizarionRole } from 'src/app/shared/interfaces/authorization-role';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from '../../shared/services/toaster.service';
import { UserRolesAssociation } from 'src/app/shared/interfaces/user-roles-association';
import { combineLatest, map } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AutorazationService {
  rolesauthData$: Observable<DocumentData[]>
  role_userassociation$: Observable<DocumentData[]>;
  employeeMaster$: Observable<DocumentData[]>;
  employeeDesignation$: Observable<DocumentData[]>;
  roleUserAssociation$: Observable<DocumentData[]>;

  constructor(private backendService: BackendService, private toasterService: ToasterService) { }
  data: any
  getAllAuthData() {
    const queries = [where('status', 'in', ['Active', 'Inactive'])];
    this.rolesauthData$ = this.backendService.getCollection(
      'rolesMaster',
      queries
    );
    return this.rolesauthData$;
  }

  getRoleMaster(id: string) {
    return this.backendService.getDocument('rolesMaster', id);
  }

  async createAuthRole(formData: AuthorizarionRole) {
    console.log('createAuthRole', formData);
    console.log('createAuthRole formData.roleName', formData.roleName);
    //roleDescription if make and model are unique
    // const makeModelExists = await this.backendService.checkTitleModelExists(
    //   formData.roleName,
    // );

    const makeModelExists = await this.backendService.checkUniqueKeyWhileCreate(
      'rolesMaster',
      'roleName',
      formData.roleName,
    );

    const activityObj = {
      module: 'rolesMaster',
      page: 'Role',
      action: 'create',
      title: formData.roleName,
    };

    if (makeModelExists) {
      this.toasterService.showToasterWithAction(
        'Authoraization Role Creation Failed. Role already exists',
        'Ok'
      );
      return false;
    }

    this.toasterService.showLoader('Creating...');
    return this.backendService
      .addDocumentNew('rolesMaster', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('Authoraization Role success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Authoraization Role Created');
        return true;
      })
      .catch(error => {
        console.error('create Authoraization Role error', error);
        this.toasterService.showToasterWithAction(
          'Authoraization Role Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  //===
  updateEmployeeDesignation(userUid: string, designation: string) {

    this.backendService
      .getCollection(
        'employeeMaster',
        [where('uid', '==', userUid)]
      )
      .pipe(take(1))
      .subscribe((employees: any[]) => {

        if (!employees || employees.length === 0) return;

        const emp = employees[0];

        const activityObj = {
          module: 'employeeMaster',
          page: 'Employee',
          action: 'update',
          title: designation,
          documentId: emp.id
        };

        this.backendService.updateDocumentNew(
          'employeeMaster',
          emp.id,
          { designationId: designation },
          activityObj
        );
      });
  }

  //===
  async updateAuthRole(id: string, formData: AuthorizarionRole) {
    console.log('Authoraization Role', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'rolesMaster',
      page: 'Role',
      action: 'update',
      title: formData.roleName,
      documentId: id,
    };
    //check if duplicate employee/driver name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
      'rolesMaster',
      'roleName',
      formData.roleName,
      id
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Location Updation Failed: Duplicate Location Name',
        'Ok'
      );
      return false;
    }
    return this.backendService
      .updateDocumentNew('rolesMaster', id, formData, activityObj)
      .then(() => {
        this.toasterService.closeLoader();
        this.toasterService.success('Authoraization Role Updated');
        return true;
      })
      .catch(error => {
        console.error('updateAuthorizarionRole error', error);
        this.toasterService.showToasterWithAction(
          'Authoraization Role Update Failed',
          'Ok'
        );
        return false;
      });
  }

  // delete a vehicleTypeMaster
  /**
   * Deletes a vehicle type master
   * @param id - The id of the document
   * @returns boolean - true if successful, false if failed
   * */
  async deleteAuthRole(id: string) {
    console.log('deleteAuthRole', id);
    this.toasterService.showLoader('Deleting...');
    try {
      await this.backendService
        .deleteDocument('rolesMaster', id);
      this.toasterService.closeLoader();
      this.toasterService.success('Role Master Deleted');
      return true;
    } catch (error) {
      console.error('Authoraization Role error', error);
      this.toasterService.showToasterWithAction(
        'Authoraization Role Master Deletion Failed',
        'Ok'
      );
      return false;
    }
  }

  async deleteLocationMasterrWithStatusFlag(id: string, formData: any) {
    formData['status'] = 'Delete';
    console.log('updaterolesMaster', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      // page: 'locationMaster',
      page: 'employee',
      action: 'delete',
      title: formData.roleName,
      documentId: id,
    };

    return this.backendService
      .updateDocumentNew('rolesMaster', id, formData, activityObj)
      .then(() => {
        console.log('rolesMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('roles Master Deleted');
        return true;
      })
      .catch(error => {
        console.error('update roles Master error', error);
        this.toasterService.showToasterWithAction(
          'roles Master Deleted Failed',
          'Ok'
        );
        return false;
      });
  }

  // get vehicleuserassociation
  /**
   * Gets the data for service vehicleuserassociation
   * @returns Observable of vehicleuserassociation
   * */
  getAllvehicleUserAssociation() {
    this.role_userassociation$ = this.backendService.getCollection(
      'roleUserAssociation'
    );
    return this.role_userassociation$;
  }


  // get vehicleuserassociation
  /**
   * Gets the data for service vehicleuserassociation
   * @returns Observable of vehicleuserassociation
   * */
  getAllRoleUserAssociation() {
    this.roleUserAssociation$ = this.backendService.getCollection(
      'roleUserAssociation'
    );
    return this.roleUserAssociation$;
  }


  // create vehicleuserassociation
  /**
   * Creates a vehicleuserassociation
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  // async createVehicleUserAssociation(formData: AuthorizarionRole, roleName: string, userName: string) {
  //   this.toasterService.showLoader('Creating...');
  //   const activityObj = {
  //     module: 'userauthorization',
  //     page: 'roleUserAssociation',
  //     action: 'create',
  //     title: roleName + '-' + userName + ' ' + 'roleUserAssociation',

  //   };
  //   return this.backendService
  //     .addDocumentNew('roleUserAssociation', formData, activityObj)
  //     .then((documentReference: DocumentReference) => {
  //       // the documentReference provides access to the newly created document
  //       console.log('Role User Association success', documentReference);
  //       this.toasterService.closeLoader();
  //       this.toasterService.success('Role User Association Created');
  //       return true;
  //     })
  //     .catch(error => {
  //       console.error('Role User Association error', error);
  //       this.toasterService.showToasterWithAction(
  //         'Role User Association Creation Failed',
  //         'Ok'
  //       );
  //       return false;
  //     });
  // }

  //===

  async createVehicleUserAssociation(
    formData: UserRolesAssociation,
    roleName: string,
    userName: string
  ): Promise<boolean> {

    this.toasterService.showLoader('Creating...');

    const activityObj = {
      module: 'userauthorization',
      page: 'roleUserAssociation',
      action: 'create',
      title: `${roleName}-${userName} roleUserAssociation`,
    };

    return this.backendService
      .addDocumentNew('roleUserAssociation', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        console.log('Role User Association success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Role User Association Created');
        return true;
      })
      .catch(error => {
        console.error('Role User Association error', error);
        this.toasterService.closeLoader();
        this.toasterService.showToasterWithAction(
          'Role User Association Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  //===


  // get vehicleuserassociation
  /**
   * Gets the data for a vehicleuserassociation master
   * @param id - The id of the vehicleuserassociation template
   * @returns Observable of vehicleuserassociation template
   * */
  getVehicleUserAssociation(id: string) {
    return this.backendService.getDocument('roleUserAssociation', id);
  }

  // getRoleByUser(id: string) {
  //   const queries = [where('UserID', '==', id)];
  //   // ,                   
  //   //                  orderBy('VehicleNo','desc')
  //   return this.backendService.getCollection(
  //     'roleUserAssociation',
  //     queries);
  // }

  //===
  getRoleByUser(userId: string) {
    const queries = [where('userId', '==', userId)];
    return this.backendService.getCollection(
      'roleUserAssociation',
      queries
    );
  }

  //===

  // getUserByRole(id: string) {
  //   const queries = [where('RoleID', '==', id)];
  //   // ,                                       
  //   //                  orderBy('UserName','desc')
  //   return this.backendService.getCollection(
  //     'roleUserAssociation',
  //     queries);
  // }

  //===
  getUserByRole(roleId: string) {
    const queries = [where('roleId', '==', roleId)];
    return this.backendService.getCollection(
      'roleUserAssociation',
      queries
    );
  }

  //===

  // getRoleUserForUserIDAndRoleID(RoleID: string, UserID: string) {
  //   const queries = [where('RoleID', '==', RoleID), where('UserID', '==', UserID)];
  //   // ,                                       
  //   //                  orderBy('UserName','desc')
  //   return this.backendService.getCollection(
  //     'roleUserAssociation',
  //     queries);
  // }

  //===
  // getRoleUserForUserIDAndRoleID(roleId: string, userId: string) {
  //   return this.backendService.getCollection(
  //     'roleUserAssociation',
  //     [
  //       where('roleId', '==', roleId),
  //       where('userId', '==', userId)
  //     ]
  //   );
  // }



  getRoleUserForUserIDAndRoleID(roleId: string, userId: string) {

    const lower$ = this.backendService.getCollection(
      'roleUserAssociation',
      [
        where('roleId', '==', roleId),
        where('userId', '==', userId)
      ]
    );

    const caps$ = this.backendService.getCollection(
      'roleUserAssociation',
      [
        where('RoleID', '==', roleId),
        where('UserID', '==', userId)
      ]
    );

    return combineLatest([lower$, caps$]).pipe(
      map(([lowerDocs, capsDocs]) => [...(lowerDocs || []), ...(capsDocs || [])])
    );
  }


  //===

  //delete vehicleUserAssociation
  /**
   * Deletes an existing vehicleUserAssociation
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  RoleVehicleUserAssociation(id: string, roleName: string, userName: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'userauthorization',
      page: 'vehicleUserAssociation',
      action: 'delete',
      title: roleName + '-' + userName + ' ' + 'roleUserAssociation',
      documentId: id

    };
    return this.backendService
      .deleteDocumentNew('roleUserAssociation', id, activityObj)
      .then(() => {
        this.toasterService.closeLoader();
        this.toasterService.success('RoleUserAssociation Deleted');
        return true;
      })
      .catch(error => {
        console.error('roleUserAssociation error', error);
        this.toasterService.showToasterWithAction(
          'Role User Association Delete Failed',
          'Ok'
        );
        return false;
      });
  }

  //get employeeMaster of Login Account
  /**
   * Gets the data for employee master with query LoginAccount is created
   * @returns Observable of employee
   * */
  getAllEmployeeMaster() {
    let query = [where('createLoginAccount', '==', true), where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)]
    this.employeeMaster$ = this.backendService.getCollection('employeeMaster', query);
    return this.employeeMaster$;
  }


  // employeeDesignation
  /**
   * Gets the data for employee designation
   * @returns Observable of documents
   *
   * */
  getEmployeeDesignation() {
    // this.employeeDesignation$ = this.backendService
    //   .getCollection('employeeDesignation')
    //   .pipe(
    //     map((data: DocumentData[]) => {
    //       return data.sort((a, b) => a['value'].localeCompare(b['value']));
    //     })
    //   );
    this.employeeDesignation$ = this.backendService.getCollection('employeeDesignation');
    return this.employeeDesignation$;
  }


}
