import { Injectable } from '@angular/core';
import {
  DocumentData,
  DocumentReference,
  where,
} from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root'
})
export class SubscriptionPackageService {
  dynamicNav$: Observable<DocumentData[]>;
  constructor(
     private backendService: BackendService,
    private toasterService: ToasterService) { }


   getDynamicNav() {
    return this.backendService.getAccessPagesByUserId();
     }


  getMasterFeaturesWithPagesData(){
   return this.backendService.getMasterFeaturesWithPagesData();
   }
}
