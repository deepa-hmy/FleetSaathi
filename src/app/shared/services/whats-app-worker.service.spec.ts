import { TestBed } from '@angular/core/testing';

import { WhatsAppWorkerService } from './whats-app-worker.service';

describe('WhatsAppWorkerService', () => {
  let service: WhatsAppWorkerService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(WhatsAppWorkerService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
