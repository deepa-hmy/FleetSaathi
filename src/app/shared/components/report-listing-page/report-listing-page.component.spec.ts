import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ReportListingPageComponent } from './report-listing-page.component';

describe('ReportListingPageComponent', () => {
  let component: ReportListingPageComponent;
  let fixture: ComponentFixture<ReportListingPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ReportListingPageComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ReportListingPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
