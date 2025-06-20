import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TripCalendarViewComponent } from './trip-calendar-view.component';

describe('TripCalendarViewComponent', () => {
  let component: TripCalendarViewComponent;
  let fixture: ComponentFixture<TripCalendarViewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TripCalendarViewComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TripCalendarViewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
