import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreRetreadingOutFormComponent } from './tyre-retreading-out-form.component';

describe('TyreRetreadingOutFormComponent', () => {
  let component: TyreRetreadingOutFormComponent;
  let fixture: ComponentFixture<TyreRetreadingOutFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreRetreadingOutFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreRetreadingOutFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
