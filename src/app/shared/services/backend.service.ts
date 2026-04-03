import { Injectable, Type, inject } from '@angular/core';
import {
  DocumentData,
  DocumentSnapshot,
  Firestore,
  QueryConstraint,
  QuerySnapshot,
  addDoc,
  collection,
  collectionData,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  Query,
  CollectionReference,
  DocumentReference,
  documentId,
} from '@angular/fire/firestore';
import {
  getStorage,
  ref,
  uploadBytesResumable,
  getDownloadURL,
} from 'firebase/storage';
import { AuthService } from './auth.service';
import { UserProfile } from '../interfaces/user-profile';
import { Functions, httpsCallable } from '@angular/fire/functions';
import { ToasterService } from './toaster.service';
import { BehaviorSubject, firstValueFrom, forkJoin, map, Observable, of, switchMap, tap, throwError } from 'rxjs';
import { object } from '@angular/fire/database';
import { FlexibleDashboardService } from './flexibledashboard.service';
import { SampleModeData } from '../interfaces/sample-mode';
import { User } from '@angular/fire/auth';
@Injectable({
  providedIn: 'root',
})
export class BackendService {
  db: Firestore = inject(Firestore); // inject Cloud Firestore
  functions: Functions = inject(Functions);
  loggedInVehicleMaster$: Observable<DocumentData[]>;
  hideHeader: boolean = true;
  showHeaderDate: boolean = true;
  refreshTrigger: any;
  async checkUniqueVehicle(vehicle: string, collectionName: string) {
    try {
      const AID = localStorage.getItem('AID');
      this.collectionPath = 'accounts/' + AID + '/' + collectionName;
      const dbCollection = collection(this.db, this.collectionPath);
      const q = query(dbCollection, where('vehicle', '==', vehicle));
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        const doc = querySnapshot.docs[0];
        const dataWithId = { id: doc.id, ...doc.data() };
        // console.log('Document data with ID:', dataWithId);
        return dataWithId;
      }
      return null;
    } catch (error: any) {
      console.log('Error getting document:', error);
      return null;
    }
  }


  // Set all data as sample data
  // TODO: this should be an account config fetched from db
  setSampleData = true;
  firestore: any;
  accountId: any;
  collectionPath: string = '';
  activityLogPath: string = '';

  constructor(
    private authService: AuthService,
    private toasterService: ToasterService,
  ) {
    // console.log(localStorage.getItem('AID'))
    console.log('BackendService constructor:', this.db.toJSON());

  }

  public isSampleMode = new BehaviorSubject<SampleModeData>({ isSampleMode: 'Off' });
  public locationWiseData = new BehaviorSubject<any>({ locationWiseData: [] });

  toggleIsSampleMode() {
    const currentMode = this.isSampleMode.getValue()
    // console.log("currentMode", currentMode);
    const newMode: SampleModeData = {
      isSampleMode: currentMode.isSampleMode === 'Off' ? 'On' : 'Off'
    };
    console.log("newMode", newMode);
    this.isSampleMode.next(newMode);
  }


  get isSampleMode$(): Observable<SampleModeData> {
    console.log("this.isSampleMode.asObservable()", this.isSampleMode.asObservable());
    return this.isSampleMode.asObservable();
  }


  getLocationWiseVehicle(locationId: any) {
    // const locationId = this.locationWiseData.getValue()
    console.log("locationId", locationId);
    this.locationWiseData.next(locationId);
  }


  get locationWiseData$(): Observable<SampleModeData> {
    console.log("this.isSampleMode.asObservable()", this.locationWiseData.asObservable());
    return this.locationWiseData.asObservable();
  }

  // New function to fetch both location and vehicle data
  fetchVehicleAndLocationData(userId: string | null) {
    const locationQuery = [where('UserID', '==', userId)];
    const vehicleQuery = [where('UserID', '==', userId)];

    const locationData = firstValueFrom(this.getCollection('userLocationAssociation', locationQuery));
    const vehicleData = firstValueFrom(this.getCollection('userVehicleAssociation', vehicleQuery));

    return forkJoin([locationData, vehicleData]);
  }


  checkUserAccount() {
    const userId = this.authService.userSubject.getValue()?.uid;
    const accountId = localStorage.getItem('AccountuserID');
    console.log("Logged in user or accountId:", { userId, accountId });
    if (accountId === userId) {
      return true;
    } else {
      return false;
    }
  }

  //get collectiond data
  /**
   * Returns documents of a collection
   *
   * @remarks
   * This method is part of the {@link core-library#Statistics | Statistics subsystem}.
   *
   * @param collectionName - The name of the collection
   * @param query - The query to be applied. Default is no query.
   * @returns Observable of documents
   *
   * @beta
   */

  // getCollection<Type = DocumentData>(collectionName: string, queries: any = null) {
  //   try {
  //     if (collectionName === 'users') {
  //       this.collectionPath = collectionName;
  //     }
  //     else {
  //       //  this.Savecollection();  
  //       const AID = localStorage.getItem('AID');
  //       this.collectionPath = 'accounts/' + AID + '/' + collectionName;

  //     }
  //     const dbCollection = collection(this.db, this.collectionPath) as CollectionReference<Type>;

  //     const collectionMappings: Record<string, { locationKey: string; vehicleKey: string }> = {
  //       'vehicleIssueEntry': { locationKey: 'locationId', vehicleKey: 'selectedVehicle' },
  //       'collection2': { locationKey: 'locId', vehicleKey: 'vehId' },
  //       'collection3': { locationKey: 'siteId', vehicleKey: 'carId' },
  //     };

  //     if (collectionMappings[collectionName]) {
  //       const { locationKey, vehicleKey } = collectionMappings[collectionName];
  //       console.log(`Collection-specific keys: Location - ${locationKey}, Vehicle - ${vehicleKey}`);
  //       let checkUserType = this.checkUserAccount();
  //       if (checkUserType) {
  //         const q = query(
  //           dbCollection,
  //           ...(queries && Array.isArray(queries)
  //             ? queries
  //             : [where("isSampleMode", "in", [this.isSampleMode.value.isSampleMode, 'both'])]
  //           )
  //         );
  //         return collectionData(q, { idField: 'id' });
  //       }
  //       else {
  //         this.getAllVehicleMasterOfLoggedInUser().subscribe(async (vehicle) => {
  //           if (vehicle?.length > 0) {
  //             const q = query(
  //               dbCollection,
  //               ...(queries && Array.isArray(queries)
  //                 ? queries
  //                 : [where("isSampleMode", "in", [this.isSampleMode.value.isSampleMode, 'both'])]
  //               )
  //             );
  //             let data = firstValueFrom(collectionData(q, { idField: 'id' }));

  //             if (vehicle && data) {
  //               console.log("getAllVehicleMasterOfLoggedInUser", vehicle);
  //               console.log("collectionData", data);
  //               let filterData = (await data).filter((item: any) => {
  //                 return vehicle.some((vehicleItem: any) => {
  //                   return (
  //                     item.vehicleKey === vehicleItem?.id ||
  //                     item.locationKey === vehicleItem?.locationId
  //                   );
  //                 });
  //               });
  //               return filterData;

  //             }
  //           }
  //         })
  //       }
  //     }

  //     // this.userLocationData.includes(item.tyreLocation)
  //     // get a reference to the required collection

  //     if (queries && Array.isArray(queries)) { // Check if queries is not null and is an array
  //       //  console.log(">>>>>>>>>>>>>..inside query");
  //       const q = query(dbCollection, ...queries);
  //       return collectionData(q, { idField: 'id' })
  //     } else {
  //       //  console.log("getCollection else part");
  //       const q = query(dbCollection, where("isSampleMode", "in", [this.isSampleMode.value.isSampleMode, 'both']));
  //       return collectionData(q, { idField: 'id' });
  //       // return collectionData(dbCollection, { idField: 'id' });
  //     }
  //   } catch (error) {
  //     console.log("error", error);
  //     throw error
  //   }
  // }


  // getCollection<Type = DocumentData>(collectionName: string, queries: any = null): Observable<Type[]> {
  //   try {
  //     // Set the collection path
  //     if (collectionName === 'users') {
  //       this.collectionPath = collectionName;
  //     } else {
  //       const AID = localStorage.getItem('AID');
  //       this.collectionPath = `accounts/${AID}/${collectionName}`;
  //     }

  //     const dbCollection = collection(this.db, this.collectionPath) as CollectionReference<Type>;

  //     // Define collection mappings
  //     const collectionMappings: Record<string, { locationKey: string; vehicleKey: string }> = {
  //       'vehicleIssueEntry': { locationKey: 'locationId', vehicleKey: 'selectedVehicle' },
  //       'collection2': { locationKey: 'locId', vehicleKey: 'vehId' },
  //       'collection3': { locationKey: 'siteId', vehicleKey: 'carId' },
  //     };

  //     if (collectionMappings[collectionName]) {
  //       const { locationKey, vehicleKey } = collectionMappings[collectionName];
  //       console.log(`Collection-specific keys: Location - ${locationKey}, Vehicle - ${vehicleKey}`);

  //       let checkUserType = this.checkUserAccount();
  //       if (checkUserType) {
  //         // Return data directly for user accounts
  //         const q = query(
  //           dbCollection,
  //           ...(queries && Array.isArray(queries)
  //             ? queries
  //             : [where("isSampleMode", "in", [this.isSampleMode.value.isSampleMode, 'both'])]
  //           )
  //         );
  //         return collectionData(q, { idField: 'id' });
  //       } else {
  //         // Handle vehicle-based filtering for non-user accounts
  //         return this.getAllVehicleMasterOfLoggedInUser().pipe(
  //           switchMap((vehicle) => {
  //             if (!vehicle?.length) return of([]); // Return empty array if no vehicles

  //             const q = query(
  //               dbCollection,
  //               ...(queries && Array.isArray(queries)
  //                 ? queries
  //                 : [where("isSampleMode", "in", [this.isSampleMode.value.isSampleMode, 'both'])]
  //               )
  //             );

  //             return collectionData(q, { idField: 'id' }).pipe(
  //               map((data) =>
  //                 data.filter((item: any) =>
  //                   vehicle.some((vehicleItem: any) =>
  //                     item[vehicleKey] === vehicleItem?.id ||
  //                     item[locationKey] === vehicleItem?.locationId
  //                   )
  //                 )
  //               )
  //             );
  //           })
  //         );
  //       }
  //     }

  //     // Handle default collection queries
  //     const q = query(
  //       dbCollection,
  //       ...(queries && Array.isArray(queries)
  //         ? queries
  //         : [where("isSampleMode", "in", [this.isSampleMode.value.isSampleMode, 'both'])]
  //       )
  //     );
  //     return collectionData(q, { idField: 'id' });
  //   } catch (error) {
  //     console.error("Error fetching collection:", error);
  //     return throwError(() => error);
  //   }
  // }


  //log and check
  getCollection<Type = DocumentData>(collectionName: string, queries: any = null): Observable<Type[]> {
    try {
      // Set the collection path
      if (collectionName === 'users' || collectionName === 'systemReport' || collectionName === 'notificationMaster' || collectionName === 'gps_devices' || collectionName==="accessCode") {
        this.collectionPath = collectionName;
      } else {
        const AID = localStorage.getItem('AID');
        this.collectionPath = `accounts/${AID}/${collectionName}`;
      }

      let aid = localStorage.getItem('AID');
      if (!aid) {
        console.error(`❌ Missing AID for collection: ${collectionName}`);
        return throwError(() => new Error('Account ID not found in localStorage'));
      }

      const dbCollection = collection(this.db, this.collectionPath) as CollectionReference<Type>;

      // Log the collection path and name for debugging
      console.log(`Collection Path: ${this.collectionPath}, Collection Name: ${collectionName}`);

      // Define collection mappings
      const collectionMappings: Record<string, { locationKey: string; vehicleKey: string }> = {
        'vehicleIssueEntry': { locationKey: 'locationId', vehicleKey: 'selectedVehicle' },
        'maintenanceServiceEntry': { locationKey: 'locationId', vehicleKey: 'selectedVehicle' },
        'vehicleOutTracker': { locationKey: 'locationId', vehicleKey: 'selectedVehicle' },
        'documentRenewal': { locationKey: '', vehicleKey: 'vehicleId' },
        'documentSchedule': { locationKey: '', vehicleKey: 'vehicleId' },
        'vehicleInTracker': { locationKey: '', vehicleKey: 'selectedVehicle' },
        'tyreRotationScheduler': { locationKey: '', vehicleKey: 'vehicle' },
        'tripSchedule': { locationKey: '', vehicleKey: 'vehicleId' },
        'issueProgressUpdates': { locationKey: '', vehicleKey: 'selectedVehicle' },
        'fuelEntryMaster': { locationKey: '', vehicleKey: 'vehicleValue' },
        'chargingEntryMaster': { locationKey: '', vehicleKey: 'vehicleValue' },
        'inspectionEntry': { locationKey: '', vehicleKey: 'vehicle' },

        'tyreMountUnmount': { locationKey: 'tyreLocationId', vehicleKey: 'vehicleId' },
        'tyreRotation': { locationKey: '', vehicleKey: 'vehicle' },
        'tyreInspection': { locationKey: '', vehicleKey: 'vehicle' },
        // 'chargingEntryMaster': { locationKey: '', vehicleKey: 'vehicle' },

      };

      if (collectionMappings[collectionName]) {
        const { locationKey, vehicleKey } = collectionMappings[collectionName];
        console.log(`Collection-specific keys: Location - ${locationKey}, Vehicle - ${vehicleKey}`);

        let checkUserType = this.checkUserAccount();
        console.log('Check User Type:', checkUserType);

        if (checkUserType) {
          // Log query before executing it
          console.log('Executing query for user account...');
          // ✅ SAFETY: Remove invalid Firestore constraints
          if (queries && Array.isArray(queries)) {
            queries = queries.filter(q =>
              q !== null &&
              q !== undefined
            );
          }

          const q = query(
            dbCollection,
            ...(queries && Array.isArray(queries)
              ? queries
              : [where("isSampleMode", "in", [this.isSampleMode.value.isSampleMode, 'both'])]
            )
          );
          return collectionData(q, { idField: 'id' } as any).pipe(
            tap((data) => {
              console.log('Data fetched for user account:', data);
            })
          );
        } else {
          // Handle vehicle-based filtering for non-user accounts
          return this.getAllVehicleMasterOfLoggedInUser().pipe(
            tap((vehicle) => {
              console.log('Fetched vehicle data:', vehicle);
            }),
            switchMap((vehicle) => {
              if (!vehicle?.length) {
                console.log('No vehicles found, returning empty array');
                return of([]); // Return empty array if no vehicles
              }

              const q = query(
                dbCollection,
                ...(queries && Array.isArray(queries)
                  ? queries
                  : [where("isSampleMode", "in", [this.isSampleMode.value.isSampleMode, 'both'])]
                )
              );

              // Log the query execution
              console.log('Executing query for vehicle-based filtering...');
              return collectionData(q, { idField: 'id' } as any).pipe(
                tap((data) => {
                  console.log('Data fetched for vehicle filtering:', data);
                }),
                map((data) =>
                  data.filter((item: any) => {
                    return vehicle.some((vehicleItem: any) =>
                      item[vehicleKey] === vehicleItem?.id ||
                      item[locationKey] === vehicleItem?.locationId
                    );
                  })
                ),
                tap((filteredData) => {
                  console.log('Filtered Data:', filteredData);
                })
              );
            })
          );
        }
      }

      // Default collection queries
      console.log('Executing reactive default query...');

      return this.isSampleMode$.pipe(
        switchMap((mode) => {
          const q = query(
            dbCollection,
            ...(queries && Array.isArray(queries)
              ? queries
              : [where("isSampleMode", "in", [mode.isSampleMode, 'both'])]
            )
          );

          return collectionData(q, { idField: 'id' } as any);
        }),
        tap((data) => {
          console.log('Data fetched from reactive default query:', data);
        })
      );
    } catch (error) {
      console.error("Error fetching collection:", error);
      return throwError(() => error);
    }
  }


  //add document to collection
  /**
   * Adds a document to a collection
   * @param collectionName - The name of the collection
   * @param data - The data to be added
   * @returns Promise of document
   * @example
   */
  async addDocument(collectionName: string, data: any) {
    try {
      //set sample data flag
      if (this.setSampleData) data['isSample'] = true;
      data['isSampleMode'] = this.isSampleMode.value.isSampleMode
      if (collectionName == 'users') {
        this.collectionPath = collectionName;
        this.activityLogPath = 'activityLog';
      }
      else {
        const AID = localStorage.getItem('AID');
        this.collectionPath = 'accounts/' + AID + '/' + collectionName;
        this.activityLogPath = 'accounts/' + AID + '/activityLog';
      }

      // get a reference to the required collection
      // const dbCollection = collection(this.db, collectionName);  
      const dbCollection = collection(this.db, this.collectionPath);
      // add the document to the collection
      const docRef = await addDoc(dbCollection, data);
      //console.log("docRef is", docRef);
      // add doc update activity log
      const activitLogCollec = collection(this.db, this.activityLogPath);
      //const activitLogCollec = collection(this.db, 'activityLog');
      const update = await addDoc(activitLogCollec, {
        collection: collectionName,
        docId: docRef.id,
        docRef: docRef,
        isSampleMode: this.isSampleMode.value.isSampleMode,
        action: 'create',
        userId: this.authService.userSubject.getValue()?.uid,
        userName: this.authService.userSubject.getValue()?.displayName,
        timestamp: new Date(),
      });
      return docRef;
    } catch (e) {
      console.log('Error adding document to collection', e);
      throw new Error('Error adding document to collection');
    }
  }


  async addOption(collectionName: string, data: any) {
    try {
      if (this.setSampleData) data['isSample'] = true;
      // data['isSampleMode'] = this.isSampleMode.value.isSampleMode
      if (collectionName == 'users') {
        this.collectionPath = collectionName;
        //  this.activityLogPath='activityLog';
      }
      else {
        const AID = localStorage.getItem('AID');
        this.collectionPath = 'accounts/' + AID + '/' + collectionName;
        //  this.activityLogPath= 'accounts/'+ AID  +'/activityLog';
      }

      // get a reference to the required collection
      // const dbCollection = collection(this.db, collectionName);  
      const dbCollection = collection(this.db, this.collectionPath);
      // let querySnapshot: any = null;
      // if (data?.faultType) {
      //   querySnapshot = await getDocs(query(dbCollection, where("faultType", "==", data.faultType)));
      //   if (querySnapshot?.empty) {
      //     this.toasterService.showToasterWithAction(
      //       'Document with Option Value already exists in collection',
      //       'Ok'
      //     );
      //     return false;
      //   }
      // }
      // else {
      //   querySnapshot = await getDocs(query(dbCollection, where("value", "==", data.value)));
      // }
      const docRef = await addDoc(dbCollection, data);
      console.log("Document written with ID: ", docRef.id);
      return docRef;
    } catch (e) {
      console.log('Error adding document to collection', e);
      throw new Error('Error adding document to collection');
    }
  }

  // get document from a collection
  /**
   * Returns a document from a collection
   *
   *
   * @param collectionName - The name of the collection
   * @param documentId - The id of the document
   * @returns Promise of document
   *
   * */
  async getDocument<Type = DocumentData>(collectionName: string, documentId: string) {
    try {
      // console.log("collectionName",collectionName);
      // console.log("documentId",documentId);   
      if (collectionName == 'users') {
        this.collectionPath = collectionName;
      }
      else {
        const AID = localStorage.getItem('AID');
        this.collectionPath = 'accounts/' + AID + '/' + collectionName;

      }
      // get the document from the collection
      //const docRef = doc(this.db, collectionName, documentId);
      const docRef = doc(this.db, this.collectionPath, documentId);

      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        // console.log('Document data:', docSnap.data());
        return docSnap.data();
      } else {
        // docSnap.data() will be undefined in this case
        console.log('No such document!');
        return null;
      }
    } catch (error: any) {
      console.log('Error getting document:', error);
      return null;
    }
  }

  //get document from a collection with query
  /**
   * Returns a document from a collection with query
   * @param collectionName - The name of the collection
   * @param query - The query to be applied
   * @returns Promise of document
   * */
  async getDocumentWithQuery(collectionName: string, queries: any = null) {
    try {
      // console.log("queries", queries);

      if (collectionName === 'users' || collectionName === 'systemReport'|| collectionName==="accessCode") {
        this.collectionPath = collectionName;
      }
      else {
        const AID = localStorage.getItem('AID');
        this.collectionPath = 'accounts/' + AID + '/' + collectionName;

      }
      // get a reference to the required collection
      // const dbCollection = collection(this.db, collectionName);
      const dbCollection = collection(this.db, this.collectionPath);

      // get the document from the collection
      if (!queries || !Array.isArray(queries)) {
        console.warn('Invalid queries passed:', queries);
        return null;
      }

      queries = queries.filter(q => q !== null && q !== undefined);

      const q = query(dbCollection, ...queries);
      const querySnapshot = await getDocs(q);
      if (querySnapshot.empty) return null;
      const doc = {
        id: querySnapshot.docs[0].id,
        ...(querySnapshot.docs[0].data() as object),
      };
      console.log('Document data:', doc);
      return doc;
    } catch (error: any) {
      console.log('Error getting document:', error);
      return null;
    }
  }

  async getDocumentsWithQuery(collectionName: string, queries: any = null) {
    try {
      console.log("inside the getDocwithquery");

      if (collectionName === 'users' || collectionName === 'systemReport') {
        this.collectionPath = collectionName;
      }
      else {
        //  this.Savecollection();  
        const AID = localStorage.getItem('AID');
        this.collectionPath = 'accounts/' + AID + '/' + collectionName;

      }
      // get a reference to the required collection
      const dbCollection = collection(this.db, this.collectionPath);
      // get a reference to the required collection
      // const dbCollection = collection(this.db, collectionName);
      // get the document from the collection
      let q;
      if (queries && Array.isArray(queries)) {
        queries = queries.filter(q => q !== null && q !== undefined);
        q = query(dbCollection, ...queries);
      } else {
        q = query(dbCollection);
      }

      const querySnapshot = await getDocs(q);
      if (querySnapshot.empty) return [];
      const documents = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...(doc.data() as object),
      }));
      // console.log('Documents data:', documents);
      return documents;
    } catch (error: any) {
      console.log('Error getting document:', error);
      return [];
    }
  }


  async updateDoc(collectionName: string, documentId: string, data: any) {
    try {
      if (collectionName === 'users') {
        this.collectionPath = collectionName;
      }
      else {
        const AID = localStorage.getItem('AID');
        this.collectionPath = 'accounts/' + AID + '/' + collectionName;

      }

      // const docRef = doc(this.db, collectionName, documentId);
      const docRef = doc(this.db, this.collectionPath, documentId);
      await updateDoc(docRef, data);
      return;
    } catch (err) {
      console.log('errr', err);
      throw new Error('Error updating document');
    }
  }
  async deleteDoc(collectionName: string, documentId: string) {
    try {
      const AID = localStorage.getItem('AID');

      const safePath =
        collectionName.startsWith('accounts/')
          ? collectionName
          : `accounts/${AID}/${collectionName}`;

      const docRef = doc(this.db, safePath, documentId);
      await deleteDoc(docRef);
    } catch (err) {
      console.log('errr', err);
      throw new Error('Error deleting document');
    }
  }


  //update document in a collection
  /**
   * Updates a document in a collection
   * @param collectionName - The name of the collection
   * @param documentId - The id of the document
   * @param data - The data to be updated
   * @returns Promise of document
   * */
  async updateDocument(collectionName: string, documentId: string, data: any) {
    try {
      if (collectionName === 'users') {
        this.collectionPath = collectionName;
        this.activityLogPath = 'activityLog';
      }
      else {
        const AID = localStorage.getItem('AID');
        this.collectionPath = 'accounts/' + AID + '/' + collectionName;
        this.activityLogPath = 'accounts/' + AID + '/activityLog';
      }

      data['isSampleMode'] = this.isSampleMode.value.isSampleMode;

      // get the document from the collection
      const docRef = doc(this.db, this.collectionPath, documentId);
      // update the document
      await setDoc(docRef, data);

      // add doc update activity log
      const activitLogCollec = collection(this.db, this.activityLogPath);
      const update = await addDoc(activitLogCollec, {
        collection: collectionName,
        docId: documentId ?? null,
        docRef: docRef ?? null,
        isSampleMode: this.isSampleMode.value.isSampleMode,
        action: 'update',
        userId: this.authService.userSubject.getValue()?.uid,
        userName: this.authService.userSubject.getValue()?.displayName,
        timestamp: new Date(),
      });
      return;
    } catch (error) {
      console.log('Error updating document', error);
      throw new Error('Error updating document');
    }
  }



  //delete a document from a collection
  /**
   * Deletes a document from a collection
   * @param collectionName - The name of the collection
   * @param documentId - The id of the document
   * @returns Promise of document
   * */
  // async deleteDocument(collectionName: string, documentId: string, queries: any = null) {
  //   try {
  //     if (collectionName === 'users') {
  //       this.collectionPath = collectionName;
  //       this.activityLogPath = 'activityLog';
  //     }
  //     else {
  //       const AID = localStorage.getItem('AID');
  //       this.collectionPath = 'accounts/' + AID + '/' + collectionName;
  //       this.activityLogPath = 'accounts/' + AID + '/activityLog';
  //     }
  //     // get the document from the collection
  //     let docRef
  //     if (queries) {
  //       docRef = doc(this.db, this.collectionPath, queries);
  //     } else {
  //       docRef = doc(this.db, this.collectionPath, documentId);
  //     }
  //     // delete the document
  //     await deleteDoc(docRef);

  //     // add doc delete activity log
  //     const activitLogCollec = collection(this.db, this.activityLogPath);
  //     const update = await addDoc(activitLogCollec, {
  //       collection: collectionName,
  //       docId: documentId ?? null,
  //       docRef: docRef ?? null,
  //       action: 'delete',
  //       userId: this.authService.userSubject.getValue()?.uid,
  //       userName: this.authService.userSubject.getValue()?.displayName,
  //       timestamp: new Date(),
  //     });
  //     return;
  //   } catch (error) {
  //     console.log('Error deleting document', error);
  //     throw new Error('Error deleting document');
  //   }
  // }


  async deleteDocument(collectionName: string, documentId: string | null, queries: any = null) {
    try {
      if (collectionName === 'users') {
        this.collectionPath = collectionName;
        this.activityLogPath = 'activityLog';
      } else {
        const AID = localStorage.getItem('AID');
        this.collectionPath = `accounts/${AID}/${collectionName}`;
        this.activityLogPath = `accounts/${AID}/activityLog`;
      }

      if (queries) {
        // Use Firestore query to fetch matching documents
        const collectionRef = collection(this.db, this.collectionPath);
        const q = query(collectionRef, ...queries);
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
          console.log("No matching documents found to delete.");
          return;
        }

        for (const docSnap of querySnapshot.docs) {
          await deleteDoc(docSnap.ref);

          // Add activity log for each deleted document
          const activityLogCollec = collection(this.db, this.activityLogPath);
          await addDoc(activityLogCollec, {
            collection: collectionName,
            docId: docSnap.id ?? null,
            docRef: docSnap.ref ?? null,
            action: 'delete',
            userId: this.authService.userSubject.getValue()?.uid ?? null,
            userName: this.authService.userSubject.getValue()?.displayName ?? null,
            timestamp: new Date(),
          });
        }
      } else if (documentId) {
        // Single document delete by ID
        const docRef = doc(this.db, this.collectionPath, documentId);
        await deleteDoc(docRef);

        // Add activity log
        const activityLogCollec = collection(this.db, this.activityLogPath);
        await addDoc(activityLogCollec, {
          collection: collectionName,
          docId: documentId ?? null,
          docRef: docRef ?? null,
          action: 'delete',
          userId: this.authService.userSubject.getValue()?.uid ?? null,
          userName: this.authService.userSubject.getValue()?.displayName ?? null,
          timestamp: new Date(),
        });
      }

      console.log("Document(s) deleted successfully.");
    } catch (error) {
      console.error("Error deleting document:", error);
      throw new Error("Error deleting document");
    }
  }


  //upload a file to storage
  /**
   * Uploads a document to the file storage
   * @param path - The path of the file
   * @param document - The file
   * @returns downloadURl for created file
   * */
  uploadFile(path: string, file: any, extension: string) {
    return new Promise((resolve, reject) => {
      const storage = getStorage();

      // Create the file metadata
      /** @type {any} */
      const metadata = {
        // contentType: 'image/jpeg',
        contentType: extension,
      };

      // Upload file and metadata to the object 'images/mountains.jpg'
      const storageRef = ref(storage, path);
      const uploadTask = uploadBytesResumable(storageRef, file, metadata);

      // Listen for state changes, errors, and completion of the upload.
      uploadTask.on(
        'state_changed',
        snapshot => {
          // Get task progress, including the number of bytes uploaded and the total number of bytes to be uploaded
          const progress =
            (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          console.log('Upload is ' + progress + '% done');
          switch (snapshot.state) {
            case 'paused':
              console.log('Upload is paused');
              break;
            case 'running':
              console.log('Upload is running');
              break;
          }
        },
        error => {
          // A full list of error codes is available at
          // https://firebase.google.com/docs/storage/web/handle-errors
          // switch (error.code) {
          //   case 'storage/unauthorized':
          //     // User doesn't have permission to access the object
          //     break;
          //   case 'storage/canceled':
          //     // User canceled the upload
          //     break;

          //   // ...

          //   case 'storage/unknown':
          //     // Unknown error occurred, inspect error.serverResponse
          //     break;

          //   default:
          //     break;
          // }
          reject(error.code);
        },
        () => {
          // Upload completed successfully, now we can get the download URL
          getDownloadURL(uploadTask.snapshot.ref).then(downloadURL => {
            console.log('File available at', downloadURL);
            resolve(downloadURL);
          });
        }
      );
    });
  }

  //get all documents from a sub collection
  /**
   * Returns all documents from a collection
   * @param collectionName - The name of the collection
   * @param parentDocId - The name of the document whose subcollection is to be fetched
   * @param subCollectionName - The name of the subcollection
   * @returns Promise of documents
   * */
  async getAllSubDocuments(
    collectionName: string,
    parentDocId: string,
    subCollectionName: string
  ) {
    try {
      // Query a reference to a subcollection
      const querySnapshot = await getDocs(
        collection(this.db, collectionName, parentDocId, subCollectionName)
      );
      if (querySnapshot.empty) return [];
      const docs: any[] = [];
      querySnapshot.forEach(doc => {
        // doc.data() is never undefined for query doc snapshots
        console.log(doc.id, ' => ', doc.data());
        docs.push({ id: doc.id, ...doc.data() });
      });
      return docs;
    } catch (error: any) {
      console.log('Error getting AllSubDocuments:', error);
      return [];
    }
  }

  //add user to account
  /**
   * Adds a user to an account by calling backend function
   * @param userData - The user data
   * @returns Promise
   * */
  // async addUser(userData: UserProfile) {
  //   console.log("userData",userData);
  //   // const addUserCall = httpsCallable(this.functions, 'addAccountUser');
  //   const addUserCall = await httpsCallable(this.functions, 'createAccount');
  //   let data = await addUserCall({ newUser: userData });
  //   console.log("userdata data ",data);
  //   return data;

  // }

  async addUser(userData: UserProfile) {
    console.log('userData', userData);

    // Create a callable function reference
    const addUserCall = httpsCallable(this.functions, 'createAccount');

    try {
      // Call the function and await the result
      const result = await addUserCall({ newUser: userData });
      console.log('userdata data', result);
      return result.data; // Access the actual data from the result
    } catch (error) {
      console.error('Error adding user:', error);
      // Return a fallback observable or rethrow as appropriate
      return of({ error: 'Error adding user' });
    }
  }

  //enable user
  /**
   * Enables a user by calling backend function
   * @param userId - The id of the user
   * @returns Promise
   * */
  enableUser(userId: string) {
    const enableUserCall = httpsCallable(this.functions, 'enableUser');
    return enableUserCall({ userId: userId });
  }

  //disable user
  /**
   * Disables a user by calling backend function
   * @param userId - The id of the user
   * @returns Promise
   * */
  disableUser(userId: string) {
    const disableUserCall = httpsCallable(this.functions, 'disableUser');
    return disableUserCall({ userId: userId });
  }

  //check if user exists
  /**
   * Checks if a user exists for email
   * @param email - The email of the user
   * @returns Promise<boolean>
   * */
  async checkUserExists(email: string) {
    try {
      // get a reference to the required collection
      const dbCollection = collection(this.db, 'users');
      // Create a query against the collection.
      const q = query(dbCollection, where('email', '==', email));
      const querySnapshot = await getDocs(q);
      console.log(querySnapshot.empty);
      if (querySnapshot.empty) return false;
      // // the email is unique, we take the first document
      // const userDoc = querySnapshot.docs[0];
      // const userData = userDoc.data();
      // // Include the document ID in the returned object(q, { idField: 'id' });
      // const user = {
      //   id: userDoc.id,
      //   ...userData
      // };
      // console.log("user",user)
      return true;
    } catch (error: any) {
      console.log('Error getting document:', error);
      return true;
    }
  }
  // return true;

  //check if make model exists
  /**
   *  Checks if a make model exists
   * @param make - The make of the vehicle
   * @param model - The model of the vehicle
   * @returns Promise<boolean>
   * */
  async checkMakeModelExists(make: string, model: string) {
    try {
      const AID = localStorage.getItem('AID');

      // get a reference to the required collection
      // const dbCollection = collection(this.db, 'vehicleMakes');
      const dbCollection = collection(this.db, 'accounts/' + AID + '/vehicleMakes');

      // Create a query against the collection.
      const q = query(dbCollection, where('make', '==', make));
      const querySnapshot = await getDocs(q);
      // if make does not exist return false
      if (querySnapshot.empty) return false;
      // If a make exists, retrieve the document ID of the first matching document
      const docId = querySnapshot.docs[0].id;
      // const modelDocColl = collection(this.db, `vehicleMakes/${docId}/models`);
      const modelDocColl = collection(this.db, ` accounts/` + AID + `/vehicleMakes/${docId}/models`);

      const modelDocQuery = query(modelDocColl, where('model', '==', model));
      // Execute the query against the 'models' subcollection and get the query snapshot
      const modelSnapshot = await getDocs(modelDocQuery);
      // Check if there are any documents that match the model query
      if (modelSnapshot.empty) return false;
      return true;      // If no documents match the model, return false
    } catch (error: any) {
      console.log('Error getting document:', error);
      return true;
    }
  }

  //check if foregin key exist or Not
  /**
   *  Checks if a make model exists
   * @param primaryKey - The make of the vehicle
   * @param Foregin Collection name - The model of the vehicle
   * @returns Promise<boolean>
   * */
  async checkForeginKeyExists(id: string, collectionName: string) {
    try {
      const AID = localStorage.getItem('AID');
      const dbCollection = collection(this.db, 'accounts/' + AID + `/${collectionName}`);
      const q = query(dbCollection, where('vehicleTypeMaster', '==', id));
      const querySnapshot = await getDocs(q);
      if (querySnapshot.empty) return false;
      return true;      // If no documents match the model, return false
    } catch (error: any) {
      console.log('Error getting document:', error);
      return true;
    }
  }

  //check if vehicle exists with licenece plate number
  /**
   * Checks if a vehicle exists with license plate number
   * @param licensePlateNumber - The license plate number of the vehicle
   * @returns Promise<boolean>
   * */
  async checkVehicleExists(licensePlateNumber: string) {
    try {
      const AID = localStorage.getItem('AID');

      // get a reference to the required collection
      // const dbCollection = collection(this.db, 'vehicleMaster');
      const dbCollection = collection(this.db, 'accounts/' + AID + '/vehicleMaster');

      // Create a query against the collection.
      const q = query(
        dbCollection,
        where('numberPlate', '==', licensePlateNumber)
      );
      const querySnapshot = await getDocs(q);
      if (querySnapshot.empty) return false;
      return true;
    } catch (error: any) {
      console.log('Error getting document:', error);
      return true;
    }
  }

  //check if title role exists
  /**
   *  Checks if a title  exists
   * @param title - The title of the role
   * @returns Promise<boolean>
   * */
  async checkTitleModelExists(title: string) {
    try {
      // get a reference to the required collection
      const dbCollection = collection(this.db, 'rolesMaster');
      // Create a query against the collection.
      const q = query(dbCollection, where('roleName', '==', title));
      const querySnapshot = await getDocs(q);
      // if make does not exist return false
      if (querySnapshot.empty) return false;
      return true;      // If no documents match the model, return false
    } catch (error: any) {
      console.log('Error getting document:', error);
      return true;
    }
  }

  // check if valuue is exists in db or not
  /**
   * Checks if a unique key validations
   * @param collectionName - Name of collection
   * @param key - name of key which check unique value
   * @param value - value which check with db
   * @returns Promise<boolean>
   * */
  // async checkUniqueKeyWhileCreate(
  //   collectionName: string,
  //   key: string,
  //   value: any,
  //   queries: any = null,
  //   type: any = null,
  // ): Promise<boolean | DocumentData[]> {
  //   try {
  //     const AID = localStorage.getItem('AID');
  //     const dbCollection = collection(this.db, 'accounts/' + AID + '/' + collectionName);
  //     console.log("queries", queries, type)
  //     if (queries && Array.isArray(queries) && type == 'data') { // Check if queries is not null and is an array
  //       console.log("inside if")
  //       // const q = query(dbCollection, where(key, '==', value));
  //       // const querySnapshot = await getDocs(q);
  //       // if (querySnapshot.empty) return false;
  //       // return true;
  //       // const q = query(dbCollection, ...queries);
  //       const q = query(
  //         dbCollection,
  //         ...(queries && Array.isArray(queries)
  //           ? queries
  //           : [where("isSampleMode", "in", [this.isSampleMode.value.isSampleMode, 'both'])]
  //         )
  //       );
  //       const querySnapshot = await getDocs(q);
  //       // if (querySnapshot.empty) return false;
  //       return firstValueFrom(collectionData(q, { idField: 'id' }))
  //     }
  //     else if (queries && Array.isArray(queries)) { // Check if queries is not null and is an array
  //       // const q = query(dbCollection, where(key, '==', value));
  //       // const querySnapshot = await getDocs(q);
  //       // if (querySnapshot.empty) return false;
  //       // return true;
  //       // const q = query(dbCollection, ...queries);
  //       const q = query(
  //         dbCollection,
  //         ...(queries && Array.isArray(queries)
  //           ? queries
  //           : [where("isSampleMode", "in", [this.isSampleMode.value.isSampleMode, 'both'])]
  //         )
  //       );
  //       const querySnapshot = await getDocs(q);
  //       if (querySnapshot.empty) return false;
  //       return true;
  //       // return collectionData(q, { idField: 'id' })

  //     } else {
  //       const q = query(dbCollection, where(key, '==', value), where("isSampleMode", "in", [this.isSampleMode.value.isSampleMode, 'both']));
  //       const querySnapshot = await getDocs(q);
  //       if (querySnapshot.empty) return false;
  //       return true;
  //     }

  //   } catch (error: any) {
  //     console.log('Error getting document:', error);
  //     return true;
  //   }
  // }
  //================
  async checkUniqueKeyWhileCreate(
    collectionName: string,
    key: string,
    value: any,
    queries: any = null,
    type: any = null,
  ): Promise<boolean | DocumentData[]> {
    try {
      const AID = localStorage.getItem('AID');
      const dbCollection = collection(
        this.db,
        `accounts/${AID}/${collectionName}`
      );

      // 🔹 CASE 1: Data fetch use-case (NO duplicate validation)
      if (queries && Array.isArray(queries) && type === 'data') {
        const q = query(
          dbCollection,
          ...(queries
            ? queries
            : [where('isSampleMode', 'in', [this.isSampleMode.value.isSampleMode, 'both'])])
        );
        return firstValueFrom(collectionData(q, { idField: 'id' }));
      }

      // 🔹 CASE 2: Query based duplicate check
      if (queries && Array.isArray(queries)) {
        const q = query(
          dbCollection,
          ...(queries
            ? queries
            : [where('isSampleMode', 'in', [this.isSampleMode.value.isSampleMode, 'both'])])
        );

        const querySnapshot = await getDocs(q);

        let exists = false;

        querySnapshot.forEach(doc => {
          const data = doc.data();
          // ✅ IGNORE SOFT DELETED RECORDS
          if (data?.['status'] !== 'Delete') {
            exists = true;
          }
        });

        return exists;
      }

      // 🔹 CASE 3: Normal create-time unique check
      const q = query(
        dbCollection,
        where(key, '==', value),
        where('isSampleMode', 'in', [this.isSampleMode.value.isSampleMode, 'both'])
      );

      const querySnapshot = await getDocs(q);

      let exists = false;

      querySnapshot.forEach(doc => {
        const data = doc.data();
        // ✅ IGNORE SOFT DELETED RECORDS
        if (data?.['status'] !== 'Delete') {
          exists = true;
        }
      });

      return exists;

    } catch (error) {
      console.error('Error in checkUniqueKeyWhileCreate:', error);
      // safer default → treat as exists
      return true;
    }
  }

  // check if valuue is exists in db or not
  /**
   * Checks if a unique key validations
   * @param collectionName - Name of collection
   * @param key - name of key which check unique value
   * @param value - value which check with db
   * @param id - id of current document
   * @returns Promise<boolean>
   * */
  // async checkUniqueKeyWhileEdit(
  //   collectionName: string,
  //   key: string,
  //   value: string,
  //   docId: string
  // ) {
  //   try {
  //     const AID = localStorage.getItem('AID');

  //     const dbCollection = collection(this.db, 'accounts/' + AID + '/' + collectionName);
  //     const q = query(dbCollection, where(key, '==', value));
  //     const querySnapshot = await getDocs(q);
  //     if (querySnapshot.empty) return false;
  //     else {
  //       console.log('querySnapshot', querySnapshot);
  //       for (const doc of querySnapshot.docs) {
  //         if (doc.id === docId) {
  //           // A different document has the same key and value, which is valid.
  //           return false;
  //         }
  //       }
  //     }
  //     return true;
  //   } catch (error: any) {
  //     console.log('Error getting document:', error);
  //     return true;
  //   }
  // }
  //==========
  async checkUniqueKeyWhileEdit(
    collectionName: string,
    key: string,
    value: string,
    docId: string
  ): Promise<boolean> {
    try {
      const AID = localStorage.getItem('AID');
      const dbCollection = collection(
        this.db,
        `accounts/${AID}/${collectionName}`
      );

      const q = query(dbCollection, where(key, '==', value));
      const querySnapshot = await getDocs(q);

      let exists = false;

      querySnapshot.forEach(doc => {
        const data = doc.data();

        // ✅ Ignore soft-deleted records
        if (data?.['status'] === 'Delete') {
          return;
        }

        // ✅ Ignore same document (edit case)
        if (doc.id !== docId) {
          exists = true;
        }
      });

      return exists;

    } catch (error) {
      console.error('Error in checkUniqueKeyWhileEdit:', error);
      // safer default → treat as exists
      return true;
    }
  }


  //check if foregin key exists
  /**
   *  check if foregin key exists
   * @param title - The title of the role
   * @returns Promise<boolean>
   * */
  async checkForeginKeyExist(collectionName: string, queries: any) {
    try {
      const AID = localStorage.getItem('AID');
      const dbCollection = collection(this.db, 'accounts/' + AID + `/${collectionName}`);
      // get a reference to the required collection
      // Create a query against the collection.
      const q = query(dbCollection, queries);
      const querySnapshot = await getDocs(q);
      // if make does not exist return false
      if (querySnapshot.empty) return false;
      return true;      // If no documents match the model, return false
    } catch (error: any) {
      console.log('Error getting document:', error);
      return true;
    }
  }

  //add document to collection
  /**
   * Adds a document to a collection
   * @param collectionName - The name of the collection
   * @param data - The data to be added
   * @returns Promise of document
   * @example
   */
  // async addDocumentNew(
  //   collectionName: string,
  //   data: any,
  //   activityObj: { module: string; page: string; action: string; title: string }
  // ) {
  //   try {
  //     console.log("activityObj", activityObj);
  //     console.log("data in backend services", data);
  //     //set sample data flag

  //     // this.setSampleData = true;
  //     // if (this.setSampleData) data['isSample'] = true;

  //     // get a reference to the required collection

  //     // const dbCollection = collection(this.db, collectionName);
  //     this.setSampleData = true;
  //     if (this.setSampleData) data['isSample'] = true;
  //     if (collectionName == 'users' || collectionName === 'systemReport') {
  //       this.collectionPath = collectionName;
  //       this.activityLogPath = 'logHistory';
  //     }
  //     else {

  //       const AID = localStorage.getItem('AID');
  //       this.collectionPath = 'accounts/' + AID + '/' + collectionName;
  //       this.activityLogPath = 'accounts/' + AID + '/logHistory';

  //     }
  //     // get a reference to the required collection     
  //     // const dbCollection = collection(this.db, collectionName);
  //     //for the system reports sample mode is both
  //     if (data['type'] === 'system' && collectionName === 'systemReport') {
  //       data['isSampleMode'] = 'both';
  //     }
  //     else {
  //       data['isSampleMode'] = this.isSampleMode.value.isSampleMode;
  //     }
  //     const dbCollection = collection(this.db, this.collectionPath);
  //     // add the document to the collection
  //     console.log("addDoc data docclecction", data);

  //     const docRef = await addDoc(dbCollection, data);
  //     console.log("docRef", docRef);
  //     // add doc update activity log
  //     // const activitLogCollection = collection(this.db, 'logHistory');
  //     const activitLogCollection = collection(this.db, this.activityLogPath);
  //     const activityObjData: any = activityObj;
  //     console.log('activityObjactivityObj', activityObj, docRef.id);
  //     activityObjData['documentId'] = docRef.id;
  //     //for the system reports sample mode is both
  //     if (activityObjData['type'] === 'system' && collectionName === 'systemReport') {
  //       activityObjData['isSampleMode'] = 'both';
  //     }
  //     else {
  //       activityObjData['isSampleMode'] = this.isSampleMode.value.isSampleMode;
  //     }
  //     const activityData = this.createActivityLogObj(activityObjData);
  //     console.log("activityData", activityData);
  //     const update = await addDoc(activitLogCollection, activityData);
  //     return docRef;
  //   } catch (e) {
  //     console.log('Error adding document to collection', e);
  //     // throw new Error('Error adding document to collection');
  //     throw e;

  //   }
  // }
  //   async addDocumentNew(
  //   collectionName: string,
  //   data: any,
  //   activityObj: { module: string; page: string; action: string; title: string }
  // ) {
  //   try {
  //     console.log("activityObj:", activityObj);
  //     console.log("data in backend service:", data);

  //     // Set sample data flag
  //     this.setSampleData = true;
  //     if (this.setSampleData) data['isSample'] = true;

  //     // Set Firestore paths
  //     const AID = localStorage.getItem('AID');
  //     if (!AID && collectionName !== 'users' && collectionName !== 'systemReport') {
  //       throw new Error('AID not found in localStorage');
  //     }

  //     if (collectionName === 'users' || collectionName === 'systemReport') {
  //       this.collectionPath = collectionName;
  //       this.activityLogPath = 'logHistory';
  //     } else {
  //       this.collectionPath = `accounts/${AID}/${collectionName}`;
  //       this.activityLogPath = `accounts/${AID}/logHistory`;
  //     }

  //     // Set isSampleMode field
  //     if (data['type'] === 'system' && collectionName === 'systemReport') {
  //       data['isSampleMode'] = 'both';
  //     } else {
  //       data['isSampleMode'] = this.isSampleMode?.value?.isSampleMode ?? false;
  //     }

  //     const dbCollection = collection(this.db, this.collectionPath);

  //     console.log("Adding document to:", this.collectionPath);
  //     console.log("Final data:", data);

  //     const docRef = await addDoc(dbCollection, data);
  //     console.log("Document created with ID:", docRef.id);

  //     // Add activity log
  //     const activitLogCollection = collection(this.db, this.activityLogPath);
  //     const activityObjData: any = { ...activityObj, documentId: docRef.id };

  //     if (activityObjData['type'] === 'system' && collectionName === 'systemReport') {
  //       activityObjData['isSampleMode'] = 'both';
  //     } else {
  //       activityObjData['isSampleMode'] = this.isSampleMode?.value?.isSampleMode ?? false;
  //     }

  //     const activityData = this.createActivityLogObj(activityObjData);
  //     console.log("Activity log data:", activityData);

  //     await addDoc(activitLogCollection, activityData);

  //     return docRef;
  //   } catch (e) {
  //     console.error('🔥 Error adding document to Firestore:', e); // Log real error
  //     throw e; // Don't mask the original error
  //   }
  // }
  // 🔥 Remove undefined recursively (Firestore safe)
  private removeUndefinedFields(obj: any): any {

    // ✅ KEEP Date objects
    if (obj instanceof Date) {
      return obj;
    }

    // ✅ KEEP Firestore Timestamp
    if (obj?.toDate) {
      return obj;
    }

    if (Array.isArray(obj)) {
      return obj
        .map(item => this.removeUndefinedFields(item))
        .filter(item => item !== undefined);
    }

    if (obj !== null && typeof obj === 'object') {
      const cleaned: any = {};

      Object.keys(obj).forEach(key => {
        const value = this.removeUndefinedFields(obj[key]);
        if (value !== undefined) {
          cleaned[key] = value;
        }
      });

      return Object.keys(cleaned).length ? cleaned : undefined;
    }

    return obj === undefined ? undefined : obj;
  }
  async addDocumentNew(
    collectionName: string,
    data: any,
    activityObj: { module: string; page: string; action: string; title: string }
  ) {
    try {
      console.log("activityObj:", activityObj);
      console.log("data in backend service:", data);

      // Set sample data flag
      this.setSampleData = true;
      if (this.setSampleData) data['isSample'] = true;

      // Set Firestore paths
      const AID = localStorage.getItem('AID');
      if (!AID && collectionName !== 'users' && collectionName !== 'systemReport') {
        throw new Error('AID not found in localStorage');
      }

      if (collectionName === 'users' || collectionName === 'systemReport') {
        this.collectionPath = collectionName;
        this.activityLogPath = 'logHistory';
      } else {
        this.collectionPath = `accounts/${AID}/${collectionName}`;
        this.activityLogPath = `accounts/${AID}/logHistory`;
      }

      // Set isSampleMode field
      if (data['type'] === 'system' && collectionName === 'systemReport') {
        data['isSampleMode'] = 'both';
      } else {
        data['isSampleMode'] = this.isSampleMode?.value?.isSampleMode ?? false;
      }

      const dbCollection = collection(this.db, this.collectionPath);

      console.log("Adding document to:", this.collectionPath);

      // ✅ SANITIZE INVALID DATE FIELDS BEFORE SAVE
      const sanitizeDates = (obj: any) => {
        Object.keys(obj).forEach(key => {
          const value = obj[key];

          // If it's a Date object
          if (value instanceof Date) {
            if (isNaN(value.getTime())) {
              console.error(`❌ Invalid Date detected in field: ${key}`);
              delete obj[key]; // Remove invalid date
            }
          }

          // If it's a nested object (like parts array etc.)
          if (value && typeof value === 'object' && !Array.isArray(value)) {
            sanitizeDates(value);
          }

          // If it's an array
          if (Array.isArray(value)) {
            value.forEach((item) => {
              if (typeof item === 'object') {
                sanitizeDates(item);
              }
            });
          }
        });
      };

      sanitizeDates(data);
      // 🔥 REMOVE UNDEFINED VALUES (NEW LINE)
      data = this.removeUndefinedFields(data);
      console.log("Final sanitized data:", data);

      const docRef = await addDoc(dbCollection, data);
      console.log("Document created with ID:", docRef.id);

      // Add activity log
      const activitLogCollection = collection(this.db, this.activityLogPath);
      const activityObjData: any = { ...activityObj, documentId: docRef.id };

      if (activityObjData['type'] === 'system' && collectionName === 'systemReport') {
        activityObjData['isSampleMode'] = 'both';
      } else {
        activityObjData['isSampleMode'] = this.isSampleMode?.value?.isSampleMode ?? false;
      }

      const activityData = this.createActivityLogObj(activityObjData);
      console.log("Activity log data:", activityData);

      await addDoc(activitLogCollection, activityData);

      return docRef;
    } catch (e) {
      console.error('🔥 Error adding document to Firestore:', e);
      throw e;
    }
  }



  // async addDocumentNewForDocument(
  //   collectionName: string,
  //   data: any,
  //   activityObj: { module: string; page: string; action: string; title: string }
  // ) {
  //   try {
  //     //set sample data flag
  //     this.setSampleData = true;
  //     if (this.setSampleData) data['isSample'] = true;
  //     // get a reference to the required collection

  //     const dbCollection = collection(this.db, collectionName);
  //     // add the document to the collection
  //     const docRef = await addDoc(dbCollection, data);
  //     // add doc update activity log
  //     const activitLogCollection = collection(this.db, 'logHistory');
  //     const activityObjData: any = activityObj;
  //     console.log('activityObjactivityObj', activityObj, docRef.id);
  //     activityObjData['documentId'] = docRef.id;
  //     const activityData = this.createActivityLogObjForDocument(activityObjData);
  //     const update = await addDoc(activitLogCollection, activityData);
  //     return docRef;
  //   } catch (e) {
  //     console.log('Error adding document to collection', e);
  //     throw new Error('Error adding document to collection');
  //   }
  // }

  //update document in a collection
  /**
   * Updates a document in a collection
   * @param collectionName - The name of the collection
   * @param documentId - The id of the document
   * @param data - The data to be updated
   * @returns Promise of document
   * */
  async updateDocumentNew(
    collectionName: string,
    documentId: string,
    data: any,
    activityObj: any,
    activityCompareData: any = null
  ) {
    console.log("activityObj", activityObj);
    console.log("activityCompareData", activityCompareData);
    console.log("data in update function", data);
    console.log("documentId in update function", documentId);

    try {
      if (collectionName == 'users' || collectionName == 'systemReport') {
        this.collectionPath = collectionName;
        this.activityLogPath = 'logHistory';
      }
      // else {
      //   const AID = localStorage.getItem('AID');
      //   this.collectionPath = 'accounts/' + AID + '/' + collectionName;
      //   this.activityLogPath = 'accounts/' + AID + '/logHistory';
      // }
      else {
        const AID = localStorage.getItem('AID');
        this.collectionPath = `accounts/${AID}/${collectionName}`;
        this.activityLogPath = `accounts/${AID}/logHistory`;
      }
      console.log("this.collectionPath", this.collectionPath);
      //for the system reports sample mode is both
      if (data['type'] === 'system' && collectionName === 'systemReport') {
        data['isSampleMode'] = 'both';
      }
      else {
        data['isSampleMode'] = this.isSampleMode.value.isSampleMode;
      }
      const docRef1 = doc(this.db, this.collectionPath, documentId);
      const docSnap = await getDoc(docRef1);//getting snap data for activity log data
      const docRef2 = doc(this.db, this.collectionPath, documentId);
      // 🔥 REMOVE UNDEFINED BEFORE UPDATE
      data = this.removeUndefinedFields(data);
      await setDoc(docRef2, data, { merge: true });
      const updatedSnap = await getDoc(docRef2);///getting snap data for activity log data
      //for the system reports sample mode is both
      if (activityObj['type'] === 'system' && collectionName === 'systemReport') {
        activityObj['isSampleMode'] = 'both';
      }
      else {
        activityObj['isSampleMode'] = this.isSampleMode.value.isSampleMode;
      }
      activityObj['id'] = data.id ?? null;
      // const activitLogCollection = collection(this.db, 'logHistory');
      const activitLogCollection = collection(this.db, this.activityLogPath);
      // const activityData = await this.updateActivityLogObj(
      //   docSnap.data(),
      //   updatedSnap.data(),
      //   activityObj
      // );
      if (Array.isArray(activityCompareData?.newactivityObjData) && activityCompareData !== null) {
        for (let i = 0; i < activityCompareData.newactivityObjData.length; i++) {
          console.log("inside is Array Condition", i);
          activityObj['itemName'] = activityCompareData?.currentactivityObjData[i]?.itemName;
          const activityData = await this.updateActivityLogObj(
            activityCompareData?.currentactivityObjData[i],
            activityCompareData?.newactivityObjData[i],
            activityObj
          );
          console.log("activityLogPath", this.activityLogPath);
          console.log("activityData", activityData);
          const update = await addDoc(activitLogCollection, activityData);
          console.log("update", update);
        }
        return docRef2;
      } else {
        console.log("inside is else Condition");
        const activityData = await this.updateActivityLogObj(
          activityCompareData?.currentactivityObjData ?? docSnap.data(),
          activityCompareData?.newactivityObjData ?? updatedSnap.data(),
          activityObj
        );
        console.log("activityLogPath", this.activityLogPath);
        console.log("activityData", activityData);
        // const update = addDoc(activitLogCollection, activityData);
        // console.log("update", update);
        const update = await addDoc(activitLogCollection, activityData);
        console.log("update", update);
        return docRef2;
      }
    } catch (e) {
      console.log('Error adding document to collection', e);
      throw new Error('Error adding document to collection');
    }
  }


  async updateCategories(data: any) {
    console.log("updateCategories", data);
    try {
      const AID = localStorage.getItem('AID');
      const collectionPath = `accounts/${AID}/employeeMaster`;

      console.log("Collection Path:", collectionPath);

      // Loop through the data array and update each document
      const updatePromises = data.map(async (item: { id: string; }) => {
        const docRef = doc(this.db, collectionPath, item.id); // Assuming each item has a unique 'id'
        await setDoc(docRef, item); // Update the document with the new data
      });

      // Wait for all updates to complete
      await Promise.all(updatePromises);
      console.log('All documents updated successfully!');
    } catch (error) {
      console.error('Error updating documents:', error);
    }
  }






  async updateDocumentNewForDocument(
    collectionName: string,
    documentId: string,
    data: any,
    activityObj: any
  ) {
    try {
      const docRef1 = doc(this.db, collectionName, documentId);
      const docSnap = await getDoc(docRef1);
      // const dbCollection = collection(this.db, collectionName);
      const docRef2 = doc(this.db, collectionName, documentId);
      await setDoc(docRef2, data);
      const updatedSnap = await getDoc(docRef2);
      const activitLogCollection = collection(this.db, 'logHistory');
      const activityData = await this.updateActivityLogObjForDocument(
        docSnap.data(),
        updatedSnap.data(),
        activityObj
      );
      const update = addDoc(activitLogCollection, activityData);
      return docRef2;
    } catch (e) {
      console.log('Error adding document to collection', e);
      throw new Error('Error adding document to collection');
    }
  }

  // prepare activityLog while adding record
  /**
   * Prepapre activityLog object
   * @param activityObj - The object of data for activityLog
   * @returns activityLog object
   * */
  updateActivityLogObj(oldData: any, newData: any, data: any) {
    // ✅ FIRESTORE SAFE SANITIZATION (NO LOGIC CHANGE)
    oldData = JSON.parse(JSON.stringify(oldData || {}))
    newData = JSON.parse(JSON.stringify(newData));
    console.log("old Data", oldData);
    console.log("new Data", newData);

    const differences: any = {};
    const detailObj: any = [];
    for (const key in oldData) {
      if (newData[key] && newData[key].toDate instanceof Function) {
        if (oldData[key] && oldData[key].seconds !== newData[key].seconds) {
          detailObj.push({
            fieldName: key,
            oldValue: oldData[key] ? oldData[key] : null,
            newValue: newData[key] ? newData[key] : null,
          });
          differences[key] = {
            old: oldData[key] ? oldData[key] : null,
            new: newData[key] ? newData[key] : null,
          };
        }
      }
      else if (key === 'isSample') {
        console.log('do nothing');
      }
      else if (oldData[key] !== null && oldData[key] !== newData[key]) {
        // else if (oldData[key] !== newData[key]) {
        detailObj.push({
          fieldName: key,
          oldValue: oldData[key] ? oldData[key] : null,
          newValue: newData[key] ? newData[key] : null,
        });
        differences[key] = {
          old: oldData[key] ? oldData[key] : null,
          new: newData[key] ? newData[key] : null,
        };
      }
    }
    return {
      documentId: data.documentId ? data.documentId : null,
      module: data.module,
      page: data.page,
      action: data.action,
      serviceName: data?.itemName ?? null,
      isSampleMode: this.isSampleMode.value.isSampleMode,
      userId: this.authService.userSubject.getValue()?.uid,
      timestamp: new Date(),
      details: detailObj,
      description: this.getUpdatedHTML(differences, data.title),
    };
  }

  updateActivityLogObjForDocument(oldData: any, newData: any, data: any) {
    const differences: any = {};
    const detailObj: any = [];
    for (const key in oldData) {
      if (newData[key] && newData[key].toDate instanceof Function) {
        if (oldData[key] && oldData[key].seconds !== newData[key].seconds) {
          detailObj.push({
            fieldName: key,
            oldValue: oldData[key] ? oldData[key] : null,
            newValue: newData[key] ? newData[key] : null,
          });
          differences[key] = {
            old: oldData[key] ? oldData[key] : null,
            new: newData[key] ? newData[key] : null,
          };
        }
      } else if (key === 'isSample') {
        console.log('do nothing');
      } else if (oldData[key] !== null && oldData[key] !== newData[key]) {
        // else if (oldData[key] !== newData[key]) {
        detailObj.push({
          fieldName: key,
          oldValue: oldData[key] ? oldData[key] : null,
          newValue: newData[key] ? newData[key] : null,
        });
        differences[key] = {
          old: oldData[key] ? oldData[key] : null,
          new: newData[key] ? newData[key] : null,
        };
      }
      else if (oldData[key] === null && newData[key] !== null) {
        // New condition to handle oldData[key] being null and newData[key] having a value
        detailObj.push({
          fieldName: key,
          oldValue: oldData[key] ? oldData[key] : null,
          newValue: newData[key] ? newData[key] : null,
        });
        differences[key] = {
          old: oldData[key] ? oldData[key] : null,
          new: newData[key] ? newData[key] : null,
        };
      }
    }
    return {
      documentId: data.documentId,
      module: data.module,
      page: data.page,
      action: data.action,
      userId: this.authService.userSubject.getValue()?.uid,
      timestamp: new Date(),
      details: detailObj,
      description: this.getUpdatedHTMLForDocument(differences, data.title),
    };
  }

  getUpdatedHTML(html: any, title: string) {
    const newDiv1: any = document.createElement('div');
    newDiv1.innerHTML = `<span class="text-red">'${title}'</span> record updated.</br>`;
    const newDiv: any = document.createElement('div');
    for (const key in html) {
      const title = document.createElement('p');
      title.innerHTML = `<span class="text-red">'${key}'</span> changed from '${html[key].old}' to <span class="text-red">'${html[key].new}'</span></br>`;
      newDiv.appendChild(title);
    }
    newDiv1.appendChild(newDiv);
    return newDiv1.outerHTML;
  }

  getUpdatedHTMLForDocument(html: any, title: string) {
    const newDiv1: any = document.createElement('div');
    newDiv1.innerHTML = `<span class="text-red">'${title}'</span></br>`;
    const newDiv: any = document.createElement('div');
    for (const key in html) {
      const title = document.createElement('p');
      title.innerHTML = `<span class="text-red">'${key}'</span> changed from '${html[key].old}' to <span class="text-red">'${html[key].new}'</span></br>`;
      newDiv.appendChild(title);
    }
    newDiv1.appendChild(newDiv);
    return newDiv1.outerHTML;
  }

  // create activityLog while adding record
  /**
   * Prepapre activityLog object
   * @param activityObj - The object of data for activityLog
   * @returns activityLog object
   * */
  createActivityLogObj(activityObj: any) {
    return {
      module: activityObj.module,
      page: activityObj.page,
      action: activityObj.action,
      isSampleMode: this.isSampleMode.value.isSampleMode,
      userId: this.authService.userSubject.getValue()?.uid,
      timestamp: new Date(),
      documentId: activityObj.documentId,
      description: `<div><span class="text-red">'${activityObj.title}'<span> record created.</div>`,
    };
  }

  createActivityLogObjForDocument(activityObj: any) {
    return {
      module: activityObj.module,
      page: activityObj.page,
      action: activityObj.action,
      userId: this.authService.userSubject.getValue()?.uid,
      timestamp: new Date(),
      documentId: activityObj.documentId,
      description: `<div><span class="text-red">'${activityObj.title}'<span></div>`,
    };
  }

  //delete a document from a collection
  /**
   * Deletes a document from a collection
   * @param collectionName - The name of the collection
   * @param documentId - The id of the document
   * @returns Promise of document
   * */
  async deleteDocumentNew(
    collectionName: string,
    documentId: string,
    activityObj: {
      module: string;
      page: string;
      action: string;
      title: string;
      documentId: string;
    },
    foreignKey?: { id: string; collection: Array<string>; compareKey: string }
  ) {
    try {
      if (foreignKey) {
        // Check foreign key constraint
        const foreignKeyCheck: any = await this.checkForeignKeyConstraint(
          foreignKey
        );
        if (!foreignKeyCheck) {
          throw new Error('You cannot delete. It is already in use.');
        }
      }
      if (collectionName === 'users') {
        this.collectionPath = collectionName;
        this.activityLogPath = 'logHistory';
      }
      else {
        const AID = localStorage.getItem('AID');
        this.collectionPath = 'accounts/' + AID + '/' + collectionName;
        this.activityLogPath = 'accounts/' + AID + '/logHistory';
      }
      // get the document from the collection
      // const docRef = doc(this.db, collectionName, documentId);
      const docRef = doc(this.db, this.collectionPath, documentId);
      // delete the document
      await deleteDoc(docRef);
      // const activitLogCollection = collection(this.db, 'logHistory');
      const activitLogCollection = collection(this.db, this.activityLogPath);
      const activityData = this.deleteActivityLogObj(activityObj);
      const deleteRecord = await addDoc(activitLogCollection, activityData);
      return;
    } catch (error: any) {
      console.log('Error deleting document', error);
      throw new Error(`${error.message}` || 'Error deleting document');
    }
  }

  // add activityLog record while deleting record
  /**
   * Prepapre activityLog object
   * @param activityObj - The object of data for activityLog
   * @returns activityLog object
   * */
  deleteActivityLogObj(activityObj: any) {
    return {
      documentId: activityObj.documentId,
      module: activityObj.module,
      page: activityObj.page,
      action: activityObj.action,
      userId: this.authService.userSubject.getValue()?.uid,
      timestamp: new Date(),
      description: `<div><span class="text-red">'${activityObj.title}'<span> record deleted.</div>`,
    };
  }

  async checkForeignKeyConstraint(foreignKey: {
    id: string;
    collection: Array<string>;
    compareKey: string;
  }) {
    try {
      console.log("foreignKey", foreignKey);
      const promises = foreignKey.collection.map(async element => {
        const itemsCollection = collection(this.db, element);
        const itemsQuery = query(
          itemsCollection,
          where(foreignKey.compareKey, '==', foreignKey.id)
        );
        const itemsSnapshot = await getDocs(itemsQuery);
        return itemsSnapshot.size === 0;
      });

      const results = await Promise.all(promises);

      // If any result is false, the foreign key constraint is violated
      return results.every((result: any) => result === true);
      // let itemsSnapshot: QuerySnapshot<DocumentData>;
      // console.log('itemsSnapshot', foreignKey);
      // foreignKey.collection.forEach(async element => {
      //   const itemsCollection = collection(this.db, element);
      //   const itemsQuery = query(
      //     itemsCollection,
      //     where(foreignKey.compareKey, '==', foreignKey.id)
      //   );
      //   itemsSnapshot = await getDocs(itemsQuery);
      //   return itemsSnapshot.size === 0;
      // });
    } catch (error) {
      console.log('Error checking foreign key constraint', error);
      throw new Error('Error while checking foreign key constraint');
    }
  }

  async updateMultiple(
    collection: string,
    compareKey: string,
    idArray: Array<string>
  ) {
    try {
      idArray.forEach(async (element: any) => {
        const docRef2 = doc(this.db, collection, element);
        await updateDoc(docRef2, { documentId: compareKey });
        const updatedSnap = await getDoc(docRef2);
      });
    } catch (error) {
      console.log('Error checking foreign key constraint', error);
      throw new Error('Error while checking foreign key constraint');
    }
  }


  //update document in a collection
  /**
   * Updates a document in a collection
   * @param collectionName - The name of the collection
   * @param documentId - The id of the document
   * @param data - The data to be updated
   * @returns Promise of document
   * */
  async updateSpecificKeyDocument(
    collectionName: string,
    documentId: string,
    data: any,
    activityObj: any = null,
  ) {
    try {
      console.log("collectionName", collectionName);
      console.log("documentId", documentId);
      console.log("data", data);
      console.log("activityObj", activityObj);
      const AID = localStorage.getItem('AID');
      this.collectionPath = 'accounts/' + AID + '/' + collectionName;
      this.activityLogPath = 'accounts/' + AID + '/logHistory';
      const docRef1 = doc(this.db, this.collectionPath, documentId);
      await updateDoc(docRef1, data);

      // const docSnap = await getDoc(docRef1);
      // const docRef2 = doc(this.db, this.collectionPath, documentId);
      // const updatedSnap = await getDoc(docRef2);
      // const activitLogCollection = collection(this.db, this.activityLogPath);
      // if(docSnap?.data() && updatedSnap?.data())
      // {
      //   const activityData = await this.updateActivityLogObj(
      //     docSnap.data(),
      //     updatedSnap.data(),
      //     activityObj
      //   );
      //   console.log('Activity Data:', activityData);
      //   const update = addDoc(activitLogCollection, activityData);
      // }
      return;
    } catch (e) {
      console.log('Error adding document to collection', e);
      throw new Error('Error adding document to collection');
    }
  }


  // async updateSpecificKeyDocuments(
  //   collectionName: string,
  //   documentId: string,
  //   data: any,
  //   activityObj: any
  // ) {
  //   try {
  //     console.log("Collection Name:", collectionName);
  //     console.log("Document ID:", documentId);
  //     console.log("Data to update:", data);
  //     console.log("Activity Object:", activityObj);

  //     if (!data || typeof data.totalRunning !== "number") {
  //       throw new Error("Invalid data or totalRunning is not a valid number.");
  //     }

  //     const AID = localStorage.getItem("AID");
  //     this.collectionPath = `accounts/${AID}/${collectionName}`;
  //     const docRef1 = doc(this.db, this.collectionPath, documentId);
  //     const docSnapshot = await getDoc(docRef1);
  //     if (docSnapshot.exists()) {
  //       console.log("Document Data:", docSnapshot.data());
  //     } else {
  //       console.log("No such document exists!");
  //     }
  //     // Update specific field
  //     await updateDoc(docRef1, { totalRunning: data.totalRunning });

  //     console.log(`Successfully updated document ${documentId} in ${collectionName}`);
  //   } catch (error) {
  //     console.error("Error updating document:", error);
  //     throw new Error("Error updating document");
  //   }
  // }




  //   async getRoleBasedAuthData(userId: string, module: string, page: string) {
  //   // try {
  //   // const dbUserRoleAssociation = collection(this.db, 'userRoleAssociation');
  //   // const q1 = query(dbUserRoleAssociation, where('userId', '==', userId));
  //   // const querySnapshotUserRoleAssociation = await getDocs(q1);
  //   // if (querySnapshotUserRoleAssociation.empty) return false;
  //   // else {
  //   //   console.log(querySnapshotUserRoleAssociation.docs);
  //   //   const roleIdValues = querySnapshotUserRoleAssociation.docs.map(
  //   //     (item: any) => item.data().roleId
  //   //   );
  //   //   // console.log(roleIdValues);
  //   //   // const query1: any = [
  //   //   //   where('roleId', 'in', roleIdValues),
  //   //   //   where('module', '==', 'master'),
  //   //   //   where('page', '==', 'employee'),
  //   //   // ];

  //   //   const dbCollectionRoleBasedAuth = collection(
  //   //     this.db,
  //   //     'rolesBasedAuthorization'
  //   //   );

  //   //   const q2 = query(
  //   //     dbCollectionRoleBasedAuth,
  //   //     where('roleId', 'in', roleIdValues),
  //   //     where('module', '==', module),
  //   //     where('page', 'in', [page, ''])
  //   //   );

  //   //   const querySnapshotRoleBasedAuth = await getDocs(q2);
  //   //   console.log(querySnapshotRoleBasedAuth.docs);
  //   //   if (querySnapshotRoleBasedAuth.empty) return false;
  //   //   else {
  //   //     // return querySnapshot2.docs.map((x:any) => x.data());
  //   //     let cumulativeLogicalOr, lastElement;
  //   const roleBasedAuthData = [{ all: true, canAdd: true, canDelete: true, canEdit: true, canExport: true, canPrint: true, canShare: true, canView: true, module: true }];

  //   //     //All
  //   // const All = querySnapshotRoleBasedAuth.docs.map(
  //   //   (item: any) => item.data().all
  //   // );
  //   // cumulativeLogicalOr = (
  //   //   cOR => (value: any) =>
  //   //     (cOR ||= value)
  //   // )(false);
  //   // const canAll = All.map(cumulativeLogicalOr);
  //   // lastElement = canAll[canAll.length - 1];
  //   // roleBasedAuthData.push({ all: lastElement });

  //   // const View = querySnapshotRoleBasedAuth.docs.map(
  //   //   (item: any) => item.data().canView
  //   // );
  //   // // console.log(canExport);
  //   // cumulativeLogicalOr = (
  //   //   cOR => (value: any) =>
  //   //     (cOR ||= value)
  //   // )(false);
  //   // const canView = View.map(cumulativeLogicalOr);
  //   // lastElement = canView[canView.length - 1];
  //   // roleBasedAuthData.push({ canView: lastElement });

  //   // //Add
  //   // const Add = querySnapshotRoleBasedAuth.docs.map(
  //   //   (item: any) => item.data().canAdd
  //   // );
  //   // cumulativeLogicalOr = (
  //   //   cOR => (value: any) =>
  //   //     (cOR ||= value)
  //   // )(false);
  //   // const canAdd = Add.map(cumulativeLogicalOr);
  //   // lastElement = canAdd[canAdd.length - 1];
  //   // roleBasedAuthData.push({ canAdd: lastElement });

  //   // //Delete
  //   // const Delete = querySnapshotRoleBasedAuth.docs.map(
  //   //   (item: any) => item.data().canDelete
  //   // );
  //   // //  console.log(Delete);
  //   // cumulativeLogicalOr = (
  //   //   cOR => (value: any) =>
  //   //     (cOR ||= value)
  //   // )(false);
  //   // const canDelete = Delete.map(cumulativeLogicalOr);
  //   // lastElement = canDelete[canDelete.length - 1];
  //   // roleBasedAuthData.push({ canDelete: lastElement });

  //   // //Edit
  //   // const Edit = querySnapshotRoleBasedAuth.docs.map(
  //   //   (item: any) => item.data().canEdit
  //   // );
  //   // // console.log(Edit);
  //   // cumulativeLogicalOr = (
  //   //   cOR => (value: any) =>
  //   //     (cOR ||= value)
  //   // )(false);
  //   // const canEdit = Edit.map(cumulativeLogicalOr);
  //   // lastElement = canEdit[canEdit.length - 1];
  //   // roleBasedAuthData.push({ canEdit: lastElement });

  //   // //Print
  //   // const Print = querySnapshotRoleBasedAuth.docs.map(
  //   //   (item: any) => item.data().canPrint
  //   // );
  //   // // console.log(Print);
  //   // cumulativeLogicalOr = (
  //   //   cOR => (value: any) =>
  //   //     (cOR ||= value)
  //   // )(false);
  //   // const canPrint = Print.map(cumulativeLogicalOr);
  //   // lastElement = canPrint[canPrint.length - 1];
  //   // roleBasedAuthData.push({ canPrint: lastElement });

  //   // //Export
  //   // const Export = querySnapshotRoleBasedAuth.docs.map(
  //   //   (item: any) => item.data().canExport
  //   // );
  //   // // console.log(canExport);
  //   // cumulativeLogicalOr = (
  //   //   cOR => (value: any) =>
  //   //     (cOR ||= value)
  //   // )(false);
  //   // const canExport = Export.map(cumulativeLogicalOr);
  //   // lastElement = canExport[canExport.length - 1];
  //   // roleBasedAuthData.push({ canExport: lastElement });
  //   // // console.log(roleBasedAuthData);

  //   return roleBasedAuthData;
  //   // }
  //   //   }
  //   //   // return true;
  //   // } catch (error) {
  //   //   console.log('Error', error);
  //   //   throw new Error('Error while fetching data');
  //   // }
  // }
  //getRoleBase Auth for each page 
  async getRoleBasedAuthData(
    userId: string,
    module: string,
    page: string,
  ) {
    try {
      const AID = localStorage.getItem('AID');
      const roleBasedAuthData: any = [];
      const accountUserId = localStorage.getItem('AccountuserID');
      const loginType = accountUserId === userId ? "Owner" : "User";
      console.log("loginType", loginType);
      console.log("userId", userId);
      console.log("module", module);
      console.log("page", page);
      if (loginType != "Owner") {
        const dbUserRoleAssociation = collection(this.db, 'accounts/' + AID + '/roleUserAssociation');
        const q1 = query(dbUserRoleAssociation, where('userId', '==', userId));
        const querySnapshotUserRoleAssociation = await getDocs(q1);
        if (querySnapshotUserRoleAssociation.empty) return false;
        else {
          // console.log(querySnapshotUserRoleAssociation.docs);
          const roleIdValues = querySnapshotUserRoleAssociation.docs.map(
            (item: any) => item.data().roleId

          );
          console.log("roleIdValues", roleIdValues);
          // const query1: any = [
          //   where('roleId', 'in', roleIdValues),
          //   where('module', '==', 'master'),
          //   where('page', '==', 'employee'),
          // ];

          const dbCollectionRoleBasedAuth = collection(this.db, 'accounts/' + AID + '/rolesBasedAuthorization');

          let q2;
          if (page) {
            q2 = query(
              dbCollectionRoleBasedAuth,
              where('roleId', 'in', roleIdValues),
              where('featureName', '==', module),
              where('page', 'in', [page, ''])
            );
          } else {
            q2 = query(
              dbCollectionRoleBasedAuth,
              where('roleId', 'in', roleIdValues),
              where('featureName', '==', module),
            );
          }
          const querySnapshotRoleBasedAuth = await getDocs(q2);
          console.log("querySnapshotRoleBasedAuth.docs", querySnapshotRoleBasedAuth.docs)
          if (querySnapshotRoleBasedAuth.empty) return false;
          else {
            // return querySnapshot2.docs.map((x:any) => x.data()); 
            let cumulativeLogicalOr, lastElement, lastAllElement, lastAddElement,
              lastViewElement, lastEditElement, lastDeleteElement, lastPrintElement, lastExportElement
              , lastShareElement, lastUploadElement



            //All      
            const All = querySnapshotRoleBasedAuth.docs.map(
              (item: any) => item.data().all
            );
            cumulativeLogicalOr = (cOR => (value: any) => cOR ||= value)(false);
            const canAll = All.map(cumulativeLogicalOr);
            lastAllElement = canAll[canAll.length - 1];
            // roleBasedAuthData.push({'all':lastElement});  


            const View = querySnapshotRoleBasedAuth.docs.map(
              (item: any) => item.data().canView
            );
            // console.log(canExport);            	
            cumulativeLogicalOr = (cOR => (value: any) => cOR ||= value)(false);
            const canView = View.map(cumulativeLogicalOr);
            lastViewElement = canView[canView.length - 1];
            //roleBasedAuthData.push({'canView':lastElement});

            //Add      
            const Add = querySnapshotRoleBasedAuth.docs.map(
              (item: any) => item.data().canAdd
            );
            cumulativeLogicalOr = (cOR => (value: any) => cOR ||= value)(false);
            const canAdd = Add.map(cumulativeLogicalOr);
            lastAddElement = canAdd[canAdd.length - 1];
            //  roleBasedAuthData.push({'canAdd':lastElement});

            //Delete   
            const Delete = querySnapshotRoleBasedAuth.docs.map(
              (item: any) => item.data().canDelete
            );
            //  console.log(Delete);            	
            cumulativeLogicalOr = (cOR => (value: any) => cOR ||= value)(false);
            const canDelete = Delete.map(cumulativeLogicalOr);
            lastDeleteElement = canDelete[canDelete.length - 1];
            //  roleBasedAuthData.push({'canDelete':lastElement});  

            //Edit
            const Edit = querySnapshotRoleBasedAuth.docs.map(
              (item: any) => item.data().canEdit
            );
            // console.log(Edit);            	
            cumulativeLogicalOr = (cOR => (value: any) => cOR ||= value)(false);
            const canEdit = Edit.map(cumulativeLogicalOr);
            lastEditElement = canEdit[canEdit.length - 1];
            //roleBasedAuthData.push({'canEdit':lastElement}); 


            //Print
            const Print = querySnapshotRoleBasedAuth.docs.map(
              (item: any) => item.data().canPrint
            );
            // console.log(Print);            	
            cumulativeLogicalOr = (cOR => (value: any) => cOR ||= value)(false);
            const canPrint = Print.map(cumulativeLogicalOr);
            lastPrintElement = canPrint[canPrint.length - 1];
            //  roleBasedAuthData.push({'canPrint':lastElement}); 


            //Export
            const Export = querySnapshotRoleBasedAuth.docs.map(
              (item: any) => item.data().canExport
            );
            // console.log(canExport);            	
            cumulativeLogicalOr = (cOR => (value: any) => cOR ||= value)(false);
            const canExport = Export.map(cumulativeLogicalOr);
            lastExportElement = canExport[canExport.length - 1];

            //share
            const Share = querySnapshotRoleBasedAuth.docs.map(
              (item: any) => item.data().canShare
            );
            cumulativeLogicalOr = (cOR => (value: any) => cOR ||= value)(false);
            const canShare = Share.map(cumulativeLogicalOr);
            lastShareElement = canShare[canShare.length - 1];

            //upload
            const Upload = querySnapshotRoleBasedAuth.docs.map(
              (item: any) => item.data().canUpload
            );
            cumulativeLogicalOr = (cOR => (value: any) => cOR ||= value)(false);
            const canUpload = Upload.map(cumulativeLogicalOr);
            lastUploadElement = canUpload[canUpload.length - 1];

            //  roleBasedAuthData.push({'canExport':lastElement}); 
            roleBasedAuthData.push({
              all: lastAllElement,
              canAdd: lastAddElement,
              canEdit: lastEditElement,
              canView: lastViewElement,
              canDelete: lastDeleteElement,
              canPrint: lastPrintElement,
              canExport: lastExportElement,
              canShare: lastShareElement,
              canUpload: lastUploadElement

            })
          }

        }

      }
      else {
        roleBasedAuthData.push({
          all: true,
          canAdd: true,
          canEdit: true,
          canView: true,
          canDelete: true,
          canPrint: true,
          canExport: true,
          canShare: true,
          canUpload: true

        })

      }
      return roleBasedAuthData;



      // return true;
    } catch (error) {
      console.log('Error', error);
      throw new Error('Error while fetching data');

    }
  }



  async getPopulateDocument(collectionName: string): Promise<any | null> {
    try {
      const AID = localStorage.getItem('AID');
      this.collectionPath = 'accounts/' + AID + '/' + collectionName;
      // const dbCollection = collection(this.db, collectionName);
      const dbCollection = collection(this.db, this.collectionPath);
      const data: any = await getDocs(dbCollection);
      const issueEntries: any = data.docs.map((doc: any) => ({
        id: doc.id,
        data: doc.data(),
      }));

      const observables = issueEntries.map((issueEntry: any) => {
        const issueId = issueEntry.data.issueId;
        // const docRef = doc(this.db, 'vehicleIssueEntry', issueId);
        const collectionPath = 'accounts/' + AID + '/' + 'vehicleIssueEntry';
        const docRef = doc(this.db, collectionPath, issueId);
        return getDoc(docRef);
      });

      const resolvedObservables = await Promise.all(observables);

      const populatedData = issueEntries.map(
        (issueEntry: any, index: number) => {
          const data = issueEntry.data;
          const issueDoc = resolvedObservables[index];
          return { ...data, issue: issueDoc.exists() ? issueDoc.data() : null };
        }
      );

      return populatedData;
    } catch (error: any) {
      console.log('Error fetching documents:', error);
      return null;
    }
  }



  // async getAccessPagesByUserId() {
  // try {

  //   const pagesList = [];
  //   console.log('loginuser', this.authService.userSubject.getValue()?.uid);
  //   const dbUsers = collection(this.db, 'users');
  //   const q1 = query(dbUsers, where(documentId(), '==', this.authService.userSubject.getValue()?.uid));
  //   const dbUsersDoc = await getDocs(q1);
  //   if (dbUsersDoc.empty) return false;
  //   else {

  //     //get accountId from users Collection         
  //     const AID = dbUsersDoc.docs.map((doc) => doc.data()['AID']);
  //     const dbAccounts = collection(this.db, 'accounts');
  //     const q2 = query(dbAccounts, where(documentId(), '==', AID.toString()));
  //     const dbAccountsDocs = await getDocs(q2);
  //     if (dbAccountsDocs.empty) return false;
  //     else {
  //       // console.log(dbAccountsDocs.docs[0].data());
  //       const dbSubscription = await getDocs(
  //         collection(this.db, 'accounts', dbAccountsDocs.docs[0].id, 'subscription')
  //       );
  //       if (dbSubscription.empty) return false;
  //       else {

  //         // console.log(dbAccountsDocs.docs[0].data());
  //         // console.log('MIDs',dbAccountsDocs.docs.map((doc) => doc.data()['MIDs']));
  //         //get Master Feature Modules id
  //         const MIDs = dbAccountsDocs.docs.map((doc) => doc.data()['MIDs']);

  //         for (const MID of MIDs[0]) {
  //           // console.log('MID',MID);
  //           // console.log(MIDs[0][i]);
  //           const dbMasterFeaturePages = collection(this.db, 'masterFeaturePages');
  //           const q3 = query(dbMasterFeaturePages, where('featureId', '==', MID));
  //           const dbMasterFeaturePagesDocs = await getDocs(q3);
  //           if (dbMasterFeaturePagesDocs.empty) {

  //           }
  //           else {
  //             const pages = dbMasterFeaturePagesDocs.docs.map((doc) => {
  //               // doc.data()['pageName']
  //               const data = doc.data();
  //               return {
  //                 pageName: data['pageName'],
  //                 navigateUrl: data['navigateUrl']
  //               };
  //             });

  //             for (const page of pages) {
  //               // console.log(page)
  //               // pagesList.push(page.toString());
  //               pagesList.push(`${page.pageName},${page.navigateUrl}`);
  //             }

  //           }

  //         }


  //       }


  //     }

  //   }

  //   //console.log(pagesList);  
  //   return pagesList;
  // }

  // return true;
  //   catch (error) {
  //     console.log('Error', error);
  //     throw new Error('Error while fetching data');

  //   }
  // }

  async getAccountId() {
    const dbUsers = collection(this.db, 'users');
    const q1 = query(dbUsers, where(documentId(), '==', this.authService.userSubject.getValue()?.uid));
    const dbUsersDoc = await getDocs(q1);
    if (dbUsersDoc.empty) {
      return false;
    }
    else {

      const AID = dbUsersDoc.docs.map((doc) => doc.data()['AID']);
      this.accountId = AID.toString();
      localStorage.setItem('AID', this.accountId);
      return this.accountId;
    }
  }




  getRootCollection(collectionName: string, queries: any = null) {
    // get a reference to the required collection
    const dbCollection = collection(this.db, collectionName);

    if (queries && Array.isArray(queries)) {
      queries = queries.filter(q => q !== null && q !== undefined);
      const q = query(dbCollection, ...queries);
      return collectionData(q, { idField: 'id' });
    } else {
      // get documents (data) from the collection using collectionData
      return collectionData(dbCollection, { idField: 'id' });
    }
  }



  // get document from a  Root collection
  /**
   * Returns a document from a collection
   *
   *
   * @param collectionName - The name of the collection
   * @param documentId - The id of the document
   * @returns Promise of document
   *
   * */
  async getRootDocument<Type = DocumentData>(collectionName: string, documentId: string) {
    try {

      this.collectionPath = collectionName;

      const docRef = doc(this.db, this.collectionPath, documentId);

      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        // console.log('Document data:', docSnap.data());
        return docSnap.data();
      } else {
        // docSnap.data() will be undefined in this case
        console.log('No such document!');
        return null;
      }
    } catch (error: any) {
      console.log('Error getting document:', error);
      return null;
    }
  }
  async Savecollection() {
    // const dbUsers=collection(this.db, 'locationMaster'); 
    //   const dbUsersDoc = await getDocs(dbUsers);  
    //   dbUsersDoc.forEach(async (doc1)=> {
    //     console.log('id',doc1.id );
    //     console.log('data',doc1.data());
    //     const docRef = doc(this.db,  'accounts/FlYnonadIHfdrmFletU4/locationMaster', doc1.id);
    //     await setDoc(docRef,doc1.data());      
    // })
    //     const dbUsers=collection(this.db, 'employeeMaster');
    //   const q1 = query(dbUsers, where('userId', '==', 'uDmd44zgIJYOQ2waMcaZxhe9qZW2')); 
    //   const dbUsersDoc = await getDocs(q1);  
    //   const docRef = doc(this.db,  'accounts/HulP7MWM6McuEYdcw7Gm/employeeMaster', 'n457Ui5tM4oUloTx7ADF');
    //  console.log(dbUsersDoc.docs[0].data());
    //   await setDoc(docRef,dbUsersDoc.docs[0].data());



  }



  //get document from a collection with query
  /**
   * Returns a document from a collection with query
   * @param collectionName - The name of the collection
   * @param query - The query to be applied
   * @returns Promise of document
   * */
  async getImageWithQuery(collectionName: string, queries: any = null) {
    try {
      console.log('getImageWithQuery', queries);
      if (collectionName === 'users' || collectionName === 'systemReport') {
        this.collectionPath = collectionName;
      }
      else {
        const AID = localStorage.getItem('AID');
        this.collectionPath = 'accounts/' + AID + '/' + collectionName;

      }
      // get a reference to the required collection
      // const dbCollection = collection(this.db, collectionName);
      const dbCollection = collection(this.db, this.collectionPath);

      // get the document from the collection
      if (!queries || !Array.isArray(queries)) {
        console.warn('Invalid image query:', queries);
        return null;
      }

      queries = queries.filter(q => q !== null && q !== undefined);

      const q = query(dbCollection, ...queries);
      const querySnapshot = await getDocs(q);
      if (querySnapshot.empty) return null;
      const doc = {
        id: querySnapshot.docs[0].id,
        ...(querySnapshot.docs[0].data() as object),
      };
      console.log('Document data:', doc);
      return doc;
    } catch (error: any) {
      console.log('Error getting document:', error);
      return null;
    }
  }

  //add document to collection
  /**
   * Adds a document to a collection
   * @param collectionName - The name of the collection
   * @param data - The data to be added
   * @returns Promise of document
   * @example
   */
  async addRoleBaseAuthDoc(
    collectionName: string,
    data: any,
    activityObj: { module: string; page: string; action: string; title: string }
  ) {
    try {


      for (const formData of data) {
        if (collectionName == 'users') {
          this.collectionPath = collectionName;
          this.activityLogPath = 'logHistory';
        }
        else {

          const AID = localStorage.getItem('AID');
          this.collectionPath = 'accounts/' + AID + '/' + collectionName;
          this.activityLogPath = 'accounts/' + AID + '/logHistory';

        }

        // add the document to the collection
        if (formData.roleBaseAuthId != undefined) {

          // get the document from the collection
          const docRef = doc(this.db, this.collectionPath, formData.roleBaseAuthId);
          delete formData['roleBaseAuthId'];
          // update the document
          await setDoc(docRef, formData);
        }
        else {

          const dbCollection = collection(this.db, this.collectionPath);
          const docRef = await addDoc(dbCollection, formData);
        }
      }
      return true;

    } catch (e) {
      console.log('Error adding document to collection', e);
      throw new Error('Error adding document to collection');
    }
  }

  //get rolebased auth for dynamic-sidebar
  async getRoleBasedAuthDataForPages(
    AID: string,
    featureId: string,
    featurePageId: string,
  ) {
    try {
      const dbUserRoleAssociation = collection(this.db, 'accounts/' + AID + '/roleUserAssociation');
      const q1 = query(dbUserRoleAssociation, where('userId', '==', this.authService.userSubject.getValue()?.uid));
      const querySnapshotUserRoleAssociation = await getDocs(q1);
      if (querySnapshotUserRoleAssociation.empty) return false;
      else {

        //console.log(querySnapshotUserRoleAssociation.docs);
        const roleIdValues = querySnapshotUserRoleAssociation.docs.map(
          (item: any) => item.data().roleId
        );


        const dbCollectionRoleBasedAuth = collection(this.db, 'accounts/' + AID + '/rolesBasedAuthorization');

        const q2 = query(dbCollectionRoleBasedAuth, where('roleId', 'in', roleIdValues),
          where('featureId', '==', featureId), where('featurePageId', '==', featurePageId), where('featurePageId', '!=', ''));

        const querySnapshotRoleBasedAuth = await getDocs(q2);
        // console.log(querySnapshotRoleBasedAuth.docs)
        if (querySnapshotRoleBasedAuth.empty) return false;
        else {
          // return querySnapshot2.docs.map((x:any) => x.data()); 
          let cumulativeLogicalOr, lastElement, lastAllElement, lastAddElement,
            lastViewElement, lastEditElement, lastDeleteElement, lastPrintElement, lastExportElement
            , lastShareElement, lastUploadElement
          const roleBasedAuthData = [];


          //All      
          const All = querySnapshotRoleBasedAuth.docs.map(
            (item: any) => item.data().all
          );
          cumulativeLogicalOr = (cOR => (value: any) => cOR ||= value)(false);
          const canAll = All.map(cumulativeLogicalOr);
          lastAllElement = canAll[canAll.length - 1];
          // roleBasedAuthData.push({'all':lastElement});  


          const View = querySnapshotRoleBasedAuth.docs.map(
            (item: any) => item.data().canView
          );
          // console.log(canExport);            	
          cumulativeLogicalOr = (cOR => (value: any) => cOR ||= value)(false);
          const canView = View.map(cumulativeLogicalOr);
          lastViewElement = canView[canView.length - 1];
          //roleBasedAuthData.push({'canView':lastElement}); 



          //Add      
          const Add = querySnapshotRoleBasedAuth.docs.map(
            (item: any) => item.data().canAdd
          );
          cumulativeLogicalOr = (cOR => (value: any) => cOR ||= value)(false);
          const canAdd = Add.map(cumulativeLogicalOr);
          lastAddElement = canAdd[canAdd.length - 1];
          //  roleBasedAuthData.push({'canAdd':lastElement});  




          //Delete   
          const Delete = querySnapshotRoleBasedAuth.docs.map(
            (item: any) => item.data().canDelete
          );
          //  console.log(Delete);            	
          cumulativeLogicalOr = (cOR => (value: any) => cOR ||= value)(false);
          const canDelete = Delete.map(cumulativeLogicalOr);
          lastDeleteElement = canDelete[canDelete.length - 1];
          //  roleBasedAuthData.push({'canDelete':lastElement});  

          //Edit
          const Edit = querySnapshotRoleBasedAuth.docs.map(
            (item: any) => item.data().canEdit
          );
          // console.log(Edit);            	
          cumulativeLogicalOr = (cOR => (value: any) => cOR ||= value)(false);
          const canEdit = Edit.map(cumulativeLogicalOr);
          lastEditElement = canEdit[canEdit.length - 1];
          //roleBasedAuthData.push({'canEdit':lastElement}); 


          //Print
          const Print = querySnapshotRoleBasedAuth.docs.map(
            (item: any) => item.data().canPrint
          );
          // console.log(Print);            	
          cumulativeLogicalOr = (cOR => (value: any) => cOR ||= value)(false);
          const canPrint = Print.map(cumulativeLogicalOr);
          lastPrintElement = canPrint[canPrint.length - 1];
          //  roleBasedAuthData.push({'canPrint':lastElement}); 


          //Export
          const Export = querySnapshotRoleBasedAuth.docs.map(
            (item: any) => item.data().canExport
          );
          // console.log(canExport);            	
          cumulativeLogicalOr = (cOR => (value: any) => cOR ||= value)(false);
          const canExport = Export.map(cumulativeLogicalOr);
          lastExportElement = canExport[canExport.length - 1];

          //share
          const Share = querySnapshotRoleBasedAuth.docs.map(
            (item: any) => item.data().canShare
          );
          cumulativeLogicalOr = (cOR => (value: any) => cOR ||= value)(false);
          const canShare = Share.map(cumulativeLogicalOr);
          lastShareElement = canShare[canShare.length - 1];

          //upload
          const Upload = querySnapshotRoleBasedAuth.docs.map(
            (item: any) => item.data().canUpload
          );
          cumulativeLogicalOr = (cOR => (value: any) => cOR ||= value)(false);
          const canUpload = Upload.map(cumulativeLogicalOr);
          lastUploadElement = canUpload[canUpload.length - 1];

          //  roleBasedAuthData.push({'canExport':lastElement}); 
          roleBasedAuthData.push({
            featureId: featureId,
            featurePageId: featurePageId,
            all: lastAllElement,
            canAdd: lastAddElement,
            canEdit: lastEditElement,
            canView: lastViewElement,
            canDelete: lastDeleteElement,
            canPrint: lastPrintElement,
            canExport: lastExportElement,
            canShare: lastShareElement,
            canUpload: lastUploadElement

          })
          // console.log('roleBaseAuthData',roleBasedAuthData)
          return roleBasedAuthData;
        }

      }
      // return true;
    } catch (error) {
      console.log('Error', error);
      throw new Error('Error while fetching data');

    }
  }
  async getMasterFeaturesWithPagesData() {
    try {
      const masterFeaturePages: any[] = [];
      const userDocQuery = query(collection(this.db, 'users'), where(documentId(), '==', this.authService.userSubject.getValue()?.uid));
      const userDocs = await getDocs(userDocQuery);

      if (userDocs.empty) return false;

      const AID = userDocs.docs[0].data()['AID'];
      const accountDocQuery = query(collection(this.db, 'accounts'), where(documentId(), '==', AID.toString()));
      const accountDocs = await getDocs(accountDocQuery);

      if (accountDocs.empty) return false;

      await getDocs(collection(this.db, 'accounts', accountDocs.docs[0].id, 'subscription'));

      const MIDs = accountDocs.docs[0].data()['MIDs'];

      // Create an array of promises for all MID queries
      const promises = MIDs.map((MID: any) => {
        const masterFeatureQuery = query(collection(this.db, 'masterFeaturePages'), where('featureId', '==', MID));
        return getDocs(masterFeatureQuery);
      });

      const masterFeatureDocsArray = await Promise.all(promises);

      // Flatten results and add to masterFeaturePages
      masterFeatureDocsArray.forEach(masterFeatureDocs => {
        if (!masterFeatureDocs.empty) {
          masterFeatureDocs.forEach((doc: any) => {
            masterFeaturePages.push({ id: doc.id, ...doc.data() });
          });
        }
      });

      return masterFeaturePages.length ? masterFeaturePages : false;



    } catch (error) {
      console.log('Error', error);
      throw new Error('Error while fetching data');
    }
  }



  async getAccessPagesByUserId() {
    try {
      const pages: string[] = [];
      const userId = this.authService.userSubject.getValue()?.uid;

      const dbUsers = collection(this.db, 'users');
      const userQuery = query(dbUsers, where(documentId(), '==', userId));
      const userDocs = await getDocs(userQuery);
      if (userDocs.empty) return false;

      const AID = userDocs.docs[0].data()['AID'];
      const dbAccounts = collection(this.db, 'accounts');
      const accountQuery = query(dbAccounts, where(documentId(), '==', AID.toString()));
      const accountDocs = await getDocs(accountQuery);
      console.log("accountDocs", accountDocs.docs[0].data());
      if (accountDocs.empty) return false;

      const MIDs = accountDocs.docs[0].data()['MIDs'];
      console.log("MIDs", MIDs);

      const accountUserId = accountDocs.docs[0].data()['userID'];
      const loginType = accountUserId === userId ? "Owner" : "User";

      // Fetch all master feature pages in a single query
      const dbMasterFeaturePages = collection(this.db, 'masterFeaturePages');
      const featureQuery = query(dbMasterFeaturePages, where('featureId', 'in', MIDs));
      const featureDocs = await getDocs(featureQuery);

      // Handle the fetched feature documents
      const featureDataPromises = featureDocs.docs.map(async (doc) => {
        const pageName = doc.data()['pageName'];
        const navigateUrl = doc.data()['navigateUrl'];

        if (loginType === "Owner") {
          pages.push(`${pageName},${navigateUrl}`);
        } else {
          const data = await this.getRoleBasedAuthDataForPages(AID.toString(), doc.data()['featureId'], doc.id);
          if (data && (data[0].canAdd || data[0].canEdit || data[0].canView || data[0].canDelete ||
            data[0].canPrint || data[0].canExport || data[0].canShare || data[0].canUpload)) {
            pages.push(`${pageName},${navigateUrl}`);
          }
        }
      });

      // Wait for all promises to resolve
      await Promise.all(featureDataPromises);



      return pages;
    } catch (error) {
      console.log('Error', error);
      throw new Error('Error while fetching data');
    }
  }


  getAllVehicleMasterOfLoggedInUser(type: string = '') {
    console.log("this.isSampleMode.value.isSampleMode", this.isSampleMode.value.isSampleMode);
    console.log("this.locationWiseData.value", this.locationWiseData.value);

    let userId = this.authService.userSubject.getValue()?.uid;
    let accountId = localStorage.getItem('AccountuserID');
    console.log("logged IN user or accountId", userId, accountId);
    // if (accountId == userId) {

    //   if (type === "Active") {
    //     let query = [where('isSampleMode', '==', this.isSampleMode.value.isSampleMode), where('status', '==', 'Active'), where('locationId', 'in', this.locationWiseData.value)];
    //     this.loggedInVehicleMaster$ = this.getCollection('vehicleMaster', query);
    //     return this.loggedInVehicleMaster$;
    //   }

    //   if (type === 'both') {
    //     let query = [where('isSampleMode', '==', this.isSampleMode.value.isSampleMode), where('status', 'in', ['Active', 'Inactive']), where('locationId', 'in', this.locationWiseData.value)];
    //     this.loggedInVehicleMaster$ = this.getCollection('vehicleMaster', query);
    //     return this.loggedInVehicleMaster$;
    //   }
    //   let query = [where('isSampleMode', '==', this.isSampleMode.value.isSampleMode), where('locationId', 'in', this.locationWiseData.value)];
    //   this.loggedInVehicleMaster$ = this.getCollection('vehicleMaster', query);
    //   return this.loggedInVehicleMaster$;
    // }
    if (accountId === userId) {
      let queries = [
        where("isSampleMode", "==", this.isSampleMode.value.isSampleMode),
        where("locationId", "in", this.locationWiseData.value),
        orderBy('numberPlate', 'asc')
      ];

      if (type === "Active") {
        queries.unshift(where("status", "==", "Active"));
      } else if (type === "both") {
        queries.unshift(where("status", "in", ["Active", "Inactive"]));
      }

      console.log("queries", queries);


      return (this.loggedInVehicleMaster$ = this.getCollection("vehicleMaster", queries));
    }
    else {

      console.log("else part");

      const locationQuery = [where('UserID', '==', userId)];
      const locationData = firstValueFrom(this.getCollection('userLocationAssociation', locationQuery));

      const vehicleQuery = [where('UserID', '==', userId)];
      const vehicleData = firstValueFrom(this.getCollection('userVehicleAssociation', vehicleQuery));

      console.log("locationData", locationData);
      console.log("vehicleData", vehicleData);

      return new Observable<DocumentData[]>(observer => {
        forkJoin([locationData, vehicleData]).subscribe(
          ([locationData, vehicleData]) => {

            if (!locationData?.length && !vehicleData?.length) {
              console.log("No data in both collections");
              observer.next([]);
              observer.complete();
              return;
            }

            const locationIds = locationData?.[0]?.['locationId'] || [];
            const vehicleIds = vehicleData?.[0]?.['VehicleID'] || [];

            const locationVehiclesQuery = [
              where('isSampleMode', '==', this.isSampleMode.value.isSampleMode),
              where('status', '==', 'Active'),
              where('locationId', 'in', locationIds),
              where('locationId', 'in', this.locationWiseData.value)
            ];
            const locationVehicles = firstValueFrom(locationIds.length ? this.getCollection('vehicleMaster', locationVehiclesQuery) : of([]));

            const additionalVehiclesQuery = [
              where('isSampleMode', '==', this.isSampleMode.value.isSampleMode),
              where(documentId(), 'in', vehicleIds),
              where('status', '==', 'Active'),
              where('locationId', 'in', this.locationWiseData.value)
            ];
            const additionalVehicles = firstValueFrom(vehicleIds.length
              ? this.getCollection('vehicleMaster', additionalVehiclesQuery)
              : of([]));

            forkJoin([locationVehicles, additionalVehicles])
              .pipe(
                map(([locationVehicles, additionalVehicles]) => {
                  const uniqueVehicles = new Map<string, any>();
                  console.log("Merging vehicles...");
                  locationVehicles.forEach(vehicle => uniqueVehicles.set(vehicle['id'], vehicle));
                  additionalVehicles.forEach(vehicle => uniqueVehicles.set(vehicle['id'], vehicle));

                  console.log("locationVehicles", locationVehicles);
                  console.log("additionalVehicles", additionalVehicles);

                  return Array.from(uniqueVehicles.values());
                })
              )
              .subscribe(
                vehicles => {
                  console.log("Combined vehicles", vehicles);
                  observer.next(vehicles);
                  observer.complete();
                },
                error => {
                  console.error("Error combining vehicle data", error);
                  observer.error(error);
                }
              );
          },
          error => {
            console.error('Error fetching data', error);
            observer.error(error);
          }
        );
      });

    }
  }


  // getAllVehicleMasterOfLoggedInUser(type: string = ''): Observable<any[]> {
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
  //       where('isSampleMode', '==', this.isSampleMode.value.isSampleMode),
  //       where('status', '==', 'Active'),
  //       where('locationId', 'in', this.locationWiseData.value)
  //     ]
  //     : [
  //       where('isSampleMode', '==', this.isSampleMode.value.isSampleMode),
  //       where('status', 'in', ['Active', 'Inactive']),
  //       where('locationId', 'in', this.locationWiseData.value)
  //     ];
  //   return this.getCollection('vehicleMaster', query);
  // }

  // // Refactored logic for other users
  // private getVehicleMasterForOtherUser(userId: string | undefined): Observable<any[]> {
  //   return this.fetchVehicleAndLocationData(userId).pipe(
  //     switchMap(([locationData, vehicleData]) => {
  //       const locationIds = locationData?.[0]?.['locationId'] || [];
  //       const vehicleIds = vehicleData?.[0]?.['VehicleID'] || [];

  //       const locationVehiclesQuery = [
  //         where('isSampleMode', '==', this.isSampleMode.value.isSampleMode),
  //         where('status', '==', 'Active'),
  //         where('locationId', 'in', locationIds),
  //         where('locationId', 'in', this.locationWiseData.value)
  //       ];

  //       const additionalVehiclesQuery = [
  //         where('isSampleMode', '==', this.isSampleMode.value.isSampleMode),
  //         where(documentId(), 'in', vehicleIds),
  //         where('status', '==', 'Active'),
  //         where('locationId', 'in', this.locationWiseData.value)
  //       ];

  //       // Return a single Observable that resolves once both queries are complete.
  //       return forkJoin([
  //         this.getCollection('vehicleMaster', locationVehiclesQuery),
  //         this.getCollection('vehicleMaster', additionalVehiclesQuery)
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



  async updateSpecificKey(
    collectionName: string,
    documentId: string,
    data: any

  ) {
    try {
      const AID = localStorage.getItem('AID');
      if (collectionName === 'users'|| collectionName==='accessCode') {
        this.collectionPath = collectionName;
      } else {

        this.collectionPath = 'accounts/' + AID + '/' + collectionName;
      }

      const docRef1 = doc(this.db, this.collectionPath, documentId);
      await updateDoc(docRef1, data);
      const updatedSnap = await getDoc(docRef1);
      return true;
    } catch (e) {
      console.log('Error document edit', e);
      throw new Error('Error document edit');
    }
  }



  async updateImportValidationCollection(
    collectionName: string,
    documentId: string,
    data: any

  ) {
    try {

      const docRef1 = doc(this.db, collectionName, documentId);
      await updateDoc(docRef1, data);
      const updatedSnap = await getDoc(docRef1);
      return;
    } catch (e) {
      console.log('Error document edit', e);
      throw new Error('Error document edit');
    }
  }


  async generateAccessCode(
    collectionName: string,
    data: any,
   
  ) {
    try {     

      // Set sample data flag
      // this.setSampleData = true;
      // if (this.setSampleData) data['isSample'] = true;

      // Set Firestore paths
      const AID = localStorage.getItem('AID');
      if (!AID && collectionName !== 'users' && collectionName !== 'systemReport') {
        throw new Error('AID not found in localStorage');
      }

      if (collectionName === 'users' || collectionName === 'systemReport' || collectionName==='accessCode') {
        this.collectionPath = collectionName;
        this.activityLogPath = 'logHistory';
      } else {
        this.collectionPath = `accounts/${AID}/${collectionName}`;
        this.activityLogPath = `accounts/${AID}/logHistory`;
      }

      // // Set isSampleMode field
      // if (data['type'] === 'system' && collectionName === 'systemReport' ) {
      //   data['isSampleMode'] = 'both';
      // } else {
      //   data['isSampleMode'] = this.isSampleMode?.value?.isSampleMode ?? false;
      // }

      const dbCollection = collection(this.db, this.collectionPath);

      console.log("Adding document to:", this.collectionPath);

      const docRef = await addDoc(dbCollection, data);
      console.log("Document created with ID:", docRef.id);
      return docRef;
    } catch (e) {
      console.error('Error adding document to Firestore:', e);
      throw e;
    }
  }

  async unlinkedAccessCode(  collectionName: string,documentId: string, data: any) {
    try {
      const AID = localStorage.getItem('AID');
      if (collectionName === 'users' || collectionName==='accessCode') {
        this.collectionPath = collectionName;
      } else {
        this.collectionPath = 'accounts/' + AID + '/' + collectionName;
      }
      const docRef1 = doc(this.db, this.collectionPath, documentId);
      await updateDoc(docRef1, data);
      const updatedSnap = await getDoc(docRef1);
      return;
    } catch (e) {
      console.log('Error document edit', e);
      throw new Error('Error document edit');
    }
}

}