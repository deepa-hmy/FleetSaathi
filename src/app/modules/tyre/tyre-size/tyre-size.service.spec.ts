import { TestBed } from '@angular/core/testing';

import { TyreSizeService } from './tyre-size.service';

describe('TyreSizeService', () => {
  let service: TyreSizeService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TyreSizeService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
