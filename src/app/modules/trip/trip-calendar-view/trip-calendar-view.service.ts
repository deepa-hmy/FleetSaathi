import { Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { TripSchedule } from 'src/app/shared/interfaces/trip-schedule';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { BackendService } from 'src/app/shared/services/backend.service';

@Injectable({
  providedIn: 'root',
})
export class TripCalendarViewService {
  constructor(private backendService: BackendService) { }

  getAllTrips(): Observable<TripSchedule[]> {
    // return this.backendService.getCollection<TripSchedule>('tripSchedule');
    return this.backendService.getCollection<TripSchedule>('tripSchedule');
  }
  getVehicles() {
    // return this.backendService.getCollection<VehicleMaster>('vehicleMaster');
    return this.backendService.getAllVehicleMasterOfLoggedInUser()
  }

  getVehicleById(vehicleID: string) {
    return this.backendService.getDocument<VehicleMaster>(
      'vehicleMaster',
      vehicleID
    );
  }
  getEmployees(): Observable<EmployeeMaster[]> {
    return this.backendService.getCollection<EmployeeMaster>('employeeMaster');
  }
}
