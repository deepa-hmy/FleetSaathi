import { TestBed } from '@angular/core/testing';

import { TyreEntryService } from './tyre-entry.service';

describe('TyreEntryService', () => {
  let service: TyreEntryService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TyreEntryService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
