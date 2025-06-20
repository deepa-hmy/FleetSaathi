import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ReportIssueEntryComponent } from './report-issue-entry.component';

describe('ReportIssueEntryComponent', () => {
  let component: ReportIssueEntryComponent;
  let fixture: ComponentFixture<ReportIssueEntryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ReportIssueEntryComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ReportIssueEntryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
