import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PetroCardFormComponent } from './petro-card-form.component';

describe('PetroCardFormComponent', () => {
  let component: PetroCardFormComponent;
  let fixture: ComponentFixture<PetroCardFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [PetroCardFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PetroCardFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
