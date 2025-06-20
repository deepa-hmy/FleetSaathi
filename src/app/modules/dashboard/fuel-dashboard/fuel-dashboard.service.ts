import { inject, Injectable } from '@angular/core';
import { Firestore } from '@angular/fire/firestore';
import { Functions } from '@angular/fire/functions';
import {
  Observable,
  tap,
  switchMap,
  of,
  forkJoin,
  catchError,
  from,
  map,
} from 'rxjs';
import { BackendService } from 'src/app/shared/services/backend.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { FuelEntryMaster } from 'src/app/shared/interfaces/fuel-entry';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { VendorMasterService } from '../../vendor-master/vendor-master.service';

@Injectable({
  providedIn: 'root',
})
export class FuelDashboardService {
  db: Firestore = inject(Firestore); // inject Cloud Firestore
  functions: Functions = inject(Functions);

  constructor(
    private backendService: BackendService,
    public vehicleMasterService: VehicleRegisterService,
    public vtmService: VehicleTypeMasterService,
    public vendorMasterService: VendorMasterService
  ) { }

  getFuelRecords(): Observable<any[]> {
    return this.backendService.getCollection('fuelEntryMaster').pipe(
      switchMap((data: any[]) => {
        if (!data || data.length === 0) {
          return of([]);
        }
        const data2 = data.filter((x) => x.status === "Active")
        const originalArray: any = data2 as FuelEntryMaster[];
        const transformedArray = originalArray.flatMap((originalData: any) => {
          return originalData.itemList.map((item: any) => {
            return {
              ...item,
              fuelType:
                originalData.formType === 'vehicle'
                  ? originalData.fuelType
                  : item.fuelType,
              referenceDate: originalData.referenceDate,
              referenceNumber: originalData.referenceNumber,
              isSample: originalData.isSample,
              vehicleValue:
                originalData.formType === 'vehicle'
                  ? originalData.vehicleValue
                  : item.vehicleNo,
              fuelDate: item.fuelDate,
              fuelTime: item.fuelTime,
              formType: originalData.formType,
              driverValue:
                originalData.formType === 'vehicle'
                  ? originalData.driverValue
                  : item.driverName,
              fuelValue:
                originalData.formType === 'vehicle'
                  ? item.fuelStation
                  : originalData.fuelValue,
              id: originalData.id,
            };
          });
        });
        const vehicleObservables = transformedArray.map((vehicle: any) => {
          const vehicleMasterObservable = this.vehicleMasterService.getVehicleMaster(vehicle?.vehicleValue);
          const fuelMasterObservable = this.vendorMasterService.getVendorMaster(vehicle?.fuelValue)
          return forkJoin([vehicleMasterObservable, fuelMasterObservable]).pipe(
            switchMap(async ([vehicleMaster, fuelMaster]) => {
              const vehicleTypeMaster =
                await this.vtmService.getVehicleTypeMaster(
                  vehicleMaster?.['vehicleTypeMaster']
                );
              return {
                ...vehicle,
                vehicleValue: {
                  ...vehicleMaster,
                  vehicleTypeMaster: vehicleTypeMaster || null,
                },
                fuelValue: fuelMaster
              };
            })
          );
        });
        return forkJoin(vehicleObservables) as Observable<any[]>;
        // const vehicleObservables = transformedArray.map((vehicle: any) => {
        //   return from(
        //     this.vehicleMasterService.getVehicleMaster(vehicle?.vehicleValue)
        //   ).pipe(
        //     switchMap(async vehicleMaster => {
        //       const vehicleTypeMaster =
        //         await this.vtmService.getVehicleTypeMaster(
        //           vehicleMaster?.['vehicleTypeMaster']
        //         );
        //       return {
        //         ...vehicle,
        //         vehicleValue: {
        //           ...vehicleMaster,
        //           vehicleTypeMaster: vehicleTypeMaster || null,
        //         },
        //       };
        //     })
        //   );
        // });
        // return forkJoin(vehicleObservables) as Observable<any[]>;
      }),
      catchError(error => {
        console.error('Error in getVehicleList:', error);
        return of([]);
      })
    );
  }
}