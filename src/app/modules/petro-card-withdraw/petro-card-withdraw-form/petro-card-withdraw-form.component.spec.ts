import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PetroCardWithdrawFormComponent } from './petro-card-withdraw-form.component';

describe('PetroCardWithdrawFormComponent', () => {
  let component: PetroCardWithdrawFormComponent;
  let fixture: ComponentFixture<PetroCardWithdrawFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ PetroCardWithdrawFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PetroCardWithdrawFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
