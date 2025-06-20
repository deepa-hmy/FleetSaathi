import { TestBed } from '@angular/core/testing';

import { StockOutwardEntryService } from './inventory.service';

describe('StockOutwardEntryService', () => {
  let service: StockOutwardEntryService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(StockOutwardEntryService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
