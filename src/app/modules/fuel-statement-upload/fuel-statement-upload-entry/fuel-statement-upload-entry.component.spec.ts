import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FuelStatementUploadEntryComponent } from './fuel-statement-upload-entry.component';

describe('FuelStatementUploadEntryComponent', () => {
  let component: FuelStatementUploadEntryComponent;
  let fixture: ComponentFixture<FuelStatementUploadEntryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ FuelStatementUploadEntryComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FuelStatementUploadEntryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
