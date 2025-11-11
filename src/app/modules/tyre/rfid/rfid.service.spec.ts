import { TestBed } from '@angular/core/testing';

import { RFIDService } from './rfid.service';

describe('RFIDService', () => {
  let service: RFIDService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(RFIDService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
