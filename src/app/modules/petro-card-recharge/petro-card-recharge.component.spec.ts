import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PetroCardRechargeComponent } from './petro-card-recharge.component';

describe('PetroCardRechargeComponent', () => {
  let component: PetroCardRechargeComponent;
  let fixture: ComponentFixture<PetroCardRechargeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [PetroCardRechargeComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PetroCardRechargeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
