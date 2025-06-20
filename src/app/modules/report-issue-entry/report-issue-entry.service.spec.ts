import { TestBed } from '@angular/core/testing';

import { ReportIssueEntryService } from './report-issue-entry.service';

describe('ReportIssueEntryService', () => {
  let service: ReportIssueEntryService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ReportIssueEntryService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
