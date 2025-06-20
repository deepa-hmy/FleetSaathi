import { TestBed } from '@angular/core/testing';

import { CloudFunctionConsumerService } from './cloud-function-consumer.service';

describe('CloudFunctionConsumerService', () => {
  let service: CloudFunctionConsumerService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CloudFunctionConsumerService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
