import { TestBed } from '@angular/core/testing';

import { TyreRetreadingService } from './tyre-retreading.service';

describe('TyreRetreadingService', () => {
  let service: TyreRetreadingService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TyreRetreadingService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
