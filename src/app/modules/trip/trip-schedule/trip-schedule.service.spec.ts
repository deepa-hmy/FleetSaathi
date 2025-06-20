import { Injectable } from '@angular/core';
import {
  CollectionReference,
  DocumentReference,
  Query,
  QueryCompositeFilterConstraint,
  QueryConstraint,
  QueryFieldFilterConstraint,
  collection,
  getDocs,
  or,
  orderBy,
  query,
  where,
} from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { DocumentData } from '@angular/fire/firestore';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class TripScheduleService {
  vehicleMakes$: Observable<DocumentData[]>;
  vehicleModels$: Observable<DocumentData[]>;
  driverName$: Observable<DocumentData[]>;
  bodyTypes$: Observable<DocumentData[]>;
  engineTypes$: Observable<DocumentData[]>;
  fuelTypes$: Observable<DocumentData[]>;
  transmissionTypes$: Observable<DocumentData[]>;
  emissionStandards$: Observable<DocumentData[]>;
  axleConfigurations$: Observable<DocumentData[]>;
  vehicleTypeMaster$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    console.log('TripScheduleService init');
    this.initialize();
  }

  initialize() {
    this.getDriverName();
  }

  //vehicleMales
  /**
   * Gets the data for driver makes dropdown
   * @returns Observable of documents
   * @example
   * getDriverName().subscribe((document) => {
   * console.log('getDriverName', document);
   * });
   * */
  getDriverName() {
    this.driverName$ = this.backendService.getCollection('DriverName');
  }


  //bodyTypes
  /**
   * Gets the data for body types dropdown
   * @returns Observable of documents
   *
   */
  getBodyTypes() {
    this.bodyTypes$ = this.backendService.getCollection('bodyTypes');
  }

  //engineTypes
  /**
   * Gets the data for engine types dropdown
   *  @returns Observable of documents
   *
   */
  getEngineTypes() {
    this.engineTypes$ = this.backendService.getCollection('engineTypes');
  }
}
