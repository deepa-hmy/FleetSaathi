import { Injectable } from '@angular/core';
import { collection, DocumentData, DocumentReference, orderBy, where } from '@angular/fire/firestore';
import { Observable, firstValueFrom, forkJoin, from, map } from 'rxjs';
import { LocationMaster } from 'src/app/shared/interfaces/location-master';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
@Injectable({
  providedIn: 'root',
})
export class LocationMasterService {
  cityStateLists$: Observable<DocumentData[]>;
  locationMaster$: Observable<DocumentData[]>;
  locationTypes$: Observable<DocumentData[]>;
  filteredLocationMaster$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.getCityStateLists();
    this.getAllLocationMaster();
    this.getLocationTypes();
    this.getFilteredLocationMaster();
  }

  // cityStateLists
  /**
   * Gets the data for city and state
   * @returns Observable of documents
   *
   * */
  getCityStateLists() {
    return this.cityStateLists$ = this.backendService
      .getCollection('cityStateLists')
      .pipe(
        map((data: DocumentData[]) => {
          return data.sort((a, b) => a?.['city']?.localeCompare(b?.['city']));
        })
      );


  }

  // locationTypes
  /**
   * Gets the data for locationTypes
   * @returns Observable of documents
   *
   * */
  getLocationTypes() {
    this.locationTypes$ = this.backendService
      .getCollection('locationTypes')
      .pipe(
        map((data: DocumentData[]) => {
          return data.sort((a, b) => a['value'].localeCompare(b['value']));
        })
      );
  }


  // locationMaster
  /**
   * Gets the data for locationMaster based on locationType
   * @param queries - The condition to apply
   * @returns Observable of documents
   *
   * */
  // getFilteredLocationMaster() {
  //   const locationTypes = ['Warehouse', 'Garage']
  //   // const queries = [where('locationType', 'in', locationTypes), where("isSampleMode", "==", this.backendService.isSampleMode.value.isSampleMode)];
  //   const queries1 = [where('locationType', 'array-contains', 'Warehouse'), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"]), orderBy('locationName', 'asc')];
  //   //const queries = [where('locationType','==', 'Warehouse' )];
  //   const data1 = this.backendService.getCollection(
  //     'locationMaster',
  //     queries1
  //   )

  //   const queries2 = [where('locationType', 'array-contains', 'Garage'), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"]), orderBy('locationName', 'asc')];
  //   const data2 = this.backendService.getCollection(
  //     'locationMaster',
  //     queries2
  //   );
  //   return this.filteredLocationMaster$ = [...data1, ...data2];
  // }

  // import { forkJoin } from 'rxjs';

  getFilteredLocationMaster(type?: string) {

    const queries1: any = [
      where('locationType', 'array-contains', 'Warehouse'),
      where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"]),
    ];

    const queries2: any = [
      where('locationType', 'array-contains', 'Garage'),
      where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"]),
    ];

    if (type === 'Active') {
      queries1.push(where('status', '==', 'Active'))
      queries2.push(where('status', '==', 'Active'))
    }
    if (type === 'both') {
      queries1.push(where('status', 'in', ['Active', 'Inactive']))
      queries2.push(where('status', 'in', ['Active', 'Inactive']))
    }

    queries1.push(orderBy('locationName', 'asc'))
    queries2.push(orderBy('locationName', 'asc'))

    const data1$ = this.backendService.getCollection('locationMaster', queries1);
    const data2$ = this.backendService.getCollection('locationMaster', queries2);


    const data1 = data1$.subscribe((data) => {
      console.log("data1", data);


    })
    const data2 = data2$.subscribe((data) => {
      console.log("data2", data);

    })

    console.log("data1", data1, "data2", data2);


    this.filteredLocationMaster$ = forkJoin(
      [
        firstValueFrom(data1$),
        firstValueFrom(data2$)]
    ).pipe(
      map(([data1, data2]) => {
        const merged = [...data1, ...data2];

        // Remove duplicates based on 'id'
        const uniqueLocations = Array.from(new Map(merged.map(item => [item['id'], item])).values());

        return uniqueLocations.sort((a, b) => a?.['locationName']?.localeCompare(b?.['locationName']));
      })
    );

    console.log("filteredLocationMaster", this.filteredLocationMaster$);


    return this.filteredLocationMaster$;
  }


  // import { firstValueFrom } from 'rxjs';

  // import { from, Observable } from 'rxjs';

  // getFilteredLocationMaster(): Observable<DocumentData[]> {
  //   const locationTypes = ['Warehouse', 'Garage'];

  //   const queries = [
  //     where('locationType', 'array-contains-any', locationTypes),
  //     where("isSampleMode", "==", this.backendService.isSampleMode.value.isSampleMode),
  //     orderBy('locationName', 'asc')
  //   ];

  //   // Ensure backendService.getCollection returns a promise, then convert it to an observable
  //   return from(this.backendService.getCollection('locationMaster', queries));
  // }




  // create locationMaster
  /**
   * Creates a new location master
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createLocationMaster(formData: LocationMaster) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'location',
      action: 'create',
      title: formData.locationName,
    };
    //check if duplicate employee/driver name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'locationMaster',
    //   'locationName',
    //   formData.locationName
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Location Creation Failed: Duplicate Location Name',
    //     'Ok'
    //   );
    //   return false;
    // }

    return this.backendService
      .addDocumentNew('locationMaster', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('locationMaster success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Location Master Created');
        return true;
      })
      .catch(error => {
        console.error('creatLocationMaster error', error);
        this.toasterService.showToasterWithAction(
          'Location Master Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  //get locationMaster
  /**
   * Gets the data for location master
   * @returns Observable of location
   * */
  // getAllLocationMaster(type: any = null) {
  //   if (type) {
  //     if (type == "Active") {
  //       let queries = [where('status', '==', 'Active'), where("isSampleMode", "==", this.backendService.isSampleMode.value.isSampleMode), orderBy('locationName', 'asc')]
  //       this.locationMaster$ = this.backendService.getCollection('locationMaster', queries);
  //       return this.locationMaster$;
  //     }
  //     if (type == "both") {
  //       let queries = [where('status', 'in', ['Active', 'Inactive']), where("isSampleMode", "==", this.backendService.isSampleMode.value.isSampleMode), orderBy('locationName', 'asc')]
  //       this.locationMaster$ = this.backendService.getCollection('locationMaster', queries);
  //       return this.locationMaster$;
  //     }
  //     console.log("this.backendService.isSampleMode.value.isSampleMode",this.backendService.isSampleMode.value.isSampleMode);
  //     let queries = [where('locationType', '==', type), where('status', '==', 'Active'), where("isSampleMode", "==", this.backendService.isSampleMode.value.isSampleMode), orderBy('locationName', 'asc')]
  //     this.locationMaster$ = this.backendService.getCollection('locationMaster', queries);
  //     return this.locationMaster$;
  //   }
  //   else {
  //     let query = [where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']), orderBy('locationName', 'asc')]
  //     this.locationMaster$ = this.backendService.getCollection('locationMaster', query);
  //     return this.locationMaster$;
  //   }
  // }

  // getAllLocationMaster(type: any = null) {
  //   let queries: any = [
  //     // where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"]),
  //     orderBy("locationName", "asc"),
  //   ];

  //   if (type) {
  //     if (type === "Active") {
  //       queries.unshift(where("status", "==", "Active"));
  //     } else if (type === "both") {
  //       queries.unshift(where("status", "in", ["Active", "Inactive"]));
  //     } else {
  //       console.log("this.backendService.isSampleMode.value.isSampleMode", this.backendService.isSampleMode.value.isSampleMode);
  //       // queries.unshift(where("locationType", "==", type), where("status", "==", "Active"));
  //       queries.unshift(where("locationType", "array-contains", type), where("status", "==", "Active"));
  //     }
  //   } else {
  //     queries[0] = where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"]);
  //   }

  //   return (this.locationMaster$ = this.backendService.getCollection("locationMaster", queries));
  // }

  getAllLocationMaster(type: any = null) {
    let queries: any = [where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"]), orderBy('locationName', 'asc')];
    // let queries: any = [where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"])];
    console.log("qqqqqqqqqq",queries)
    if (type) {
      if (type === "Active") {
        queries.push(where("status", "==", "Active"));
      } else if (type === "both") {
        queries.push(where("status", "in", ["Active", "Inactive"]));
      } else {
        queries.push(where("locationType", "array-contains", type));
        queries.push(where("status", "==", "Active"));
      }
    }
    console.log("qquuuuuuuuuu",queries)
    return (this.locationMaster$ = this.backendService.getCollection("locationMaster", queries));
  }




  // get locationMaster
  /**
   * Gets the data for a location master
   * @param id - The id of the location
   * @returns Observable of location
   * */
  getLocationMaster(id: string) {
    return this.backendService.getDocument('locationMaster', id);
  }

  getGarageLocationMaster(key: string) {
    // const queries = [where('locationType', '==', key), where("isSampleMode", "==", this.backendService.isSampleMode.value.isSampleMode)];
    const queries = [where('locationType', 'array-contains', key), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"]), where("status", "==", 'Active')];
    return this.backendService.getDocumentsWithQuery('locationMaster', queries);
    // return this.backendService.getDocumentsWithQuery('locationMaster', queries);
  }



  //update locationMaster
  /**
   * Updates an existing location master
   * @param id - The id of location to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   *
   */
  async updateLocationMaster(id: string,
    formData: LocationMaster,
    newactivityObjData: any,
    currentactivityObjData: any
  ) {
    console.log('updateLocationMaster', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'location',
      action: 'update',
      title: formData.locationName,
      documentId: id,
    };

    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData

    }
    //check if duplicate employee/driver name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'locationMaster',
    //   'locationName',
    //   formData.locationName,
    //   id
    // );

    // console.log("nameExists123", nameExists);


    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Location Updation Failed: Duplicate Location Name',
    //     'Ok'
    //   );
    //   return false;
    // }

    return this.backendService
      .updateDocumentNew('locationMaster', id, formData, activityObj, activityCompareData)
      .then(() => {
        console.log('updateLocationMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Location Master Updated');
        return true;
      })
      .catch(error => {
        console.error('updateLocationMaster error', error);
        this.toasterService.showToasterWithAction(
          'Location Master Update Failed',
          'Ok'
        );
        return false;
      });
  }

  //delete locationMaster
  /**
   * Deletes an existing location master
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  deleteLocationMaster(id: string, name: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'master',
      page: 'location',
      action: 'delete',
      title: name,
      documentId: id,
    };
    const checkForeignKey = {
      collection: ['employeeMaster'],
      compareKey: 'location',
      id: id,
    };
    return this.backendService
      .deleteDocumentNew('locationMaster', id, activityObj, checkForeignKey)
      .then(() => {
        console.log('deleteLocationMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Location Master Deleted');
        return true;
      })
      .catch(error => {
        console.error('deleteLocationMaster error', error);
        this.toasterService.showToasterWithAction(
          error || 'Location Master Delete Failed',
          'Ok'
        );
        return false;
      });
  }

  async deleteLocationMasterrWithStatusFlag(id: string, formData: any) {
    formData['status'] = 'Delete';
    console.log('updatelocationMaster', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      // page: 'locationMaster',
      page: 'locationMaster',
      action: 'delete',
      title: formData.numberPlate,
      documentId: id,
    };

    return this.backendService
      .updateDocumentNew('locationMaster', id, formData, activityObj)
      .then(() => {
        console.log('locationMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('location Master Deleted');
        return true;
      })
      .catch(error => {
        console.error('updatelocationMaster error', error);
        this.toasterService.showToasterWithAction(
          'Location Master Deleted Failed',
          'Ok'
        );
        return false;
      });
  }

}
