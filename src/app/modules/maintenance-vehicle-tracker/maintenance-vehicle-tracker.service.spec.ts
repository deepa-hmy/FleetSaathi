import { TestBed } from '@angular/core/testing';

import { MaintenanceVehicleTrackerService } from './maintenance-vehicle-tracker.service';

describe('MaintenanceVehicleTrackerService', () => {
  let service: MaintenanceVehicleTrackerService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MaintenanceVehicleTrackerService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

