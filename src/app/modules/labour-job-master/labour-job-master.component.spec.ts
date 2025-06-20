import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LabourJobMasterComponent } from './labour-job-master.component';

describe('LabourJobMasterComponent', () => {
  let component: LabourJobMasterComponent;
  let fixture: ComponentFixture<LabourJobMasterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [LabourJobMasterComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(LabourJobMasterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
