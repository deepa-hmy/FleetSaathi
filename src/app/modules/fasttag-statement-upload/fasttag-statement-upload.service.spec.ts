import { TestBed } from '@angular/core/testing';

import { FasttagStatementUploadService } from './fasttag-statement-upload.service';

describe('FasttagStatementUploadService', () => {
  let service: FasttagStatementUploadService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FasttagStatementUploadService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
