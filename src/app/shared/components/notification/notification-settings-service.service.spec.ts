import { TestBed } from '@angular/core/testing';

import { NotificationSettingsServiceService } from './notification-settings-service.service';

describe('NotificationSettingsServiceService', () => {
  let service: NotificationSettingsServiceService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(NotificationSettingsServiceService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
