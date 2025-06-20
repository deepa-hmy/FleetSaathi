import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InspectionScheuleComponent } from './inspection-schedule.component';

describe('InspectionScheuleComponent', () => {
  let component: InspectionScheuleComponent;
  let fixture: ComponentFixture<InspectionScheuleComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [InspectionScheuleComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(InspectionScheuleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
