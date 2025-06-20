import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DriverIncidentEntryComponent } from './driver-incident-entry.component';

describe('DriverIncidentEntryComponent', () => {
  let component: DriverIncidentEntryComponent;
  let fixture: ComponentFixture<DriverIncidentEntryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ DriverIncidentEntryComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DriverIncidentEntryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
