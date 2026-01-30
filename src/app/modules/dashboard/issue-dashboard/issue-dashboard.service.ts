import { Injectable } from '@angular/core';
import { BackendService } from 'src/app/shared/services/backend.service';

@Injectable({
  providedIn: 'root',
})
export class IssueDashboardService {
  constructor(public backendService: BackendService) {}

  async getAllIssueProgressUpdates() {
    return await this.backendService.getPopulateDocument(
      'issueProgressUpdates'
    ).then((data: any) => data);
  }
 getAllIssueProgressUpdates$() {
  return this.backendService.getCollection('issueProgressUpdates');
}
}
