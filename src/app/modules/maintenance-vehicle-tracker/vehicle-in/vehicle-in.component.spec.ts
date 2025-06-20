import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VehicleInComponent } from './vehicle-in.component';

describe('VehicleInComponent', () => {
  let component: VehicleInComponent;
  let fixture: ComponentFixture<VehicleInComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ VehicleInComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VehicleInComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });
  

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
