import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DocumentScheduleEntryFormComponent } from './document-schedule-entry-form.component';

describe('DocumentScheduleEntryFormComponent', () => {
  let component: DocumentScheduleEntryFormComponent;
  let fixture: ComponentFixture<DocumentScheduleEntryFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ DocumentScheduleEntryFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DocumentScheduleEntryFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
