import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreRetreadingInFormComponent } from './tyre-retreading-in-form.component';

describe('TyreRetreadingInFormComponent', () => {
  let component: TyreRetreadingInFormComponent;
  let fixture: ComponentFixture<TyreRetreadingInFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreRetreadingInFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreRetreadingInFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
