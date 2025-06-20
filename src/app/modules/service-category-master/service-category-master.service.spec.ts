import { TestBed } from '@angular/core/testing';

import { ServiceCategoryMasterService } from './service-category-master.service';

describe('ServiceCategoryMasterService', () => {
  let service: ServiceCategoryMasterService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ServiceCategoryMasterService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
