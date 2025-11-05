import { Injectable } from '@angular/core';
import { DocumentData } from '@angular/fire/firestore';
import { httpsCallable } from '@angular/fire/functions';
import { AuthService } from 'src/app/shared/services/auth.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class UserProfileService {
  userProfile: DocumentData;
  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService,
    private authService: AuthService
  ) {
    this.getCurrentUserProfile();
  }

  // get all users
  /**
   * Gets all the users
   * @returns Observable of collection
   * @example
   * */
  getAllUsers() {
    return this.backendService.getDocumentsWithQuery('users');
  }

  // get current user profile
  /**
   * Gets the profile data for logged in user
   * and sets it to userProfile
   * @param id - The id of the user
   * @returns Observable of document
   * @example
   * */
  getCurrentUserProfile() {
    try {
      this.userProfile = this.backendService.getDocument(
        'users',
        this.authService.userSubject.getValue()?.uid as string
      );
      return;
    } catch (error) {
      console.log('Error fetching user profile:', error);
      this.toasterService.showToasterWithAction(
        'User Profile Fetch Failed',
        'Ok'
      );
      return false;
    }
  }

  // get user profile
  /**
   * Gets the profile data for a user
   * @param id - The id of the user
   * @returns Observable of document
   * @example
   * */
  getUserProfile(id: string) {
    return this.backendService.getDocument('users', id);
  }

  // create user profile
  /**
   * Creates a new user profile
   * @param data - The data to create
   * @returns Promise
   * @example
   * */
  async createUserProfile(formData: any) {
    console.log('Create User Profile:', formData);

    try {
      // const userExists = await this.backendService.checkUserExists(
      //   formData.email
      // );
      // if (userExists) {
      //   this.toasterService.showToasterWithAction(
      //     'User with this email already exists',
      //     'Ok'
      //   );
      //   return false;
      // }
      // this.toasterService.showLoader('Creating...');
      const addUserResult: any = await this.backendService.addUser(formData);
      console.log(addUserResult);     
      if (addUserResult?.data?.errorInfo) {
        console.log('Add User Error:', addUserResult);

        this.toasterService.showToasterWithAction(
          'User Profile Creation Failed',
          'Ok'
        );
        return false;
      }
      console.log('Add User Result:', addUserResult);
      this.toasterService.closeLoader();
      this.toasterService.success('User Profile Created');
      return addUserResult;
    } catch (error: any) {
      console.error('Check User Exists Error:', error);
      this.toasterService.showToasterWithAction(
        'User Profile Creation Failed',
        'Ok'
      );
      return false;
    }
  }

  // update user profile
  /**
   * Updates the profile data for a user
   * @param id - The id of the user
   * @param data - The data to update
   * @returns Promise
   * @example
   * */
  updateUserProfile(id: string, formData: any) {
    console.log('Update User Profile:', formData);
    this.toasterService.showLoader('Updating...');
    return this.backendService
      .updateDocument('users', id, formData)
      .then(() => {
        console.log('Update User Profile Success');
        this.toasterService.closeLoader();
        this.toasterService.success('User Profile Updated');
        return true;
      })
      .catch(error => {
        console.error('Update User Profile Error:', error);
        this.toasterService.showToasterWithAction(
          'User Profile Update Failed',
          'Ok'
        );
        return false;
      });
  }

  // delete user profile
  /**
   *
   * @param id - The id of the user
   * @returns Promise
   * @example
   * */
  deleteUserProfile(id: string) {
    console.log('Delete User Profile:', id);
    this.toasterService.showLoader('Deleting...');
    //TODO: Delete user from firebase auth

    return this.backendService
      .deleteDocument('users', id)
      .then(() => {
        console.log('Delete User Profile Success');
        this.toasterService.closeLoader();
        this.toasterService.success('User Profile Deleted');
        return true;
      })
      .catch(error => {
        console.error('Delete User Profile Error:', error);
        this.toasterService.showToasterWithAction(
          'User Profile Delete Failed',
          'Ok'
        );
        return false;
      });
  }

  // enable user
  /**
   * Enables a user
   * @param id - The id of the user
   * @returns Promise
   * @example
   * */
  async enableUser(id: string) {
    try {
      const enableUserResult: any = await this.backendService.enableUser(id);
      if (enableUserResult?.data?.errorInfo) {
        console.log('Enable User Error:', enableUserResult);

        this.toasterService.showToasterWithAction('User Enable Failed', 'Ok');
        return false;
      }
      console.log('Enable User Result:', enableUserResult);
      this.toasterService.success('User Enabled');
      return true;
    } catch (error: any) {
      console.error('Enable User Error:', error);
      this.toasterService.showToasterWithAction('User Enable Failed', 'Ok');
      return false;
    }
  }

  // disable user
  /**
   * Disables a user
   * @param id - The id of the user
   * @returns Promise
   * @example
   * */
  async disableUser(id: string) {
    try {
      const disableUserResult: any = await this.backendService.disableUser(id);
      if (disableUserResult?.data?.errorInfo) {
        console.log('Disable User Error:', disableUserResult);

        this.toasterService.showToasterWithAction('User Disable Failed', 'Ok');
        return false;
      }
      console.log('Disable User Result:', disableUserResult);
      this.toasterService.success('User Disabled');
      return true;
    } catch (error: any) {
      console.error('Disable User Error:', error);
      this.toasterService.showToasterWithAction('User Disable Failed', 'Ok');
      return false;
    }
  }
}
