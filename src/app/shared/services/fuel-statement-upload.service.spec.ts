import { TestBed } from '@angular/core/testing';

import { FuelStatementUploadService } from './fuel-statement-upload.service';

describe('FuelStatementUploadService', () => {
  let service: FuelStatementUploadService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FuelStatementUploadService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
