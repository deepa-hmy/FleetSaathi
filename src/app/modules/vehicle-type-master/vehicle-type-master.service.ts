import { Injectable } from '@angular/core';
import { BackendService } from '../../shared/services/backend.service';
import { VehicleTypeMaster } from '../../shared/interfaces/vehicle-type-master';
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
import { BehaviorSubject, Observable, of } from 'rxjs';
import { DocumentData } from '@angular/fire/firestore';
import { AuthService } from 'src/app/shared/services/auth.service';

@Injectable({
  providedIn: 'root',
})
export class VehicleTypeMasterService {
  // vehicleCategories$: Observable<DocumentData[]>;


  // private vehicleCategoriesSubject = new BehaviorSubject<DocumentData[]>([]);
  // vehicleCategories$ = this.vehicleCategoriesSubject.asObservable();

  // private vehicleMakesSubject = new BehaviorSubject<DocumentData[]>([]);
  // vehicleMakes$ = this.vehicleMakesSubject.asObservable();

  // private vehicleModelsSubject = new BehaviorSubject<DocumentData[]>([]);
  // vehicleModels$ = this.vehicleModelsSubject.asObservable();

  // private bodyTypesSubject = new BehaviorSubject<DocumentData[]>([]);
  // bodyTypes$ = this.bodyTypesSubject.asObservable();

  // private engineTypesSubject = new BehaviorSubject<DocumentData[]>([]);
  // engineTypes$ = this.engineTypesSubject.asObservable();

  // public fuelTypesSubject = new BehaviorSubject<DocumentData[]>([]);
  // fuelTypes$ = this.fuelTypesSubject.asObservable();

  // private transmissionTypesSubject = new BehaviorSubject<DocumentData[]>([]);
  // transmissionTypes$ = this.transmissionTypesSubject.asObservable();

  // private emissionStandardsSubject = new BehaviorSubject<DocumentData[]>([]);
  // emissionStandards$ = this.emissionStandardsSubject.asObservable();

  // private axleConfigurationsSubject = new BehaviorSubject<DocumentData[]>([]);
  // axleConfigurations$ = this.axleConfigurationsSubject.asObservable();

  // private vehicleTypeMasterSubject = new BehaviorSubject<DocumentData[]>([]);
  // vehicleTypeMaster$ = this.vehicleTypeMasterSubject.asObservable();


  vehicleCategories$: Observable<DocumentData[]>;
  vehicleMakes$: Observable<DocumentData[]>;
  vehicleModels$: Observable<DocumentData[]>;
  bodyTypes$: Observable<DocumentData[]>;
  engineTypes$: Observable<DocumentData[]>;
  fuelTypes$: Observable<DocumentData[]>;
  transmissionTypes$: Observable<DocumentData[]>;
  emissionStandards$: Observable<DocumentData[]>;
  axleConfigurations$: Observable<DocumentData[]>;
  vehicleTypeMaster$: Observable<DocumentData[]>;
  tyreSizes$: Observable<DocumentData[]>;
  // private vehicleTypeMaster$: BehaviorSubject<DocumentData[]> = new BehaviorSubject<DocumentData[]>([]);



  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService,
    private authService: AuthService,
  ) {
    this.initialize();
  }

  initialize() {
    this.vehicleMakes();
    this.vehicleModels();
    this.getVehicleCategories();
    this.getBodyTypes('');
    this.getEngineTypes();
    this.getFuelTypes();
    this.getTransmissionTypes();
    this.getEmissionStandards();
    this.getAxleConfigurations();
    this.getAllVehicleTypeMaster();
    this.getTyreSizes();
  }

  //vehicleModels
  /**
   * Gets the data for vehicle models dropdown
   * @param make - The make of the vehicle
   * @returns Observable of documents
   * @example
   * getVehicleModels('Tata').subscribe((document) => {
   * console.log('getVehicleModels', document);
   * });
   * */
  async getVehicleModels(make: string) {
    if (make) {
      // Query a reference to a subcollection
      const vehicleModels = await this.backendService.getAllSubDocuments(
        'vehicleMakes',
        make,
        'models'
      );
      if (vehicleModels?.length > 0) {
        vehicleModels?.forEach(doc => {
          // doc.data() is never undefined for query doc snapshots
          console.log(doc);
        });
        return vehicleModels;
      }
      return [];
    }
    return [];
  }

  //vehicleMales
  /**
   * Gets the data for vehicle makes dropdown
   * @returns Observable of documents
   * @example
   * getVehicleMakes().subscribe((document) => {
   * console.log('getVehicleMakes', document);
   * });
   * */
  vehicleMakes() {
    // this.vehicleMakes$ = of([]); // or use `null`, `undefined`, or a custom loading state
    let queries = [orderBy('value', 'asc')]
    this.vehicleMakes$ = this.backendService.getCollection('vehicleMake', queries);
    return this.vehicleMakes$;
    //   console.log("this.vehicleMakes$",this.vehicleMakes$);
    // this.backendService.getCollection('vehicleMake', queries).subscribe(data => {
    //   this.vehicleMakesSubject.next(data);
    // });

  }

  getTyreSizes() {
  const queries = [orderBy("sizeCode", "asc")];
  this.tyreSizes$ = this.backendService.getCollection('tyreSize', queries);
  return this.tyreSizes$;
}

  //vehicleModels
  /**
   * Gets the data for vehicle model dropdown
   * @returns Observable of documents
   * @example
   * getVehicleModels().subscribe((document) => {
   * console.log('getVehicleModels', document);
   * });
   * */
  /**
   * Gets the data for vehicle model dropdown
   * @returns Observable of documents
   * @example
   * getVehicleModels().subscribe((document) => {
   * console.log('getVehicleModel', document);
   * });
   * */

  // vehicleModels(makeId: string | null = null) {
  //   // this.vehicleMakes$ = of([]); // or use `null`, `undefined`, or a custom loading state
  //   // this.vehicleMakes$ = this.backendService.getCollection('vehicleMakes');
  //   //   console.log("this.vehicleMakes$",this.vehicleMakes$);
  //   this.vehicleModelsSubject.next([]);
  //   let queries;
  //   if (makeId == null) {
  //     console.log("if part of vehcile");
  //     queries = [orderBy("value", "asc"), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
  //   }
  //   else {
  //     console.log("esle part of vehcile");
  //     queries = [orderBy("value", "asc"), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']), where('makeId', '==', makeId)];
  //   }
  //   this.backendService.getCollection('vehicleModel', queries).subscribe(data => {
  //     this.vehicleModelsSubject.next(data);
  //   });

  // }

  vehicleModels(makeId: string | null = null) {
    // this.vehicleModelsSubject.next([]); // Emit empty array before fetching data


    const queries = [orderBy("value", "asc"),
    where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])
    ];
    if (makeId) {
      console.log("make id");
      queries.push(where('makeId', '==', makeId))
    }
    // else {
    //   console.log("else part of vehicle");
    //   queries = [
    //     orderBy("value", "asc"),
    //     where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']),
    //     where('makeId', '==', makeId)
    //   ];
    // }

    this.vehicleModels$ = this.backendService.getCollection('vehicleModel', queries)
    return this.vehicleModels$;
    // this.backendService.getCollection('vehicleModel', queries).subscribe({
    //   // next: (data) => this.vehicleModelsSubject.next(data),
    //   // error: (err) => console.error("Error fetching vehicle models:", err)

    // });
  }



  //vehicleCategories
  /**
   * Gets the data for vehicle categories dropdown
   *
   * @returns Observable of documents
   *
   */
  getVehicleCategories() {
    const queries = [orderBy("value", "asc"), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
    this.vehicleCategories$ = this.backendService.getCollection('vehicleCategories', queries);
    return this.vehicleCategories$;
    // this.backendService.getCollection('vehicleCategories', queries).subscribe(data => {
    //   this.vehicleCategoriesSubject.next(data);
    // });
  }



  //bodyTypes
  /**
   * Gets the data for body types dropdown
   * @returns Observable of documents
   *
   */
  getBodyTypes(vehicleCategoryId: string) {
    // const queries = orderBy("value", "asc")
    // this.bodyTypesSubject.next([]);
    let queries;
    if (vehicleCategoryId == '') {
      console.log("if part of vehcile");
      queries = [orderBy("value", "asc"), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
    }
    else {
      console.log("esle part of vehcile");
      queries = [orderBy("value", "asc"), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']), where('vehicleCategoryId', '==', vehicleCategoryId)];
    }

    this.bodyTypes$ = this.backendService.getCollection('bodyTypes', queries);
    return this.bodyTypes$;
    // this.backendService.getCollection('bodyTypes', queries).subscribe(data => {
    //   console.log("bodyType", data);
    //   this.bodyTypesSubject.next(data);
    // });
  }

  //engineTypes
  /**
   * Gets the data for engine types dropdown
   *  @returns Observable of documents
   *
   */
  getEngineTypes() {
    console.log("engineTypes");

    // const queries = orderBy("value", "asc")
    const queries = [orderBy("value", "asc"), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
    this.engineTypes$ = this.backendService.getCollection('engineTypes', queries);
    return this.engineTypes$;
    // this.backendService.getCollection('engineTypes', queries).subscribe(data => {
    //   this.engineTypesSubject.next(data);
    // });
  }

  //fuelTypes
  /**
   * Gets the data for fuel types dropdown
   * @returns Observable of documents
   *
   */
  getFuelTypes() {
    let queries = [orderBy("value", "asc"), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
    // if(id)
    // {
    //   queries.push(where(documentId(),'==',id));
    // }
    this.fuelTypes$ = this.backendService.getCollection('fuelTypes', queries);
    // this.fuelTypes$.subscribe(data=>{
    //   console.log("getFuelTypes",data);
    // })
    return this.fuelTypes$;
    // this.backendService.getCollection('fuelTypes', queries).subscribe(data => {
    //   this.fuelTypesSubject.next(data);
    // });
  }

  //transmissionTypes
  /**
   * Gets the data for transmission types dropdown
   * @returns Observable of documents
   *
   */
  getTransmissionTypes() {
    const queries = [orderBy("value", "asc"), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
    this.transmissionTypes$ = this.backendService.getCollection('transmissionTypes', queries);
    return this.transmissionTypes$;
    // this.backendService.getCollection('transmissionTypes', queries).subscribe(data => {
    //   this.transmissionTypesSubject.next(data);
    // });
  }

  //emissionStandards
  /**
   * Gets the data for emission standards dropdown
   * @returns Observable of documents
   *
   */
  getEmissionStandards() {
    const queries = [orderBy("value", "asc"), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
    this.emissionStandards$ = this.backendService.getCollection('emissionStandards', queries);
    return this.emissionStandards$;
    // this.backendService.getCollection('emissionStandards', queries).subscribe(data => {
    //   // const sortedData = data.sort((a, b) => {
    //   //   return a['value'].toLowerCase().localeCompare(b['value'].toLowerCase());
    //   // });
    //   this.emissionStandardsSubject.next(data);
    // });
  }

  //axleConfigurations
  /**
   * Gets the data for axle configurations dropdown
   * @returns Observable of documents
   *
   * */
  getAxleConfigurations() {
    this.axleConfigurations$ = this.backendService.getCollection('axleConfigurations');
    return this.axleConfigurations$;
    // this.backendService.getCollection('axleConfigurations').subscribe(data => {
    //   this.axleConfigurationsSubject.next(data);
    // });

  }

  //get vehicleTypeMaster
  /**
   * Gets the data for vehicle type master
   * @returns Observable of documents
   * @example
   * getVehicleTypeMaster().subscribe((document) => {
   * console.log('getVehicleTypeMaster', document);
   * });
   *
   * */
  // const queries = [where('make', '==', make), where('model', '==', model)]


  getAllVehicleTypeMaster(type?: string): Observable<DocumentData[]> {
    let queries = [
      where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"]),
      // orderBy("locationName", "asc"),
    ];

    if (type) {
      if (type === "Active") {
        queries.unshift(where("status", "==", "Active"));
      } else if (type === "both") {
        queries.unshift(where("status", "in", ["Active", "Inactive"]));
      } else {
        console.log("this.backendService.isSampleMode.value.isSampleMode", this.backendService.isSampleMode.value.isSampleMode);
        queries.unshift(where("status", "==", "Active"));
      }
    } else {
      queries[0] = where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"]);
    }


    return (this.vehicleTypeMaster$ = this.backendService.getCollection("vehicleTypeMaster", queries));

  }

  // getAllVehicleTypeMaster(): Observable<DocumentData[]> {
  //   try {
  //     let userId = this.authService.userSubject.getValue()?.uid;
  //     const queryforVehicle = [where('UserID', '==', userId)];

  //     return new Observable<DocumentData[]>(observer => {
  //       this.backendService.getCollection('userVehicleAssociation', queryforVehicle).subscribe(data => {
  //         let vehicleData = data?.[0];
  //         console.log("UserID Vehicle Data",userId, vehicleData);
  //         if (data) {
  //           const queries = [
  //             orderBy('make', 'asc'),
  //             orderBy('model', 'asc'),
  //             where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']),
  //             where("uid", "in", vehicleData['VehicleID'])
  //           ];

  //           this.vehicleTypeMaster$ = this.backendService.getCollection('vehicleTypeMaster', queries);
  //           this.vehicleTypeMaster$.subscribe(vehicleData => {
  //             console.log("vehicleData",vehicleData);
  //             observer.next(vehicleData);
  //             observer.complete();
  //           });
  //         } else {
  //           // Return an empty array if there's no data
  //           observer.next([]);
  //           observer.complete();
  //         }
  //       }, error => {
  //         observer.error(error);
  //       });
  //     });

  //   } catch (error) {
  //     throw error;
  //   }
  // }


  clearVehicleCategories() {
    // Reset the observable to an empty array or handle it accordingly
    // this.vehicleCategoriesSubject.next([]);
    // this.vehicleMakesSubject.next([]);
    // this.vehicleModelsSubject.next([]);
    // this.bodyTypesSubject.next([]);
    // this.engineTypesSubject.next([]);
    // this.fuelTypesSubject.next([]);
    // this.transmissionTypesSubject.next([]);
    // this.emissionStandardsSubject.next([]);
    // this.axleConfigurationsSubject.next([]);
    // this.vehicleTypeMasterSubject.next([]);
  }

  // const orderByClauses: QueryConstraint[] = [
  //   orderBy('make', 'asc'),
  //   orderBy('model', 'asc')
  // ];

  // const whereCaluses: QueryConstraint[] = []
  // whereCaluses.push(where('isSampleMode', '==', true))
  // const queries = orderByClauses.concat(whereCaluses)
  //============================



  // getVehicles(queryFn?: QueryFn): Observable<DocumentData[]> {
  //   this.vehicleTypeMaster$ = this.backendService.getCollection(
  //     'vehicleTypeMaster',
  //     queryFn
  //   );
  //   return this.vehicleTypeMaster$;
  // }

  // createPaginationQuery(pageSize: number, startAfter?: any): QueryFn {
  //   let query: QueryFn = ref => {
  //     let collection = ref.orderBy('createdAt', 'desc').limit(pageSize);
  //     if (startAfter) {
  //       collection = collection.startAfter(startAfter);
  //     }
  //     return collection;
  //   };
  //   return query;
  // }

  // async testQuery() {
  //   const q = query(
  //     collection(this.backendService.db, 'vehicleTypeMaster'),
  //     where('category', '==', 'Truck')
  //   );
  //   const querySnapshot = await getDocs(q);

  //   console.log(querySnapshot, 'querySnapshot');
  //   querySnapshot.forEach(doc => {
  //     // doc.data() is never undefined for query doc snapshots
  //     console.log(doc.id, ' => ', doc.data());
  //   });
  // }

  // async createFilterQuery(filters: { [key: string]: string[] }) {
  //   let qu: Query = collection(
  //     this.backendService.db,
  //     'vehicleTypeMaster'
  //   ) as Query;
  //   // let query: Query = this.firestore.collection(this.collectionName).ref as Query;

  //   // Apply filtering
  //   if (filters) {
  //     const filterQueries: QueryFieldFilterConstraint[] = [];
  //     Object.keys(filters).forEach(key => {
  //       const values = filters[key];
  //       if (values.length > 0) {
  //         const filterQuery = where(key, 'in', values);
  //         filterQueries.push(filterQuery);
  //       }
  //     });
  //     if (filterQueries.length > 0) {
  //       // const orQuery: QueryCompositeFilterConstraint = or(...filterQueries);
  //       qu = query(qu, or(...filterQueries));
  //       const q = query(
  //         collection(this.backendService.db, 'vehicleTypeMaster'),
  //         where('category', '==', 'truck')
  //       );
  //       const querySnapshot = await getDocs(q);

  //       console.log(querySnapshot, 'querySnapshot');
  //       querySnapshot.forEach(doc => {
  //         // doc.data() is never undefined for query doc snapshots
  //         console.log(doc.id, ' => ', doc.data());
  //       });
  //       console.log('qu', qu);
  //       return qu;
  //     } else {
  //       console.log('qu', qu);
  //       return qu;
  //     }
  //   } else {
  //     console.log('qu', qu);
  //     return qu;
  //   }
  // }

  // createSortQuery(column: string, direction: 'asc' | 'desc'): QueryFn {
  //   let query: QueryFn = ref => {
  //     return ref.orderBy(column, direction);
  //   };
  //   return query;
  // }

  // createSearchQuery(searchTerm: string): QueryFn {
  //   let query: QueryFn = ref => {
  //     return ref
  //       .where('searchField', '>=', searchTerm)
  //       .where('searchField', '<=', searchTerm + '\uf8ff');
  //   };
  //   return query;
  // }

  // buildQuery(
  //   filters: { [key: string]: string[] },
  //   sortColumn: string,
  //   sortDirection: 'asc' | 'desc',
  //   searchTerm: string,
  //   pageSize: number,
  //   startAfter?: any
  // ): QueryFn {
  //   let query: QueryFn = ref => {
  //     let collection = ref;

  //     // Apply filtering
  //     Object.keys(filters).forEach(key => {
  //       const values = filters[key];
  //       if (values.length > 0) {
  //         collection = collection.where(key, 'in', values);
  //       }
  //     });

  //     // Apply sorting
  //     if (sortColumn) {
  //       collection = collection.orderBy(sortColumn, sortDirection);
  //     }

  //     // Apply searching
  //     if (searchTerm) {
  //       collection = collection
  //         .where('searchField', '>=', searchTerm)
  //         .where('searchField', '<=', searchTerm + '\uf8ff');
  //     }

  //     // Apply pagination
  //     collection = collection.limit(pageSize);
  //     if (startAfter) {
  //       collection = collection.startAfter(startAfter);
  //     }

  //     return collection;
  //   };

  //   return query;
  // }

  //create vehicleTypeMaster
  /**
   * Creates a new vehicle type master
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createVehicleTypeMaster(formData: VehicleTypeMaster, activityObj1: any) {
    const activityObj = {
      module: 'master',
      page: 'vehicletTpeMaster',
      action: 'create',
      title: 'vehicletTpeMaster',
    };
    //check if make and model are unique
    // const makeModelExists = await this.backendService.checkMakeModelExists(
    //   formData.make,
    //   formData.model
    // );
    // if (makeModelExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Vehicle Type Master Creation Failed. Make and Model already exists',
    //     'Ok'
    //   );
    //   return false;
    // }

    this.toasterService.showLoader('Creating...');
    return this.backendService
      .addDocumentNew('vehicleTypeMaster', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        this.toasterService.closeLoader();
        this.toasterService.success('Vehicle Type Master Created');
        return true;
      })
      .catch(error => {
        console.error('creatVehicleTypeMaster error', error);
        this.toasterService.showToasterWithAction(
          'Vehicle Type Master Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  // get vehicleTypeMaster
  /**
   * Gets the data for a vehicle type master
   * @param id - The id of the document
   * @returns Observable of document
   * @example
   * getVehicleTypeMaster('1234567890').subscribe((document) => {
   *  console.log('getVehicleTypeMaster', document);
   * });
   * */
  getVehicleTypeMaster(id: string) {
    return this.backendService.getDocument('vehicleTypeMaster', id);
  }

  getVehicleTypeMasterFromCollection(id: string) {
    let query = [where(documentId(), '==', id)];
    return this.backendService.getCollection('vehicleTypeMaster', query);
  }

  getVehicleTypeById(id: string) {
    // const queries = [where('id', '==', id)];

    return this.backendService.getCollection(
      'vehicleTypeMaster',
      // queries
    );

  }


  getCollectionByKeyVal(collectionName: string, value: string) {
    const queries = [where('id', '==', value)];
    return this.backendService.getDocumentWithQuery(
      collectionName,
      queries
    );
  }

  //update vehicleTypeMaster
  /**
   * Updates a vehicle type master
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   * @example
   * updateVehicleTypeMaster(formData).then((success) => {
   * console.log('updateVehicleTypeMaster', success);
   * });
   * */
  updateVehicleTypeMaster(id: string, formData: VehicleTypeMaster, newactivityObjData: any,
    currentactivityObjData: any) {
    const activityObj = {
      module: 'master',
      page: 'vehicletTpeMaster',
      action: 'update',
      title: 'vehicletTpeMaster',
      documentId: id,
    };
    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData

    }
    console.log('id', id);
    console.log('activityCompareData', activityCompareData);
    this.toasterService.showLoader('Updating...');
    return this.backendService
      .updateDocumentNew('vehicleTypeMaster', id, formData, activityObj, activityCompareData)
      .then(() => {
        this.toasterService.closeLoader();
        this.toasterService.success('Vehicle Type Master Updated');
        return true;
      })
      .catch(error => {
        console.error('updateVehicleTypeMaster error', error);
        this.toasterService.showToasterWithAction(
          'Vehicle Type Master Update Failed',
          'Ok'
        );
        return false;
      });
  }

  // updateVehicleCategoriesData(data:any){
  //   let hasUpdated = false;
  //   if (hasUpdated) {
  //     console.log('Update has already been executed. Skipping...');
  //     return; // Exit if already updated
  //   }
  //   this.backendService.updateCategories(data)

  //   setTimeout(() => {
  //     hasUpdated = false; // Reset flag after some time if needed
  //   }, 1000); // Reset after 1 second (adjust as necessary)
  // }


  // delete a vehicleTypeMaster
  /**
   * Deletes a vehicle type master
   * @param id - The id of the document
   * @returns boolean - true if successful, false if failed
   * */

  // DELETED FUNCTION
  // async deleteVehicleTypeMaster(id: string) {

  //   console.log('deleteVehicleTypeMaster', id);
  //   this.toasterService.showLoader('Deleting...');
  //   const activityObj = {
  //     module: 'master',
  //     page: 'vehicletTpeMaster',
  //     action: 'delete',
  //     title: 'vehicletTpeMaster',
  //     documentId: id

  //   };
  //   let foreginKeyExist = await this.backendService.checkForeginKeyExists(id, 'vehicleMaster')
  //   console.log("foreginKeyExist", foreginKeyExist);
  //   if (!foreginKeyExist) {
  //     return this.backendService
  //       .deleteDocumentNew('vehicleTypeMaster', id, activityObj)
  //       .then(() => {
  //         this.toasterService.closeLoader();
  //         this.toasterService.success('Vehicle Type Master Deleted');
  //         return true;
  //       })
  //       .catch(error => {
  //         console.error('deleteVehicleTypeMaster error', error);
  //         this.toasterService.showToasterWithAction(
  //           'Vehicle Type Master Deletion Failed',
  //           'Ok'
  //         );
  //         return false;
  //       });
  //   }
  //   else {
  //     this.toasterService.showToasterWithAction(
  //       "This action can't be peformed beacause the Id of data is created in Vehicle Master",
  //       'Ok'
  //     );
  //     return false;
  //   }
  // }


  // deleteAll(){
  //   let query [where('isSampleMode',)]
  //   this.backendService
  //       .deleteDocumentNew('vehicleTypeMaster')
  //       .then(() => {
  //         this.toasterService.closeLoader();
  //         this.toasterService.success('Vehicle Type Master Deleted');
  //         return true;
  //       })
  // }

  // delete a vehicleTypeMaster

  async deleteVehicalTypeMasterWithFlag(id: string, formData: any) {
    formData['status'] = 'Delete'
    console.log('updateVehicalTypeMaster', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'vehicletTpeMaster',
      action: 'delete',
      title: 'vehicletTpeMaster',
      documentId: id

    };

    return this.backendService
      .updateDocumentNew('vehicleTypeMaster', id, formData, activityObj)
      .then(() => {
        console.log('updateVehicleTypeMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Vehicle Type Master Deleted');
        return true;
      })
      .catch(error => {
        console.error('updateVehicleTypeMaster error', error);
        this.toasterService.showToasterWithAction(
          'Vehicle Type Master Deleted Failed',
          'Ok'
        );
        return false;
      });
  }

  /**
   * Check a vehicle type Assign to Vehcile or Not
   * @param Name - The Name of the document
   * @returns boolean - true if successful, false if failed
   * */
  async checkVehcileAssign(id: string) {
    // console.log('checkVehicleTypeMaster', id);
    let foreginKeyExist = await this.backendService.checkForeginKeyExists(id, 'vehicleMaster')
    // console.log("foreginKeyExist",foreginKeyExist);
    if (foreginKeyExist) {
      return true;
    }
    else {
      return false;
    }
  }

  // get vehicleTypeMaster by make and model
  getVtmByMakeModel(make: string, model: string) {
    console.log('getVtmByMakeModel', make, model);
    const queries = [where('makeId', '==', make), where('modelId', '==', model)];
    return this.backendService.getDocumentWithQuery(
      'vehicleTypeMaster',
      queries
    );
  }

   getAxleImage(name: string) {
    const queries = [where('value', '==', name)];
    return this.backendService.getImageWithQuery('axleImages', queries)
  }
}
