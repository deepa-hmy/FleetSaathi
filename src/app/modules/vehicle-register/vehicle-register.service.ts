import { forwardRef, Inject, Injectable } from '@angular/core';
import { BackendService } from '../../shared/services/backend.service';
import {
  CollectionReference,
  DocumentReference,
  Query,
  QueryCompositeFilterConstraint,
  QueryConstraint,
  QueryFieldFilterConstraint,
  collection,
  documentId,
  getDocs,
  or,
  orderBy,
  query,
  where,
} from '@angular/fire/firestore';
import { ToasterService } from '../../shared/services/toaster.service';
import { catchError, firstValueFrom, forkJoin, map, Observable, of, switchMap } from 'rxjs';
import { DocumentData } from '@angular/fire/firestore';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { AuthService } from 'src/app/shared/services/auth.service';
@Injectable({
  providedIn: 'root',
})
export class VehicleRegisterService {
  vehicleMaster$: Observable<DocumentData[]>;
  loggedInVehicleMaster$: Observable<DocumentData[]>;
  insuranceProvider$: Observable<DocumentData[]>;
  financeProviders$: Observable<DocumentData[]>;
  vehicleModel$: Observable<DocumentData[]>;
  vehicleMake$: Observable<DocumentData[]>;
  vehicleCategories$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService,
    @Inject(forwardRef(() => AuthService))
    private authService: AuthService,
  ) {
    this.getAllVehicleMaster();
  }

  //get vehicleMaster
  /**
   * Gets the data for vehicle master
   * @returns Observable of documents
   * @example
   * getAllVehicleMaster().subscribe((document) => {
   * console.log('getAllVehicleMaster', document);
   * });
   *
   * */
  getAllVehicleMaster(type?: string) {
    if (type && type === "active") {
      console.log("this.backendService.locationWiseData.value", this.backendService.locationWiseData.value);
      let query = [where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode), where('status', '==', 'Active'), where('locationId', 'in', this.backendService.locationWiseData.value)];
      this.vehicleMaster$ = this.backendService.getCollection('vehicleMaster', query);
      return this.vehicleMaster$;
    }
    if (type && type === "both") {
      console.log("this.backendService.locationWiseData.value", this.backendService.locationWiseData.value);
      let query = [where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode), where('status', 'in', ['Active', 'Inactive']), where('locationId', 'in', this.backendService.locationWiseData.value)];
      this.vehicleMaster$ = this.backendService.getCollection('vehicleMaster', query);
      return this.vehicleMaster$;
    }

    console.log("this.backendService.locationWiseData.value", this.backendService.locationWiseData.value);
    let query = [where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode), where('locationId', 'in', this.backendService.locationWiseData.value)];
    this.vehicleMaster$ = this.backendService.getCollection('vehicleMaster', query);
    return this.vehicleMaster$;
  }


  //get vehicleMaster with Loogedin Employeee
  /**
   * Gets the data for vehicle master
   * @returns Observable of documents
   * @example
   * getAllVehicleMaster().subscribe((document) => {
   * console.log('getAllVehicleMaster', document);
   * });
   *
   * */


  // observer.complete();// if not assign any vehicle then return the empty data;

  // for now if not assign the any vehicle then return the whole data.
  // let query = [where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode), where('vehicleStatus', '==', 'Active')];
  // this.loggedInVehicleMaster$ = this.backendService.getCollection('vehicleMaster', query);
  // this.loggedInVehicleMaster$.subscribe(vehicleData => {
  //   console.log("vehicleMaster", vehicleData);
  //   observer.next(vehicleData);
  //   observer.complete();
  //   // return this.loggedInVehicleMaster$;
  // });



  // getAllVehicleMasterOfLoggedInUser(type: string = '') {
  //   let userId = this.authService.userSubject.getValue()?.uid;
  //   let accountId = localStorage.getItem('AccountuserID');
  //   console.log("logged IN user or accountId", userId, accountId);
  //   if (accountId == userId) {

  //     if (type === "Active") {
  //       let query = [where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode), where('status', '==', 'Active'), where('locationId', 'in', this.backendService.locationWiseData.value)];
  //       this.loggedInVehicleMaster$ = this.backendService.getCollection('vehicleMaster', query);
  //       return this.loggedInVehicleMaster$;
  //     }

  //     let query = [where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode), where('status', 'in', ['Active', 'Inactive']), where('locationId', 'in', this.backendService.locationWiseData.value)];
  //     this.loggedInVehicleMaster$ = this.backendService.getCollection('vehicleMaster', query);
  //     return this.loggedInVehicleMaster$;
  //   }
  //   else {

  //     console.log("else part");

  //     const locationQuery = [where('UserID', '==', userId)];
  //     const locationData = firstValueFrom(this.backendService.getCollection('userLocationAssociation', locationQuery));

  //     const vehicleQuery = [where('UserID', '==', userId)];
  //     const vehicleData = firstValueFrom(this.backendService.getCollection('userVehicleAssociation', vehicleQuery));

  //     console.log("locationData",locationData);
  //     console.log("vehicleData",vehicleData);

  //     return new Observable<DocumentData[]>(observer => {
  //       forkJoin([locationData, vehicleData]).subscribe(
  //         ([locationData, vehicleData]) => {

  //           if (!locationData?.length && !vehicleData?.length) {
  //             console.log("No data in both collections");
  //             observer.next([]);
  //             observer.complete();
  //             return;
  //           }

  //           const locationIds = locationData?.[0]?.['locationId'] || [];
  //           const vehicleIds = vehicleData?.[0]?.['VehicleID'] || [];

  //           const locationVehiclesQuery = [
  //             where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode),
  //             where('status', '==', 'Active'),
  //             where('locationId', 'in', locationIds),
  //             where('locationId', 'in', this.backendService.locationWiseData.value)
  //           ];
  //           const locationVehicles = firstValueFrom(locationIds.length ? this.backendService.getCollection('vehicleMaster', locationVehiclesQuery): of([])); 

  //           const additionalVehiclesQuery = [
  //             where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode),
  //             where(documentId(), 'in', vehicleIds),
  //             where('status', '==', 'Active'),
  //             where('locationId', 'in', this.backendService.locationWiseData.value)
  //           ];
  //           const additionalVehicles = firstValueFrom(vehicleIds.length
  //             ? this.backendService.getCollection('vehicleMaster', additionalVehiclesQuery)
  //             : of([]));

  //           forkJoin([locationVehicles, additionalVehicles])
  //             .pipe(
  //               map(([locationVehicles, additionalVehicles]) => {
  //                 const uniqueVehicles = new Map<string, any>();
  //                 console.log("Merging vehicles...");
  //                 locationVehicles.forEach(vehicle => uniqueVehicles.set(vehicle['id'], vehicle));
  //                 additionalVehicles.forEach(vehicle => uniqueVehicles.set(vehicle['id'], vehicle));

  //                 console.log("locationVehicles", locationVehicles);
  //                 console.log("additionalVehicles", additionalVehicles);

  //                 return Array.from(uniqueVehicles.values());
  //               })
  //             )
  //             .subscribe(
  //               vehicles => {
  //                 console.log("Combined vehicles", vehicles);
  //                 observer.next(vehicles);
  //                 observer.complete();
  //               },
  //               error => {
  //                 console.error("Error combining vehicle data", error);
  //                 observer.error(error);
  //               }
  //             );
  //         },
  //         error => {
  //           console.error('Error fetching data', error);
  //           observer.error(error);
  //         }
  //       );
  //     });

  //   }
  // }


  // Service A - Vehicle Register Service

  //  getAllVehicleMasterOfLoggedInUser(type: string = ''): Observable<any[]> {
  //   // const userId = this.authService.getLoggedInUserId();
  //   const userId = this.authService.userSubject.getValue()?.uid;
  //   const accountId = localStorage.getItem('AccountuserID');

  //   if (accountId === userId) {
  //     return this.getVehicleMasterForLoggedInUser(type);  // Returns Observable<any[]>
  //   } else {
  //     return this.getVehicleMasterForOtherUser(userId);  // Returns Observable<any[]>
  //   }
  // }

  // // Refactored logic for logged-in user
  // private getVehicleMasterForLoggedInUser(type: string): Observable<any[]> {
  //   const query = type === 'Active'
  //     ? [
  //         where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode),
  //         where('status', '==', 'Active'),
  //         where('locationId', 'in', this.backendService.locationWiseData.value)
  //       ]
  //     : [
  //         where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode),
  //         where('status', 'in', ['Active', 'Inactive']),
  //         where('locationId', 'in', this.backendService.locationWiseData.value)
  //       ];
  //   return this.backendService.getCollection('vehicleMaster', query);
  // }

  // // Refactored logic for other users
  // private getVehicleMasterForOtherUser(userId: string | undefined): Observable<any[]> {
  //   return this.backendService.fetchVehicleAndLocationData(userId).pipe(
  //     switchMap(([locationData, vehicleData]) => {
  //       const locationIds = locationData?.[0]?.['locationId'] || [];
  //       const vehicleIds = vehicleData?.[0]?.['VehicleID'] || [];

  //       const locationVehiclesQuery = [
  //         where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode),
  //         where('status', '==', 'Active'),
  //         where('locationId', 'in', locationIds),
  //         where('locationId', 'in', this.backendService.locationWiseData.value)
  //       ];

  //       const additionalVehiclesQuery = [
  //         where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode),
  //         where(documentId(), 'in', vehicleIds),
  //         where('status', '==', 'Active'),
  //         where('locationId', 'in', this.backendService.locationWiseData.value)
  //       ];

  //       // Return a single Observable that resolves once both queries are complete.
  //       return forkJoin([
  //         this.backendService.getCollection('vehicleMaster', locationVehiclesQuery),
  //         this.backendService.getCollection('vehicleMaster', additionalVehiclesQuery)
  //       ]).pipe(
  //         map(([locationVehicles, additionalVehicles]) => {
  //           // Merge vehicles without duplicates
  //           const uniqueVehicles = new Map<string, any>();
  //           locationVehicles.forEach(vehicle => uniqueVehicles.set(vehicle['id'], vehicle));
  //           additionalVehicles.forEach(vehicle => uniqueVehicles.set(vehicle['id'], vehicle));

  //           // Return the combined unique vehicles
  //           return Array.from(uniqueVehicles.values());
  //         })
  //       );
  //     })
  //   );
  // }






  //get InsuranceProvider
  /**
   * Gets the data for InsuranceProvider
   * @returns Observable of documents
   * @example
   * getAllInsuranceProvider().subscribe((document) => {
   * console.log('getAllInsuranceProvider', document);
   * });
   *
   * */

  getInsuranceProvider() {
    this.insuranceProvider$ = this.backendService.getCollection('insuranceProvider');
    return this.insuranceProvider$;
  }

  geFinanceProviders() {
    this.financeProviders$ = this.backendService.getCollection('financeProviders');
    return this.financeProviders$;
  }


  getAllDocumentMaster() {
    try {
      const whereClouse = [where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
      return this.backendService.getCollection('documentMaster', [...whereClouse, orderBy('title', 'asc')]);

    } catch (error) {
      throw error;
    }
  }

  //create vehicleMaster
  /**
   * Creates a new vehicle master
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createVehicleMaster(formData: VehicleMaster) {
    console.log('creatvehicleMaster', formData);
    //remove whitespace from number plate
    formData.numberPlate = formData.numberPlate.replace(/\s/g, '');
    //check if vehicleMaster exists
    // const vehicleExists = await this.backendService.checkVehicleExists(
    //   formData.numberPlate
    // );
    // if (vehicleExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Vehicle Creation Failed: Duplicate Number Plate',
    //     'Ok'
    //   );
    //   return false;
    // }
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'vehicleMaster',
      action: 'create',
      title: formData.numberPlate,
    };
    return this.backendService
      // .addDocument('vehicleMaster', formData)
      .addDocumentNew('vehicleMaster', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('creatvehicleMaster success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Vehicle Created');
        return true;
      })
      .catch(error => {
        console.error('creatvehicleMaster error', error);
        this.toasterService.showToasterWithAction(
          'Vehicle Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  // get vehicleMaster
  /**
   * Gets the data for a vehicle master
   * @param id - The id of the document
   * @returns Observable of document
   * @example
   * getVehicleMaster('1234567890').subscribe((document) => {
   *  console.log('getVehicleMaster', document);
   * });
   * */
  getVehicleMaster(id: string) {
    // let query = [documentId(), '==', id];
    // return this.backendService.getCollection('vehicleMaster', query);
    return this.backendService.getDocument('vehicleMaster', id);
  }

  getVehicleMasterBYId(id: string) {
    let query = [where(documentId(), '==', id)];
    return this.backendService.getCollection('vehicleMaster', query);
  }

  getVehicleTypeMaster(id: string) {
    console.log("getVehicleTypeMaster", id);
    let query = [where(documentId(), '==', id)];
    return this.backendService.getCollection('vehicleTypeMaster', query);
  }

  getVehicleAxleConfiguration(id: string) {
    const queries = [where('vehicleId', '==', id)];
    return this.backendService.getCollection(
      'vehicleAxleConfiguration',
      queries
    );
    // return this.filteredVehicleAxleConfiguartion$;
  }

  //update vehicleMaster
  /**
   * Updates a vehicle master
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   * @example
   * updatevehicleMaster(formData).then((success) => {
   * console.log('updatevehicleMaster', success);
   * });
   * */
  async updateVehicleMaster(id: string,
    formData: VehicleMaster,
    newactivityObjData?: any,
    currentactivityObjData?: any) {
    console.log('updatevehicleMaster', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'vehicleMaster',
      action: 'update',
      title: formData.numberPlate,
      documentId: id,
    };
    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData

    }
    try {
      await this.backendService
        // .updateDocument('vehicleMaster', id, formData)
        .updateDocumentNew('vehicleMaster', id, formData, activityObj, activityCompareData);
      this.toasterService.closeLoader();
      this.toasterService.success('Vehicle Updated');
      return true;
    } catch (error) {
      console.error('updatevehicleMaster error', error);
      this.toasterService.showToasterWithAction(
        'Vehicle Update Failed',
        'Ok'
      );
      return false;
    }
  }

  // delete a vehicleMaster
  /**
   * Deletes a vehicle master
   * @param id - The id of the document
   * @returns boolean - true if successful, false if failed
   * */
  deleteVehicleMaster(id: string, name: string) {
    console.log('deletevehicleMaster', id);
    const activityObj = {
      module: 'master',
      page: 'vehicleMaster',
      action: 'delete',
      title: name,
      documentId: id,
    };
    this.toasterService.showLoader('Deleting...');
    return this.backendService
      // .deleteDocument('vehicleMaster', id)
      .deleteDocumentNew('vehicleMaster', id, activityObj)
      .then(() => {
        this.toasterService.closeLoader();
        this.toasterService.success('Vehicle Deleted');
        return true;
      })
      .catch(error => {
        console.error('deletevehicleMaster error', error);
        this.toasterService.showToasterWithAction(
          'Vehicle Deletion Failed',
          'Ok'
        );
        return false;
      });
  }

  // delete a vehicleMaster with status == Delete Flag
  /**
   * Deletes a vehicle master with status == Delete Flag
   * @param id - The id of the document
   * @returns boolean - true if successful, false if failed
   * */

  async deleteVehicleMasterrWithStatusFlag(id: string, formData: any, type: any = null) {
    formData['status'] = (type === 'overWriteVehicle') ? 'Active' : 'Delete';
    console.log('updatevehicleMaster', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'vehicleMaster',
      action: 'delete',
      title: formData.numberPlate,
      documentId: id,
    };

    return this.backendService
      .updateDocumentNew('vehicleMaster', id, formData, activityObj)
      .then(() => {
        console.log('vehicleMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('vehicle Master Master Record Updated');
        return true;
      })
      .catch(error => {
        console.error('Record Updated error', error);
        this.toasterService.showToasterWithAction(
          'vehicle Master Master Record Updation Failed',
          'Ok'
        );
        return false;
      });
  }

  getVehicleCategories() {
    const queries = [orderBy("value", "asc"), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
    this.vehicleCategories$ = this.backendService.getCollection('vehicleCategories', queries);
    return this.vehicleCategories$;
  }

  vehicleMakes() {
    let queries = [orderBy('value', 'asc')]
    this.vehicleMake$ = this.backendService.getCollection('vehicleMake', queries);
    return this.vehicleMake$;
  }

  vehicleModels(makeId: string | null = null) {
    let queries;
    if (makeId == null) {
      console.log("if part of vehcile");
      queries = [orderBy("value", "asc"), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
    }
    else {
      console.log("esle part of vehcile");
      queries = [orderBy("value", "asc"), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']), where('makeId', '==', makeId)];
    }
    this.vehicleModel$ = this.backendService.getCollection('vehicleModel', queries);
    return this.vehicleModel$;

  }



  getAccounts() {
    //console.log(localStorage.getItem('AID')) ; 
    const queries = [where(documentId(), '==', localStorage.getItem('AID'))];
    return this.backendService.getRootCollection('accounts', queries);

  }


  async manageVehicleOdometerTracking(data: any, documentId: string = '') {
    console.log('manageVehicleOdometerTracking', data);
    console.log('manageVehicleOdometerTracking docId', documentId);

    // Check if vehicle already exists
    const nameExists: any = await this.backendService.checkUniqueVehicle(data.vehicle, 'vehicleOdometerTracking');
    console.log("nameExists", nameExists);

    if (nameExists) {
      let existingActivities = nameExists.activity || [];

      // Remove existing activity with same documentId (if provided)
      if (documentId) {
        existingActivities = existingActivities?.filter((item: any) => item?.documentId !== documentId);
      }

      // Add the updated activity (make sure it has documentId)
      existingActivities.push(data.activity);

      // Update the backend with new activity array
      await this.backendService.updateDocument(
        'vehicleOdometerTracking',
        nameExists.id,
        {
          ...nameExists,
          activity: existingActivities
        }
      );

      console.log("Updated existing vehicle odometer tracking.");
    } else {
      // Add new activity as array
      data.activity = [data.activity];

      // Create new document
      this.backendService
        .addDocument('vehicleOdometerTracking', data)
        .then((documentReference: DocumentReference) => {
          console.log('vehicleOdometerTracking success', documentReference);
        })
        .catch(error => {
          console.error('manageVehicleOdometerTracking error', error);
        });
    }
  }


  // async manageVehicleOdometerTracking(data: any, docId:string='') {
  //   console.log('manageVehicleOdometerTracking', data);
  //   console.log('manageVehicleOdometerTracking docId', docId);
  //   // if vehicle already exists
  //   const nameExists: any = await this.backendService.checkUniqueVehicle(data.vehicle, 'vehicleOdometerTracking');
  //   console.log("nameExist", nameExists);

  //   if (nameExists) {
  //     if(docId){

  //     }
  //     nameExists.activity.push(data.activity);
  //     this.backendService.updateDocument(
  //       'vehicleOdometerTracking',
  //       nameExists.id,
  //       nameExists
  //     );
  //   } else {
  //     data.activity = [data.activity];
  //     this.backendService
  //       .addDocument('vehicleOdometerTracking', data)
  //       .then((documentReference: DocumentReference) => {
  //         console.log('vehicleOdometerTracking success', documentReference);
  //       })
  //       .catch(error => {
  //         console.error('manageVehicleOdometerTracking error', error);
  //       });
  //   }
  // }
}
