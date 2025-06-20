import { TestBed } from '@angular/core/testing';

import { UserRolesAssociationService } from './user-roles-association.service';

describe('UserRolesAssociationService', () => {
  let service: UserRolesAssociationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(UserRolesAssociationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
