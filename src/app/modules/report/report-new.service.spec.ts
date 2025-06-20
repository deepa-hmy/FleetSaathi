import { TestBed } from '@angular/core/testing';

import { ReportNewService } from './report-new.service';

describe('ReportNewService', () => {
  let service: ReportNewService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ReportNewService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
