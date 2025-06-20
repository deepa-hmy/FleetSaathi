import { inject, Injectable } from '@angular/core';
import { DocumentData, Firestore, query,where } from '@angular/fire/firestore';
import { Functions } from '@angular/fire/functions';
import {
  Observable,
  catchError,
  forkJoin,
  from,
  map,
  of,
  switchMap,
  tap,
} from 'rxjs';
import { BackendService } from 'src/app/shared/services/backend.service';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';

@Injectable({
  providedIn: 'root',
})
export class VehicleDashboardService {
  db: Firestore = inject(Firestore); // inject Cloud Firestore
  functions: Functions = inject(Functions);
  fuelTypes$: any;

  constructor(
    private backendService: BackendService,
    public vtmService: VehicleTypeMasterService
  ) { }
  getVehicleList(): Observable<any[]> {
    let query = [where('status', '==', 'Active'),where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
    return this.backendService.getCollection('vehicleMaster',query).pipe(
      tap((vehicles: any[]) => console.log('Fetched vehicles:', vehicles)), // Log fetched vehicles
      switchMap((vehicles: any[]) => {
        if (!vehicles || vehicles.length === 0) {
          console.warn('No vehicles found.');
          return of([]); // Return an empty array if no vehicles
        }
        const vehicleTypeObservables = vehicles.map(vehicle => {
          // console.log('Fetching vehicle type for:', vehicle.vehicleTypeMaster);
          return from(
            this.vtmService.getVehicleTypeMaster(vehicle.vehicleTypeMaster)
          ).pipe(
            tap(vehicleType => {
              // console.log(
              //   'Vehicle type fetched for:',
              //   vehicle.vehicleTypeMaster,
              //   ' => ',
              //   vehicleType
              // );
            }),
            map(vehicleType => ({
              ...vehicle,
              vehicleTypeMaster: vehicleType || null,
            }))
          );
        });
        return forkJoin(vehicleTypeObservables);
      }),
      catchError(error => {
        console.error('Error in getVehicleList:', error);
        return of([]);
      })
    );
  }

  getVehicleCategories(): Observable<string[]> {
    return this.backendService.getCollection('vehicleCategories').pipe(
      map((data: DocumentData[]) => {
        return data.map(val => val['value']);
      })
    );
  }

  getVehicleFuelType(): Observable<string[]> {
    return this.backendService.getCollection('fuelTypes').pipe(
      map((data: DocumentData[]) => {
        return data.map(val => val['value']);
      })
    );
  }


  getvehicleMaster() {
    return this.backendService.getCollection('vehicleMaster');
  }
  

}
