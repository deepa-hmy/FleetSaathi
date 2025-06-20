import { TestBed } from '@angular/core/testing';

import { DocumentScheduleService } from './document-schedule.service';

describe('DocumentScheduleService', () => {
  let service: DocumentScheduleService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(DocumentScheduleService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
