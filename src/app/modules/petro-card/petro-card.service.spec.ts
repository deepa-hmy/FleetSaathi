import { TestBed } from '@angular/core/testing';

import { PetroCardService } from './petro-card.service';

describe('PetroCardService', () => {
  let service: PetroCardService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PetroCardService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
