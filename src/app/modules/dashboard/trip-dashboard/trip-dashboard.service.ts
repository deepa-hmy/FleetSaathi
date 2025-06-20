import { Injectable } from '@angular/core';
import { DocumentData, where } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { BackendService } from 'src/app/shared/services/backend.service';

@Injectable({
  providedIn: 'root',
})
export class TripDashboardService {
tripInformation$: Observable<DocumentData[]>;
vehicleMaster$: Observable<DocumentData[]>;
  
  constructor(private backendService: BackendService) {}


  getTripInformation() {
    this.tripInformation$ =
      this.backendService.getCollection('tripSchedule');
    return this.tripInformation$;
  }

  getAllVehicleMaster() {
    this.vehicleMaster$ = this.backendService.getCollection('vehicleMaster');
    return this.vehicleMaster$;
  }
}
