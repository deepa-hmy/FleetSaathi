import { TestBed } from '@angular/core/testing';

import { IssueDashboardService } from './issue-dashboard.service';

describe('IssueDashboardService', () => {
  let service: IssueDashboardService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(IssueDashboardService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
