import { TestBed } from '@angular/core/testing';

import { InspectionScheduleService } from './inspection-schedule.service';

describe('InspectionScheduleService', () => {
  let service: InspectionScheduleService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(InspectionScheduleService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
