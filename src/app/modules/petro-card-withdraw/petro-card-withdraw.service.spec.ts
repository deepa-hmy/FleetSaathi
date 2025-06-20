import { TestBed } from '@angular/core/testing';

import { PetroCardWithdrawService } from './petro-card-withdraw.service';

describe('PetroCardWithdrawService', () => {
  let service: PetroCardWithdrawService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PetroCardWithdrawService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
