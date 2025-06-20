import { TestBed } from '@angular/core/testing';

import { TyreMountUnmountService } from './tyre-mount-unmount.service';

describe('TyreMountUnmountService', () => {
  let service: TyreMountUnmountService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TyreMountUnmountService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
