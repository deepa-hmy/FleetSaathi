import { TestBed } from '@angular/core/testing';

import { FastTagService } from './fast-tag.service';

describe('FastTagService', () => {
  let service: FastTagService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FastTagService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
