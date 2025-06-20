import { TestBed } from '@angular/core/testing';

import { TyreSellService } from './tyre-sell.service';

describe('TyreSellService', () => {
  let service: TyreSellService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TyreSellService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
