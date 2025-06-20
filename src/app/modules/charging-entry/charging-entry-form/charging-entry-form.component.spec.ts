import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ChargingEntryFormComponent } from './charging-entry-form.component';

describe('ChargingEntryFormComponent', () => {
  let component: ChargingEntryFormComponent;
  let fixture: ComponentFixture<ChargingEntryFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ChargingEntryFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ChargingEntryFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
