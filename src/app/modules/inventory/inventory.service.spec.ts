import { TestBed } from '@angular/core/testing';

import { StockInwardEntryService } from './inventory.service';

describe('StockInwardEntryService', () => {
  let service: StockInwardEntryService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(StockInwardEntryService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
