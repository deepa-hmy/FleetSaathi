import { TestBed } from '@angular/core/testing';

import { OutWardDashboardService } from './out-ward-dashboard.service';

describe('OutWardDashboardService', () => {
  let service: OutWardDashboardService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(OutWardDashboardService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
