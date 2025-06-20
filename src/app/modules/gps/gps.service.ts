import { Injectable } from '@angular/core';
import { where } from '@angular/fire/firestore';
import { BackendService } from 'src/app/shared/services/backend.service';

@Injectable({
  providedIn: 'root'
})
export class GpsService {

  constructor(private backendService:BackendService) { }

  getAllLoggedInDriver(){
    let query = [where('isLogin', '==', true),where('type', '==', 'driver')];
    return this.backendService.getCollection('users',query);
  }

  getAllOngoingTrip(){
    let query = [where('tripType', '==', 'tripActual'),where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
    return this.backendService.getCollection('tripSchedule',query);
  }
}
