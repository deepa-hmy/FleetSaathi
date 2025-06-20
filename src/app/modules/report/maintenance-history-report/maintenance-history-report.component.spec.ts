import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MaintenanceHistoryReportComponent } from './maintenance-history-report.component';

describe('MaintenanceHistoryReportComponent', () => {
  let component: MaintenanceHistoryReportComponent;
  let fixture: ComponentFixture<MaintenanceHistoryReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [MaintenanceHistoryReportComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(MaintenanceHistoryReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
