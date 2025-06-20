import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VehicleEmployeeListComponent } from './vehicle-employee-list.component';

describe('VehicleEmployeeListComponent', () => {
  let component: VehicleEmployeeListComponent;
  let fixture: ComponentFixture<VehicleEmployeeListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ VehicleEmployeeListComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VehicleEmployeeListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
