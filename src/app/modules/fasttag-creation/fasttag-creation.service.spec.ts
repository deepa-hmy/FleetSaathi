import { TestBed } from '@angular/core/testing';

import { FasttagCreationService } from './fasttag-creation.service';

describe('FasttagCreationService', () => {
  let service: FasttagCreationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FasttagCreationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
