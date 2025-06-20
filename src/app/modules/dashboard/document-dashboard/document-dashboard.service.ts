import { Injectable } from '@angular/core';
import { where } from '@angular/fire/firestore';
import { BackendService } from 'src/app/shared/services/backend.service';

@Injectable({
  providedIn: 'root'
})
export class DocumentDashboardService {

  constructor(private backendService: BackendService) { }


  getAllDocumentDashboard() {
    let queries = [where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']), where('status', '==', 'Active')];
    return this.backendService.getCollection('documentSchedule', queries);
  }

  getAllDocumentRenewalData() {
    let queries = [where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
    return this.backendService.getCollection('documentRenewal', queries);
  }

  getAllDocumentTiltes() {
    let queries = [where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']), where('status', '==', 'Active')];
    return this.backendService.getCollection('documentMaster', queries);
  }

}
