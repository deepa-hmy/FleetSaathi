import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PetroCardWithdrawComponent } from './petro-card-withdraw.component';

describe('PetroCardWithdrawComponent', () => {
  let component: PetroCardWithdrawComponent;
  let fixture: ComponentFixture<PetroCardWithdrawComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ PetroCardWithdrawComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PetroCardWithdrawComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
