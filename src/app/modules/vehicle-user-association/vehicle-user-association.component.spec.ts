import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VehicleUserAssociationComponent } from './vehicle-user-association.component';

describe('VehicleUserAssociationComponent', () => {
  let component: VehicleUserAssociationComponent;
  let fixture: ComponentFixture<VehicleUserAssociationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ VehicleUserAssociationComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VehicleUserAssociationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
