import { TestBed } from '@angular/core/testing';

import { TyreRotationService } from './tyre-rotation.service';

describe('TyreRotationService', () => {
  let service: TyreRotationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TyreRotationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
