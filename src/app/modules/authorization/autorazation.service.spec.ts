import { TestBed } from '@angular/core/testing';

import { AutorazationService } from './autorazation.service';

describe('AutorazationService', () => {
  let service: AutorazationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AutorazationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
