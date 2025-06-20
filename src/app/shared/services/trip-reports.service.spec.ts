import { TestBed } from '@angular/core/testing';

import { TripReportsService } from './trip-reports.service';

describe('TripReportsService', () => {
  let service: TripReportsService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TripReportsService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
