import { TestBed } from '@angular/core/testing';

import { RotationSchedulerService } from './rotation-scheduler.service';

describe('RotationSchedulerService', () => {
  let service: RotationSchedulerService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(RotationSchedulerService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
