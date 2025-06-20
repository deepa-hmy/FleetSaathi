import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreMaintenanceComponent } from './tyre-maintenance.component';

describe('TyreMaintenanceComponent', () => {
  let component: TyreMaintenanceComponent;
  let fixture: ComponentFixture<TyreMaintenanceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreMaintenanceComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreMaintenanceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
