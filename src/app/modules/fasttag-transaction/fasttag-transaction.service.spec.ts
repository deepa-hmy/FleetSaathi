import { TestBed } from '@angular/core/testing';

import { FasttagTransactionService } from './fasttag-transaction.service';

describe('FasttagTransactionService', () => {
  let service: FasttagTransactionService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FasttagTransactionService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
