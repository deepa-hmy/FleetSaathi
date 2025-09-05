import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FuelStatementVerifyEntryComponent } from './fuel-statement-verify-entry.component';

describe('FuelStatementVerifyEntryComponent', () => {
  let component: FuelStatementVerifyEntryComponent;
  let fixture: ComponentFixture<FuelStatementVerifyEntryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ FuelStatementVerifyEntryComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FuelStatementVerifyEntryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
