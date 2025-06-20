import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PetroCardRechargeFormComponent } from './petro-card-recharge-form.component';

describe('PetroCardRechargeFormComponent', () => {
  let component: PetroCardRechargeFormComponent;
  let fixture: ComponentFixture<PetroCardRechargeFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [PetroCardRechargeFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PetroCardRechargeFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
