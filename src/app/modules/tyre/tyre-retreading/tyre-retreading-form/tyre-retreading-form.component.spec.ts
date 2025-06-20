import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreRetreadingFormComponent } from './tyre-retreading-form.component';

describe('TyreRetreadingFormComponent', () => {
  let component: TyreRetreadingFormComponent;
  let fixture: ComponentFixture<TyreRetreadingFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreRetreadingFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreRetreadingFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
