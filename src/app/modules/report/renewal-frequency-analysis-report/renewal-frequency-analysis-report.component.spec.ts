import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RenewalFrequencyAnalysisReportComponent } from './renewal-frequency-analysis-report.component';

describe('RenewalFrequencyAnalysisReportComponent', () => {
  let component: RenewalFrequencyAnalysisReportComponent;
  let fixture: ComponentFixture<RenewalFrequencyAnalysisReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ RenewalFrequencyAnalysisReportComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RenewalFrequencyAnalysisReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

