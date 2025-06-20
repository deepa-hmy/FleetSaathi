import { TestBed } from '@angular/core/testing';

import { MaintenanceTemplateService } from './maintenance-template.service';

describe('MaintenanceTemplateService', () => {
  let service: MaintenanceTemplateService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MaintenanceTemplateService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
