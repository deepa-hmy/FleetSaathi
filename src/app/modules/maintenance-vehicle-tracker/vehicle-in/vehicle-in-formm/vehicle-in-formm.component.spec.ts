import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VehicleInFormComponent } from './vehicle-in-formm.component';

describe('VehicleInFormmComponent', () => {
  let component: VehicleInFormComponent;
  let fixture: ComponentFixture<VehicleInFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ VehicleInFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VehicleInFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });
  

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
