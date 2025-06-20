import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ServiceIssuesDetailsComponent } from './service-issues-details.component';

describe('ServiceIssuesDetailsComponent', () => {
  let component: ServiceIssuesDetailsComponent;
  let fixture: ComponentFixture<ServiceIssuesDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ServiceIssuesDetailsComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ServiceIssuesDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
