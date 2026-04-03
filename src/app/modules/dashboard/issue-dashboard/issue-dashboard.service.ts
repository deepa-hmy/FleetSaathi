import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { BackendService } from 'src/app/shared/services/backend.service';

@Injectable({
  providedIn: 'root',
})
export class IssueDashboardService {
  constructor(public backendService: BackendService) {}

  async getAllIssueProgressUpdates() {
    return await this.backendService
      .getPopulateDocument('issueProgressUpdates')
      .then((data: any) => data || []);
  }

  getAllIssueProgressUpdates$() {
    return this.backendService.getCollection('issueProgressUpdates');
  }

  async getAllMaintenanceServiceEntry() {
  try {

    const data = await firstValueFrom(
      this.backendService.getCollection('maintenanceServiceEntry')
    );

    const safeData = Array.isArray(data) ? data : [];

    console.log("SERVICE ENTRY DATA", safeData);

    return safeData;

  } catch (e) {
    console.error("maintenanceServiceEntry fetch error", e);
    return [];
  }
}

  getAllMaintenanceServiceEntry$() {
    return this.backendService.getCollection('maintenanceServiceEntry');
  }
}