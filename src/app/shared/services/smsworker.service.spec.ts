import { TestBed } from '@angular/core/testing';

import { SMSWorkerService } from './smsworker.service';

describe('SMSWorkerService', () => {
  let service: SMSWorkerService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SMSWorkerService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
