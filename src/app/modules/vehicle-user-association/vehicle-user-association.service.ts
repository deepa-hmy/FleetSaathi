import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference, orderBy, where } from '@angular/fire/firestore';
import { includes, isArray } from 'lodash';
import { firstValueFrom, Observable } from 'rxjs';
import { VehicleUserAssociation } from 'src/app/shared/interfaces/vehicle-user-association';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root'
})
export class VehicleUserAssociationService {

  vehicle_userassociation$: Observable<DocumentData[]>;
  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {

  }


  // get vehicleuserassociation
  /**
   * Gets the data for service vehicleuserassociation
   * @returns Observable of vehicleuserassociation
   * */
  getAllvehicleUserAssociation() {
    console.log("getAllVehicle");
    this.vehicle_userassociation$ = this.backendService.getCollection(
      'vehicleUserAssociation'
    );
    return this.vehicle_userassociation$;
  }


  // create vehicleuserassociation
  /**
   * Creates a vehicleuserassociation
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createVehicleUserAssociation(formData: VehicleUserAssociation, vehicleNo: string | null = null, userName: string | null) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'userauthorization',
      page: 'vehicleUserAssociation',
      action: 'create',
      title: vehicleNo + '-' + userName + ' ' + 'VehicleUserAssociation',

    };
    return this.backendService
      .addDocumentNew('vehicleUserAssociation', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('Vehicle User Association success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Vehicle User Association Created');
        return true;
      })
      .catch(error => {
        console.error('Vehicle User Association error', error);
        this.toasterService.showToasterWithAction(
          'Vehicle User Association Creation Failed',
          'Ok'
        );
        return false;
      });
  }


  //  updateVehicleUserAssociation
  /**
   * updateVehicleUserAssociation
   * @param formData - The data to be update and created
   * @returns boolean - true if successful, false if failed
   *
   */
  // async updateVehicleUserAssociation(formData: VehicleUserAssociation,vehicleNo:string|null=null,userName:string|null) {
  //   this.toasterService.showLoader('Creating...');
  //   const activityObj = {
  //     module: 'userauthorization',
  //     page: 'vehicleUserAssociation',
  //     action: 'create',
  //     title: vehicleNo + '-' + userName +' ' +'VehicleUserAssociation',

  //   };  
  //   let userId = formData.UserID;
  //   let queries = [where('UserID', '==', userId)]
  //   this.backendService.getCollection('vehicleUserAssociation',queries).subscribe(data=>{
  //     if(data && data.length > 0)
  //       {
  //       console.log("data",data);
  //       console.log("data id",data[0]['id']);
  //       return this.backendService
  //     .updateDocumentNew('vehicleUserAssociation', data[0]?.['id'], formData,activityObj)
  //     .then(() => {
  //       this.toasterService.closeLoader();
  //       this.toasterService.success('Vehicle User Association Saved');
  //       return true;
  //     })
  //     .catch(error => {
  //       console.error('Vehicle User Association Save error', error);
  //       this.toasterService.showToasterWithAction(
  //         'Vehicle User Association Saved Failed',
  //         'Ok'
  //       );
  //       return false;
  //     });
  //     }
  //     else{
  //       return this.backendService
  //       .addDocumentNew('vehicleUserAssociation', formData,activityObj)
  //       .then((documentReference: DocumentReference) => {
  //         // the documentReference provides access to the newly created document
  //         console.log('Vehicle User Association success', documentReference);
  //         this.toasterService.closeLoader();
  //         this.toasterService.success('Vehicle User Association Saved');
  //         return true;
  //       })
  //       .catch(error => {
  //         console.error('Vehicle User Association error', error);
  //         this.toasterService.showToasterWithAction(
  //           'Vehicle User Association Save Failed',
  //           'Ok'
  //         );
  //         return false;
  //       });
  //     }
  //   })
  // }

  // async updateVehicleUserAssociation(formData: VehicleUserAssociation, vehicleNo: string | null = null, userName: string | null, type: string): Promise<boolean> {
  //   this.toasterService.showLoader('Creating...');
  //   console.log("formData", formData);

  //   const activityObj = {
  //     module: 'userauthorization',
  //     page: 'userVehicleAssociation',
  //     action: 'create',
  //     title: `${vehicleNo}-${userName} userVehicleAssociation`,
  //   };

  //   let userIdArray = formData.UserID;
  //   let queries;

  //   if (Array.isArray(userIdArray) && type === 'vehicle') {
  //     // Create an array of promises for each userId
  //     const promises = userIdArray.map(async (userId) => {
  //       const userQueries = [where('UserID', '==', userId)];
  //       const data = await firstValueFrom(this.backendService.getCollection('userVehicleAssociation', userQueries));

  //       if (data && data.length > 0) {
  //         // UserID exists
  //         const vehicleIds = data[0]?.['VehicleID'] || [];
  //         console.log("vehicleIds", vehicleIds);

  //         // Check if VehicleID is already present
  //         if (!vehicleIds.includes(formData.VehicleID)) {
  //           console.log("If VehicleID is not present, push it into the array and update the document");
  //           vehicleIds.push(formData.VehicleID);

  //           await this.backendService.updateDocumentNew('userVehicleAssociation', data[0]['id'], { VehicleID: vehicleIds }, activityObj);
  //           console.log(`VehicleID ${formData.VehicleID} added for userId ${userId}`);
  //         } else {
  //           console.log(`VehicleID ${formData.VehicleID} already exists for userId ${userId}.`);
  //         }
  //       } else {
  //         // No existing document found, create a new one
  //         await this.backendService.addDocumentNew('userVehicleAssociation', { UserID: userId, VehicleID: [formData.VehicleID] }, activityObj);
  //         console.log(`New user document created for userId ${userId} with VehicleID ${formData.VehicleID}.`);
  //       }
  //     });

  //     // Wait for all promises to complete
  //     await Promise.all(promises);
  //   }

  //   else {
  //     queries = [where('UserID', '==', userIdArray)];
  //   }
  //   try {
  //     const data = await firstValueFrom(this.backendService.getCollection('userVehicleAssociation', queries));
  //     if (data && data.length > 0) {
  //       console.log("data", data);
  //       console.log("data id", data[0]['id']);

  //       // Update the existing document
  //       await this.backendService.updateDocumentNew('userVehicleAssociation', data[0]['id'], formData, activityObj);
  //       this.toasterService.closeLoader();
  //       this.toasterService.success('User Vehicle Association Saved');
  //       return true; // Success
  //     } else {
  //       // No existing document found, add a new one
  //       await this.backendService.addDocumentNew('userVehicleAssociation', formData, activityObj);
  //       this.toasterService.closeLoader();
  //       this.toasterService.success('User Vehicle Association Saved');
  //       return true; // Success
  //     }
  //   } catch (error) {
  //     console.error('Error in User Vehicle Association Saved', error);
  //     this.toasterService.showToasterWithAction(
  //       'User Vehicle Association Save Failed',
  //       'Ok'
  //     );
  //     this.toasterService.closeLoader();
  //     return false; // Failure
  //   }
  // }  previous working code on vehicle associated

  async updateVehicleUserAssociation(formData: VehicleUserAssociation, vehicleNo: string | null = null, userName: string | null, type: string): Promise<boolean> {
    // this.toasterService.showLoader('Creating...');
    console.log("formData", formData);

    const activityObj = {
      module: 'userauthorization',
      page: 'userVehicleAssociation',
      action: 'create',
      title: `${vehicleNo}-${userName} userVehicleAssociation`,
    };

    let userIdArray = formData.UserID;

    if (Array.isArray(userIdArray) && type === 'vehicle') {
      const vehicleId = formData.VehicleID[0].trim(); // Get the single string
      console.log("formData.VehicleID.toString()", vehicleId);
      // const queries = [where('VehicleID ','array-contains',vehicleId)];
      let dataOfUserWithVehicleID = await firstValueFrom(this.backendService.getCollection('userVehicleAssociation'))
      const filteredResults = dataOfUserWithVehicleID.filter(item =>
        item['VehicleID'] && item['VehicleID'].includes(vehicleId)
      );
      console.log("filteredResults", filteredResults);

      // Loop through filtered results and check UserID
      for (const item of filteredResults) {
        if (!userIdArray.includes(item['UserID'])) {
          item['VehicleID'] = item['VehicleID'].filter((id: any) => id !== vehicleId);
          // Log the updated data
          console.log("Updated VehicleID for UserID:", item['UserID'], "->", item['VehicleID']);
          await this.backendService.updateDocumentNew('userVehicleAssociation', item['id'], item, activityObj);
          this.toasterService.closeLoader();
          this.toasterService.success('User Vehicle Association Saved');
          // return true; // Success
        }
      }

      // // Update the document in Firestore
      // await this.backendService.updateDocumentNew('userVehicleAssociation', item['id'], { VehicleID: updatedVehicleIDs });
      // console.log(`Updated VehicleID for userId ${item['UserID']}:`, updatedVehicleIDs);

      // Create an array of promises for each userId
      const promises = userIdArray.map(async (userId) => {
        const userQueries = [where('UserID', '==', userId)];
        const data = await firstValueFrom(this.backendService.getCollection('userVehicleAssociation', userQueries));
        console.log("data base of id", data);

        if (data && data.length > 0) {
          // UserID exists
          const vehicleIds = data[0]?.['VehicleID'] || [];
          let updated = false; // Flag to check if we added any new VehicleID
          console.log("vehicleIds", vehicleIds);
          if (Array.isArray(formData.VehicleID)) {
            // Iterate over each VehicleID in formData.VehicleID
            for (const newVehicleID of formData.VehicleID) {
              if (!vehicleIds.includes(newVehicleID)) {
                console.log(`Adding VehicleID ${newVehicleID} for userId ${userId}`);
                vehicleIds.push(newVehicleID);
                updated = true;
              } else {
                console.log(`VehicleID ${newVehicleID} already exists for userId ${userId}.`);
              }
            }
            if (updated) {
              await this.backendService.updateDocumentNew('userVehicleAssociation', data[0]['id'], { UserID: userId, VehicleID: vehicleIds }, activityObj);
              this.toasterService.closeLoader();
              this.toasterService.success('User Vehicle Association Saved');
              console.log(`Updated VehicleIDs for userId ${userId}`);
              return true;
            }
            return false;

          } else {
            console.error('formData.VehicleID is not an array.');
            return false; // Failure due to invalid VehicleID input
          }



        } else {
          // No existing document found, create a new one
          console.log("");

          await this.backendService.addDocumentNew('userVehicleAssociation', { UserID: userId, VehicleID: formData.VehicleID }, activityObj);
          this.toasterService.closeLoader();
          this.toasterService.success('User Vehicle Association Saved');
          console.log(`New user document created for userId ${userId} with VehicleID ${formData.VehicleID}.`);
          return true;
        }
      });

      // Wait for all promises to complete
      await Promise.all(promises);
      return true;
    }
    else if(type === 'location') { // user Location Association
      // Handle case where userIdArray is not an array or type is not 'vehicle'
      const queries = [where('UserID', '==', userIdArray)];
      try {
        const data = await firstValueFrom(this.backendService.getCollection('userLocationAssociation', queries));
        if (data && data.length > 0) {
          console.log("data", data);
          console.log("data id", data[0]['id']);

          // Update the existing document
          await this.backendService.updateDocumentNew('userLocationAssociation', data[0]['id'], formData, activityObj);
          this.toasterService.closeLoader();
          this.toasterService.success('User Location Association Saved');
          return true; // Success
        } else {
          // No existing document found, add a new one
          await this.backendService.addDocumentNew('userLocationAssociation', formData, activityObj);
          this.toasterService.closeLoader();
          this.toasterService.success('User Location Association Saved');
          return true; // Success
        }
      } catch (error) {
        console.error('Error in User Location Association Saved', error);
        this.toasterService.showToasterWithAction('User Location Association Save Failed', 'Ok');
        this.toasterService.closeLoader();
        return false; // Failure
      }
    }
    else {
      // Handle case where userIdArray is not an array or type is not 'vehicle'
      const queries = [where('UserID', '==', userIdArray)];
      try {
        const data = await firstValueFrom(this.backendService.getCollection('userVehicleAssociation', queries));
        if (data && data.length > 0) {
          console.log("data", data);
          console.log("data id", data[0]['id']);

          // Update the existing document
          await this.backendService.updateDocumentNew('userVehicleAssociation', data[0]['id'], formData, activityObj);
          this.toasterService.closeLoader();
          this.toasterService.success('User Vehicle Association Saved');
          return true; // Success
        } else {
          // No existing document found, add a new one
          await this.backendService.addDocumentNew('userVehicleAssociation', formData, activityObj);
          this.toasterService.closeLoader();
          this.toasterService.success('User Vehicle Association Saved');
          return true; // Success
        }
      } catch (error) {
        console.error('Error in User Vehicle Association Saved', error);
        this.toasterService.showToasterWithAction('User Vehicle Association Save Failed', 'Ok');
        this.toasterService.closeLoader();
        return false; // Failure
      }
    }
  }


  // get vehicleuserassociation
  /**
   * Gets the data for a vehicleuserassociation master
   * @param id - The id of the vehicleuserassociation template
   * @returns Observable of vehicleuserassociation template
   * */
  getVehicleUserAssociation(id: string) {
    return this.backendService.getDocument('vehicleUserAssociation', id);
  }

  getVehicleByUser(id: string) {
    const queries = [where('UserID', '==', id)];
    // ,                   
    //                  orderBy('VehicleNo','desc')
    return this.backendService.getCollection(
      'userVehicleAssociation',
      queries);
  }

  getLocVehicleByUser(id: string) {
    const queries = [where('UserID', '==', id)];
    // ,                   
    //                  orderBy('VehicleNo','desc')
    return this.backendService.getCollection(
      'userLocationAssociation',
      queries);
  }

  getUserByVehicle(id: string) {
    const queries = [where('VehicleID', 'array-contains', id)];
    // ,                                       
    //                  orderBy('UserName','desc')
    return this.backendService.getCollection(
      'userVehicleAssociation',
      queries);
  }

  getVehicleUserForUserIDAndVehicleID(VehicleID: string, UserID: string) {
    const queries = [where('VehicleID', '==', VehicleID), where('UserID', '==', UserID)];
    // ,                                       
    //                  orderBy('UserName','desc')
    return this.backendService.getCollection(
      'vehicleUserAssociation',
      queries);
  }






  //delete vehicleUserAssociation
  /**
   * Deletes an existing vehicleUserAssociation
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  deleteVehicleUserAssociation(id: string, vehicleNo: string, userName: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'userauthorization',
      page: 'vehicleUserAssociation',
      action: 'delete',
      title: vehicleNo + '-' + userName + ' ' + 'VehicleUserAssociation',
      documentId: id

    };
    return this.backendService
      .deleteDocumentNew('vehicleUserAssociation', id, activityObj)
      .then(() => {
        console.log('deleteVehicleUserAssociation success');
        this.toasterService.closeLoader();
        this.toasterService.success('VehicleUserAssociation Deleted');
        return true;
      })
      .catch(error => {
        console.error('vehicleUserAssociation error', error);
        this.toasterService.showToasterWithAction(
          'vehicle User Association Delete Failed',
          'Ok'
        );
        return false;
      });
  }
}
