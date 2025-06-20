import { TestBed } from '@angular/core/testing';

import { PetroCardRechargeService } from './petro-card-recharge.service';

describe('PetroCardRechargeService', () => {
  let service: PetroCardRechargeService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PetroCardRechargeService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
