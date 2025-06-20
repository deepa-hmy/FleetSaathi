import { TestBed } from '@angular/core/testing';

import { VehicleUserAssociationService } from './vehicle-user-association.service';

describe('VehicleUserAssociationService', () => {
  let service: VehicleUserAssociationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(VehicleUserAssociationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
