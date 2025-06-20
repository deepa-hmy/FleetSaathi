import { TestBed } from '@angular/core/testing';

import { RolesBasedAuthService } from './roles-based-auth.service';

describe('RolesBasedAuthService', () => {
  let service: RolesBasedAuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(RolesBasedAuthService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
