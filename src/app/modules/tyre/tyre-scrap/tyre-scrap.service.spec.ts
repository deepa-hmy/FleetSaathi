import { TestBed } from '@angular/core/testing';

import { TyreScrapService } from './tyre-scrap.service';

describe('TyreScrapService', () => {
  let service: TyreScrapService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TyreScrapService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
