import { Injectable, inject } from '@angular/core';
import {
  DocumentReference,
  Firestore,
  getDoc,
  orderBy,
  where
} from '@angular/fire/firestore';
import { BehaviorSubject, Observable, from, map } from 'rxjs';
import { DocumentData } from '@angular/fire/firestore';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { TripSchedule } from 'src/app/shared/interfaces/trip-schedule';
import { TripStatus } from './trip-schedule.component';
import { OdometerService } from 'src/app/shared/services/odometer.service';

@Injectable({
  providedIn: 'root',
})
export class TripScheduleService {
  vehicleNo$: Observable<DocumentData[]>;
  driverName$: Observable<DocumentData[]>;
  tripFrequency$: Observable<DocumentData[]>;
  tripInformation$: Observable<DocumentData[]>;
  routeInformation$: Observable<DocumentData[]>;
  private ReasonsSubject = new BehaviorSubject<DocumentData[]>([]);
  Reasons$ = this.ReasonsSubject.asObservable();
  db: Firestore = inject(Firestore); // inject Cloud Firestore

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService,
    private odometerService: OdometerService
  ) {
    console.log('TripScheduleService init');
    this.initialize();
  }

  initialize() {
    this.getDriverName();
    this.getVehicleNo();
    this.getTripFrequency();
    this.getTripInformation();
    this.getRouteInformation();
    this.getReasons();
    this.getAllFinancialCategories()
  }

  getVehicleToDriver(vehicleId:string){
    const queries = [where('VehicleID','array-contains',vehicleId)];
    return this.backendService.getCollection('userVehicleAssociation', queries)
  }

  getAllFinancialCategories() {
    const queries = [where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
    return this.backendService.getCollection('tripFinancialCategories', queries)
  }

  getReasons() {
    const queries = [orderBy("value", "asc"), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
    this.backendService.getCollection('reasonMaster', queries).subscribe(data => {
      this.ReasonsSubject.next(data);
    });
  }

  getAllReasons() {
    const queries = [orderBy("value", "asc"), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
    return this.backendService.getCollection('reasonMaster', queries);
  }

  /**
   * Gets the data for driver makes dropdown
   * @returns Observable of documents
   * @example
   * getDriverName().subscribe((document) => {
   * console.log('getDriverName', document);
   * });
   * */
  getDriverName() {
    this.driverName$ = this.backendService.getCollection('driverName');
    // console.log(this.driverName$)
  }

  //vehicleNo
  /**
   * Gets the data for vehicle No dropdown
   *
   * @returns Observable of documents
   *
   */
  getVehicleNo() {
    this.vehicleNo$ =
      this.backendService.getCollection('vehicleNo');
  }
  //tripFrequency
  /**
   * Gets the data for vehicle No dropdown
   *
   * @returns Observable of documents
   *
   */
  async getTripFrequency() {
    // this.tripFrequency$ =
    return this.backendService.getCollection('tripFrequency');
    // console.log("this.tripFrequency$",this.tripFrequency$);

  }
  //create TripSchedule
  /**
   * Creates a new trip
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */

  async createTripSchedule(formData: TripSchedule,
    isStatusUpdated: boolean = false,
    currentStatus: TripStatus = TripStatus.Ongoing) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'tripSchedule',
      action: 'create',
      title: formData.title,
    };

    if (isStatusUpdated) {
      activityObj.action = 'Trip status updated';
      if (currentStatus == TripStatus.Ongoing) {
        activityObj.title = 'Trip status changed to in progress'
      }
    }
    // if(formData.tripType==="tripActual"){
    //check if duplicate name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'maintenanceSchedule',
    //   'vehicleName',
    //   formData.vehicleName
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Maintenance Schedule Creation Failed: Duplicate Schedule Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    console.log(formData)
   let accessCode= formData?.accessCode??null; 
   let accessCodeId=formData?.accessCodeId??null;
   delete formData?.accessCode;
   delete formData?.accessCodeId;
    return this.backendService
      .addDocumentNew('tripSchedule', formData, activityObj)
      .then(async (documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('Trip Schedule success', documentReference);       
          // await this.backendService.updateSpecificKey('users',formData?.uid,{accessCode:formData.accessCode});
      
        if (formData.tripType === "tripActual") {
          getDoc(documentReference).then((docSnapshot: any) => {
            if (docSnapshot.exists()) {
              const dataWithId = {
                id: docSnapshot.id,
                ...docSnapshot.data(),
              };
              console.log("documentReference dataWithId", dataWithId);
              let activityObj = {
                module: 'master',
                page: 'tripSchedule',
                collection: 'tripSchedule',
                action: 'create',

              };
              dataWithId['vehicleValue'] = dataWithId.vehicleId
              dataWithId['date'] = dataWithId.startDate;
              this.odometerService.updateVehicleMaster(dataWithId, 'create', activityObj);
              if (formData.tripPlannedId) {
                this.backendService.updateSpecificKey('tripSchedule', formData.tripPlannedId, { isTripStart: true,isGeneratedAccessCode:false });
              }

            }
          });
        }
        if((accessCode!== null && formData?.isGeneratedAccessCode === true)
        &&( formData.tripType === "tripActual"||formData.tripType === "tripPlanned" ) ){
          const accountId = localStorage.getItem('AID');
          const accessCodeForm={
            AID:accountId,
            accessCode:accessCode,
            codeType:'TEMPORARY',
            type:'OUTSIDE',
            deviceId:null,
            uid:null,
            tripId:documentReference.id
          }
          if(formData.tripPlannedId && accessCodeId!=null){
            this.backendService.updateSpecificKey('accessCode', accessCodeId, { tripId: documentReference.id });
           
          }else{           
             //generate access code
           await this.backendService.generateAccessCode('accessCode',accessCodeForm);    
          }
        
     
      }


        this.toasterService.closeLoader();
        // this.toasterService.success('Trip Schedule Created');
        this.toasterService.success(`${formData.title}` + ' Trip Created');

        return true;
      })
      .catch(error => {
        console.error('Trip Schedule error', error);
        this.toasterService.showToasterWithAction(
          'Trip Schedule Creation Failed',
          'Ok'
        );
        return false;
      });

    //return this.backendService
    // .addDocument('tripSchedule', formData)
    // .then((documentReference: DocumentReference) => {
    //   // the documentReference provides access to the newly created document
    //  // console.log('creatVehicleTypeMaster success', documentReference);
    //   this.toasterService.closeLoader();
    //   this.toasterService.success('Trip Schedule is Created');
    //   return true;
    // })
    // .catch(error => {
    //   console.error('createTripSchedule error', error);
    //   this.toasterService.showToasterWithAction(
    //     'Trip Schedule Creation Failed',
    //     'Ok'
    //   );
    //   return false;
    // });
    // }

  }

  getTripInformation() {
    this.tripInformation$ =
      this.backendService.getCollection('tripSchedule');
    return this.tripInformation$;
  }



  updateTripSchedule(
    id: string,
    formData: TripSchedule,
    isStatusUpdated: boolean = false,
    currentStatus: TripStatus = TripStatus.Ongoing
  ) {
    console.log('notificationMaster', id, formData, isStatusUpdated, currentStatus);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'tripSchedule',
      action: 'update',
      title: 'update trip schedule',
      documentId: id,
    };

    if (isStatusUpdated) {
      activityObj.action = 'Trip status updated';
      if (currentStatus == TripStatus.Ongoing) {
        activityObj.title = 'Trip status changed to in progress'
      } else if (currentStatus == TripStatus.Paused) {
        activityObj.title = 'Trip status changed to paused'
      } else if (currentStatus == TripStatus.Cancelled) {
        activityObj.title = 'Trip status changed to cancelled'
      } else if (currentStatus == TripStatus.Terminated) {
        activityObj.title = 'Trip status changed to terminated'
      } else if (currentStatus == TripStatus.Completed) {
        activityObj.title = 'Trip status changed to completed'
      }
    }

    //check if duplicate maintenance template name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'maintenanceSchedule',
    //   'templateName',
    //   formData.templateName,
    //   id
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Maintenance Schedule Updation Failed: Duplicate Maintenance Schedule Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .updateDocumentNew('tripSchedule', id, formData, activityObj)
      .then((documentReference: DocumentReference) => {
        //on resume or end trip update odometer reading
        if (currentStatus === TripStatus.Ongoing || currentStatus === TripStatus.Completed) {
          getDoc(documentReference).then((docSnapshot: any) => {
            if (docSnapshot.exists()) {
              const dataWithId = {
                id: docSnapshot.id,
                ...docSnapshot.data(),
              };
              console.log("documentReference dataWithId", dataWithId);
              let activityObj = {
                module: 'master',
                page: 'tripSchedule',
                collection: 'tripSchedule',
                action: 'update',

              };
              dataWithId['vehicleValue'] = dataWithId.vehicleId
              console.log(dataWithId.vehicleId)
              dataWithId['date'] = dataWithId.startDate;
              this.odometerService.updateVehicleMaster(dataWithId, 'update', activityObj);
            }
          });
        }
        this.toasterService.closeLoader();
        this.toasterService.success(`${formData.title}` + ' Trip Updated');
        return true;
      })
      .catch(error => {
        console.error('tripSchedule error', error);
        this.toasterService.showToasterWithAction(
          'tripSchedule Update Failed',
          'Ok'
        );
        return false;
      });
  }

  getTripSchedulById(id: string): Observable<DocumentData | null> {
    return from(this.backendService.getDocument('tripSchedule', id));
  }

  removeProperty(obj: any, property: string): void {
    delete obj[property];
  }

  getCopyTrips() {
    this.tripInformation$ = this.backendService.getCollection('tripSchedule').pipe(
      map(trips => trips
        // .map(trip => trip['routeDetails'])
        .filter(route => route !== null && route !== undefined && route['title'] !== '' && route['title'] !== null && route['title'] !== undefined && route['routeDetails'] !== null && route['routeDetails'] !== undefined)
        .sort((a: any, b: any) => a?.title?.localeCompare(b?.title))
      ) // Extracts only routeDetails from each trip
    );
    return this.tripInformation$;
  }
  getRouteInformation() {
    this.tripInformation$ = this.backendService.getCollection('tripSchedule').pipe(
      map(trips => trips
        .map(trip => trip['routeDetails'])
        .filter(route => route !== null && route !== undefined && route.origin !== '')
        .sort((a: any, b: any) => a?.origin?.placeName?.localeCompare(b?.origin?.placeName))
      ) // Extracts only routeDetails from each trip
    );
    return this.tripInformation$;
  }

  getRouteById(id: string): Observable<DocumentData | null> {
    return from(this.backendService.getDocument('routeDetails', id));
  }
  async createRoute(formData: any) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'routeDetails',
      action: 'create',
      title: '',
    };

    return this.backendService
      .addDocumentNew('routeDetails', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        this.toasterService.closeLoader();
        this.toasterService.success('Route Details Created');
        return true;
      })
      .catch(error => {
        this.toasterService.showToasterWithAction(
          'Route Details Creation Failed',
          'Ok'
        );
        return false;
      });

  }

  async addExpenseCategory(formData: any) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'expenseCategory',
      action: 'create',
      title: '',
    };
    return await this.backendService
      .addDocumentNew('tripFinancialCategories', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        this.toasterService.closeLoader();
        this.toasterService.success('Expense Category Created');
        return true;
      })
      .catch(error => {
        this.toasterService.showToasterWithAction(
          'Expense Category Creation Failed',
          'Ok'
        );
        return false;
      });
  }
}
