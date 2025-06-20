import { TestBed } from '@angular/core/testing';

import { VehicleRegisterService } from './vehicle-register.service';

describe('VehicleRegisterService', () => {
  let service: VehicleRegisterService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(VehicleRegisterService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
