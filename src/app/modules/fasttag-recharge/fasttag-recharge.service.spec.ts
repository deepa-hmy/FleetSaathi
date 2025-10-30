import { TestBed } from '@angular/core/testing';

import { FasttagRechargeService } from './fasttag-recharge.service';

describe('FasttagRechargeService', () => {
  let service: FasttagRechargeService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FasttagRechargeService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
