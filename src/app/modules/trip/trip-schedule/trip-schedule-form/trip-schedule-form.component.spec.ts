import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TripScheduleFormComponent } from './trip-schedule-form.component';

describe('TripScheduleFormComponent', () => {
  let component: TripScheduleFormComponent;
  let fixture: ComponentFixture<TripScheduleFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TripScheduleFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TripScheduleFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
