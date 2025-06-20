import { TestBed } from '@angular/core/testing';

import { EmaiWorkerService } from './email-worker.service';

describe('EmaiWorkerService', () => {
  let service: EmaiWorkerService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(EmaiWorkerService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
