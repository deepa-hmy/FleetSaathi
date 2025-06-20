import { TestBed } from '@angular/core/testing';

import { VehicleTypeMasterService } from './vehicle-type-master.service';

describe('VehicleTypeMasterService', () => {
  let service: VehicleTypeMasterService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(VehicleTypeMasterService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
