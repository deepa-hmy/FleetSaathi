import { Injectable } from '@angular/core';
import { BackendService } from 'src/app/shared/services/backend.service';

@Injectable({
  providedIn: 'root',
})
export class ServiceDashboardService {
  constructor(public backendService: BackendService) {}
}
