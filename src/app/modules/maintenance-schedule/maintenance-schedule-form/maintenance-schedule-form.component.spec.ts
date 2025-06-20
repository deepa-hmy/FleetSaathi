import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MaintenanceScheduleFormComponent } from './maintenance-schedule-form.component';

describe('MaintenanceScheduleFormComponent', () => {
  let component: MaintenanceScheduleFormComponent;
  let fixture: ComponentFixture<MaintenanceScheduleFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [MaintenanceScheduleFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(MaintenanceScheduleFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
