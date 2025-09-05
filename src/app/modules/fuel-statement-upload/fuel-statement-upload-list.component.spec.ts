import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FuelStatementUploadListComponent } from './fuel-statement-upload-list.component';

describe('FuelStatementUploadListComponent', () => {
  let component: FuelStatementUploadListComponent;
  let fixture: ComponentFixture<FuelStatementUploadListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ FuelStatementUploadListComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FuelStatementUploadListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
