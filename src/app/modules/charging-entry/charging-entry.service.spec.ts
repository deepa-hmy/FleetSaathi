import { TestBed } from '@angular/core/testing';

import { ChargingEntryService } from './charging-entry.service';

describe('ChargingEntryService', () => {
  let service: ChargingEntryService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ChargingEntryService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
