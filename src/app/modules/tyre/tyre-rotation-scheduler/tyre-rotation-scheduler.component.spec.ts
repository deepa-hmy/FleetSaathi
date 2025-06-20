import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreRotationSchedulerComponent } from './tyre-rotation-scheduler.component';

describe('TyreRotationSchedulerComponent', () => {
  let component: TyreRotationSchedulerComponent;
  let fixture: ComponentFixture<TyreRotationSchedulerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreRotationSchedulerComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreRotationSchedulerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
