import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DocumentScheduleComponent } from './document-schedule.component';

describe('DocumentScheduleComponent', () => {
  let component: DocumentScheduleComponent;
  let fixture: ComponentFixture<DocumentScheduleComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ DocumentScheduleComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DocumentScheduleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
