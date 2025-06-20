import { TestBed } from '@angular/core/testing';

import { VehicleDashboardService } from './vehicle-dashboard.service';

describe('VehicleDashboardService', () => {
  let service: VehicleDashboardService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(VehicleDashboardService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
