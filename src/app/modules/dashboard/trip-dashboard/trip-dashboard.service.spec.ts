import { TestBed } from '@angular/core/testing';

import { TripDashboardService } from './trip-dashboard.service';

describe('TripDashboardService', () => {
  let service: TripDashboardService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TripDashboardService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
