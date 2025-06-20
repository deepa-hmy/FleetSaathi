import { TestBed } from '@angular/core/testing';

import { TyreInspectionService } from './tyre-inspection.service';

describe('TyreInspectionService', () => {
  let service: TyreInspectionService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TyreInspectionService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
