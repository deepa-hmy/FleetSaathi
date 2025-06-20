import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ChargingEntryComponent } from './charging-entry.component';

describe('ChargingEntryComponent', () => {
  let component: ChargingEntryComponent;
  let fixture: ComponentFixture<ChargingEntryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ChargingEntryComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ChargingEntryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
