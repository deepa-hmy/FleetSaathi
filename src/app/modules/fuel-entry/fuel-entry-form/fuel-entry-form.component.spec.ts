import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FuelEntryFormComponent } from './fuel-entry-form.component';

describe('FuelEntryFormComponent', () => {
  let component: FuelEntryFormComponent;
  let fixture: ComponentFixture<FuelEntryFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [FuelEntryFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(FuelEntryFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
