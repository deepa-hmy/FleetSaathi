import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DocumentRenewalcostAnalysisReportComponent } from './document-renewalcost-analysis-report.component';

describe('DocumentRenewalcostAnalysisReportComponent', () => {
  let component: DocumentRenewalcostAnalysisReportComponent;
  let fixture: ComponentFixture<DocumentRenewalcostAnalysisReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ DocumentRenewalcostAnalysisReportComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DocumentRenewalcostAnalysisReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
