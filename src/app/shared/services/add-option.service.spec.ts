import { TestBed } from '@angular/core/testing';

import { AddOptionService } from './add-option.service';

describe('AddOptionService', () => {
  let service: AddOptionService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AddOptionService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
