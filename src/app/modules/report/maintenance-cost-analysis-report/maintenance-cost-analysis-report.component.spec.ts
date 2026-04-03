import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MaintenanceCostAnalysisReportComponent } from './maintenance-cost-analysis-report.component';

describe('MaintenanceCostAnalysisReportComponent', () => {
  let component: MaintenanceCostAnalysisReportComponent;
  let fixture: ComponentFixture<MaintenanceCostAnalysisReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [MaintenanceCostAnalysisReportComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(MaintenanceCostAnalysisReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});