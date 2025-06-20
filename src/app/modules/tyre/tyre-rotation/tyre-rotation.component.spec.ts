import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreRotationComponent } from './tyre-rotation.component';

describe('TyreRotationComponent', () => {
  let component: TyreRotationComponent;
  let fixture: ComponentFixture<TyreRotationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreRotationComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreRotationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
