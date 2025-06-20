import { TestBed } from '@angular/core/testing';

import { DocAllocationService } from './doc-allocation.service';

describe('DocAllocationService', () => {
  let service: DocAllocationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(DocAllocationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
