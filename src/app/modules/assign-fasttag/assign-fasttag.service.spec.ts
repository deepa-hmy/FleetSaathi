import { TestBed } from '@angular/core/testing';

import { AssignFasttagService } from './assign-fasttag.service';

describe('AssignFasttagService', () => {
  let service: AssignFasttagService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AssignFasttagService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
