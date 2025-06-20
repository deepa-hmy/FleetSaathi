import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreInspectionComponent } from './tyre-inspection.component';

describe('TyreInspectionComponent', () => {
  let component: TyreInspectionComponent;
  let fixture: ComponentFixture<TyreInspectionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreInspectionComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreInspectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
