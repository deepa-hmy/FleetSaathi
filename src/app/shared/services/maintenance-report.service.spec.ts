import { TestBed } from '@angular/core/testing';

import { MaintenanceReportService } from './maintenance-report.service';

describe('MaintenanceReportService', () => {
  let service: MaintenanceReportService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MaintenanceReportService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
