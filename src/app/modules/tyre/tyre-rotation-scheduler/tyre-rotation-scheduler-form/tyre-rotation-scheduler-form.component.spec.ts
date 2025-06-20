import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreRotationSchedulerFormComponent } from './tyre-rotation-scheduler-form.component';

describe('TyreRotationSchedulerFormComponent', () => {
  let component: TyreRotationSchedulerFormComponent;
  let fixture: ComponentFixture<TyreRotationSchedulerFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreRotationSchedulerFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreRotationSchedulerFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
