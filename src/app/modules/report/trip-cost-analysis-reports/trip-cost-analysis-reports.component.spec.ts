import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TripCostAnalysisReportsComponent } from './trip-cost-analysis-reports.component';

describe('TripCostAnalysisReportsComponent', () => {
  let component: TripCostAnalysisReportsComponent;
  let fixture: ComponentFixture<TripCostAnalysisReportsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TripCostAnalysisReportsComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TripCostAnalysisReportsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
