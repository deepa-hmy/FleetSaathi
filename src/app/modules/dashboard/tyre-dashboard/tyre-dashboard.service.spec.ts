import { TestBed } from '@angular/core/testing';

import { TyreDashboardService } from './tyre-dashboard.service';

describe('TyreDashboardService', () => {
  let service: TyreDashboardService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TyreDashboardService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
