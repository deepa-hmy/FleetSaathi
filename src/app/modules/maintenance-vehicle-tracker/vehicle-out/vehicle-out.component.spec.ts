import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VehicleOutComponent } from './vehicle-out.component';

describe('VehicleOutComponent', () => {
  let component: VehicleOutComponent;
  let fixture: ComponentFixture<VehicleOutComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ VehicleOutComponent ]
    })
    
    .compileComponents();

    fixture = TestBed.createComponent(VehicleOutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
