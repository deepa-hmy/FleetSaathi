import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PetroCardComponent } from './petro-card.component';

describe('PetroCardComponent', () => {
  let component: PetroCardComponent;
  let fixture: ComponentFixture<PetroCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [PetroCardComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PetroCardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
