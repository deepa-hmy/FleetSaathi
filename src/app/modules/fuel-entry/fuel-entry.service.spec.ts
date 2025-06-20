import { TestBed } from '@angular/core/testing';

import { FuelEntryService } from './fuel-entry.service';

describe('FuelEntryService', () => {
  let service: FuelEntryService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FuelEntryService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
