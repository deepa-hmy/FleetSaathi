import { ComponentFixture, TestBed } from '@angular/core/testing';

import { IssueTrackerFormComponent } from './issue-tracker-form.component';

describe('IssueTrackerFormComponent', () => {
  let component: IssueTrackerFormComponent;
  let fixture: ComponentFixture<IssueTrackerFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [IssueTrackerFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(IssueTrackerFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
