import { TestBed } from '@angular/core/testing';

import { InspectionItemMasterService } from './inspection-item-master.service';

describe('InspectionItemMasterService', () => {
  let service: InspectionItemMasterService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(InspectionItemMasterService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
