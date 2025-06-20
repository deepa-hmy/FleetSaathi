import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VehicleTypeMasterFormComponent } from './vehicle-type-master-form.component';

describe('VehicleTypeMasterFormComponent', () => {
  let component: VehicleTypeMasterFormComponent;
  let fixture: ComponentFixture<VehicleTypeMasterFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [VehicleTypeMasterFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(VehicleTypeMasterFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it(`should have as showLoader 'false'`, () => {
    expect(component.showLoader).toEqual(false);
  });
});
