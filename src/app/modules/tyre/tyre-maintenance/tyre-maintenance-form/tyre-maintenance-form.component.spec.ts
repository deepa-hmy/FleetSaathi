import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreMaintenanceFormComponent } from './tyre-maintenance-form.component';

describe('TyreMaintenanceFormComponent', () => {
  let component: TyreMaintenanceFormComponent;
  let fixture: ComponentFixture<TyreMaintenanceFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreMaintenanceFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreMaintenanceFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
