import { TestBed } from '@angular/core/testing';

import { DocumentRenewalService } from './document-renewal.service';

describe('DocumentRenewalService', () => {
  let service: DocumentRenewalService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(DocumentRenewalService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
