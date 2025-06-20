import { TestBed } from '@angular/core/testing';

import { TyreMaintenanceService } from './tyre-maintenance.service';

describe('TyreMaintenanceService', () => {
  let service: TyreMaintenanceService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TyreMaintenanceService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
