import { TestBed } from '@angular/core/testing';

import { FlexibledashboardService } from './flexibledashboard.service';

describe('FlexibledashboardService', () => {
  let service: FlexibledashboardService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FlexibledashboardService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
