import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VehicleOutFormComponent } from './vehicle-out-form.component';

describe('VehicleOutFormComponent', () => {
  let component: VehicleOutFormComponent;
  let fixture: ComponentFixture<VehicleOutFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ VehicleOutFormComponent ]
    })
    .compileComponents();
    

    fixture = TestBed.createComponent(VehicleOutFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
