import { TestBed } from '@angular/core/testing';

import { LabourJobMasterService } from './labour-job-master.service';

describe('LabourJobMasterService', () => {
  let service: LabourJobMasterService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(LabourJobMasterService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
