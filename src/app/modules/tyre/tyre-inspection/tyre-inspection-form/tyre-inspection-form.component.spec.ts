import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreInspectionFormComponent } from './tyre-inspection-form.component';

describe('TyreInspectionFormComponent', () => {
  let component: TyreInspectionFormComponent;
  let fixture: ComponentFixture<TyreInspectionFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreInspectionFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreInspectionFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
