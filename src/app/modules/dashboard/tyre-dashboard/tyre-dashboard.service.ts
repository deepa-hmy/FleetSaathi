import { Injectable } from '@angular/core';
import { where } from '@angular/fire/firestore';
import { BackendService } from 'src/app/shared/services/backend.service';

@Injectable({
  providedIn: 'root'
})
export class TyreDashboardService {

  constructor(private backendService:BackendService) { }


  getAllTyreData() {
    let queries = [where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']) ]
    // ,where('tyreStatus', '==', 'Active')];
    return this.backendService.getCollection('tyreEntry', queries);
  }
  getAllTyreScrap() {
    let queries = [
      where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])
    ];
    return this.backendService.getCollection('tyreScrap', queries);
  }

  getAllTyreBrands() {
    return this.backendService.getCollection('tyreBrands');
  }

  getAllTyreModals() {
    return this.backendService.getCollection('tyreModals');
  }

  getAllTyreSize() {
    let queries = [where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']), where('status', '==', 'Active')];
    return this.backendService.getCollection('tyreSize', queries);
  }

  getAllLocation() {
    let queries = [where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']), where('status', '==', 'Active')];
    return this.backendService.getCollection('locationMaster', queries);
  }

}
