import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ReportIssueEntryFormComponent } from './report-issue-entry-form.component';

describe('ReportIssueEntryFormComponent', () => {
  let component: ReportIssueEntryFormComponent;
  let fixture: ComponentFixture<ReportIssueEntryFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ReportIssueEntryFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ReportIssueEntryFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
