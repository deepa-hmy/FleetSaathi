import { TestBed } from '@angular/core/testing';

import { FaultItemsService } from './fault-items.service';

describe('FaultItemsService', () => {
  let service: FaultItemsService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FaultItemsService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
