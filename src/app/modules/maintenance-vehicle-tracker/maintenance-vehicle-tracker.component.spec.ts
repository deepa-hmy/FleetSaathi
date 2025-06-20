import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MaintenanceVehicleTrackerComponent } from './maintenance-vehicle-tracker.component';

describe('MaintenanceVehicleTrackerComponent', () => {
  let component: MaintenanceVehicleTrackerComponent;
  let fixture: ComponentFixture<MaintenanceVehicleTrackerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ MaintenanceVehicleTrackerComponent ]
    })
    .compileComponents();

    
    fixture = TestBed.createComponent(MaintenanceVehicleTrackerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
