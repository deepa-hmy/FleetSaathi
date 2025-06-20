import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AssignPetroCardComponent } from './assign-petro-card.component';

describe('AssignPetroCardComponent', () => {
  let component: AssignPetroCardComponent;
  let fixture: ComponentFixture<AssignPetroCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AssignPetroCardComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AssignPetroCardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
