import { TestBed } from '@angular/core/testing';

import { VehicleServiceEntryService } from './vehicle-service-entry.service';

describe('VehicleServiceEntryService', () => {
  let service: VehicleServiceEntryService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(VehicleServiceEntryService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
