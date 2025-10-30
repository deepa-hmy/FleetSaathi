import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FasttagRechargeComponent } from './fasttag-recharge.component';

describe('FasttagRechargeComponent', () => {
  let component: FasttagRechargeComponent;
  let fixture: ComponentFixture<FasttagRechargeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ FasttagRechargeComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FasttagRechargeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
