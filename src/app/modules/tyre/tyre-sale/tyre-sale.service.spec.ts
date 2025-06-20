import { TestBed } from '@angular/core/testing';

import { TyreSaleService } from './tyre-sale.service';

describe('TyreSaleService', () => {
  let service: TyreSaleService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TyreSaleService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
