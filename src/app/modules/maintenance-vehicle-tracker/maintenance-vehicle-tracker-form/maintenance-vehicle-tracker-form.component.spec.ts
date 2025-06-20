import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MaintenanceVehicleTrackerFormComponent } from './maintenance-vehicle-tracker-form.component';

describe('MaintenanceVehicleTrackerFormComponent', () => {
  let component: MaintenanceVehicleTrackerFormComponent;
  let fixture: ComponentFixture<MaintenanceVehicleTrackerFormComponent>;

  
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ MaintenanceVehicleTrackerFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MaintenanceVehicleTrackerFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
