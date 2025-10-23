import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FasttagRechargeFormComponent } from './fasttag-recharge-form.component';

describe('FasttagRechargeFormComponent', () => {
  let component: FasttagRechargeFormComponent;
  let fixture: ComponentFixture<FasttagRechargeFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ FasttagRechargeFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FasttagRechargeFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
