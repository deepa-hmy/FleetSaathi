import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DocumentExpirationReportComponent } from './document-expiration-report.component';

describe('DocumentExpirationReportComponent', () => {
  let component: DocumentExpirationReportComponent;
  let fixture: ComponentFixture<DocumentExpirationReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ DocumentExpirationReportComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DocumentExpirationReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
