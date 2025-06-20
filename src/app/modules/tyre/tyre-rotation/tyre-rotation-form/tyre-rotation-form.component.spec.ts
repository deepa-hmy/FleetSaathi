import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreRotationFormComponent } from './tyre-rotation-form.component';

describe('TyreRotationFormComponent', () => {
  let component: TyreRotationFormComponent;
  let fixture: ComponentFixture<TyreRotationFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreRotationFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreRotationFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
