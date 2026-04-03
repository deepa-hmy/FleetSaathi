import { inject, Injectable } from '@angular/core';
import { collection, collectionData, Firestore, getDocs, where } from '@angular/fire/firestore';
import { forkJoin, map, of, switchMap } from 'rxjs';
import { BackendService } from 'src/app/shared/services/backend.service';

@Injectable({
  providedIn: 'root'
})
export class OutWardDashboardService {

  constructor(private backendService: BackendService) { }
  firestore: Firestore = inject(Firestore); // inject Cloud Firestore

  getAvailableStockData(warehouseId: string) {
    const AID = localStorage.getItem('AID');
    let collectionPath = 'accounts/' + AID + '/' + 'availableStock';

    const stockItemsRef = collection(this.firestore, `${collectionPath}/${warehouseId}/stockItems`);
    return collectionData(stockItemsRef, { idField: 'id' });
  }

  getAllLocationData() {
    let queries = [where('status', '==', 'Active'), where('isSampleMode', 'in', ['both', this.backendService.isSampleMode.value.isSampleMode]), where('locationType', 'array-contains', 'Warehouse')];
    return this.backendService.getCollection('locationMaster', queries);
  }

  getAllStockOutwardEntry() {
    const sampleMode = this.backendService.isSampleMode.value.isSampleMode;

    let queries = [
      where("isSampleMode", "in", ["both", sampleMode])
    ];

    return this.backendService.getCollection('stockOutwardEntry', queries);
  }

  getAllStockInwardToSid() {
    const sampleMode = this.backendService.isSampleMode.value.isSampleMode;

    let queries = [
      where("isSampleMode", "in", ["both", sampleMode])
    ];

    return this.backendService.getCollection('stockInwardEntry', queries);
  }
  getAllPartMaterialData() {
    return this.backendService.getCollection('partMaterialMaster');
  }

  getAllSupplierData() {

    const sampleMode = this.backendService.isSampleMode.value.isSampleMode;

    let queries = [
      where("isSampleMode", "in", ["both", sampleMode]),
      where("vendorService", "array-contains", "parts")
    ];

    return this.backendService.getCollection('vendorMaster', queries);
  }

  getAllEmployeeData() {

    const sampleMode = this.backendService.isSampleMode.value.isSampleMode;

    let queries = [
      where("isSampleMode", "in", ["both", sampleMode]),
      where("type", "==", "employee")
    ];

    return this.backendService.getCollection('employeeMaster', queries);
  }


  getAllVehicleData() {
    return this.backendService.getCollection('vehicleMaster');
  }

  getAllVehicleTypeMaster() {
    return this.backendService.getCollection('vehicleTypeMaster');
  }

  getAllVehicleCategories() {
    return this.backendService.getCollection('vehicleCategories');
  }
}
