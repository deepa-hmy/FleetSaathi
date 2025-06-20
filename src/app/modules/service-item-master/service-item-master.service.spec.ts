import { TestBed } from '@angular/core/testing';

import { ServiceItemMasterService } from './service-item-master.service';

describe('ServiceItemMasterService', () => {
  let service: ServiceItemMasterService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ServiceItemMasterService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
