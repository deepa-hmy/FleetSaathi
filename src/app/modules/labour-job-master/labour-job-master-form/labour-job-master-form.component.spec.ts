import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LabourJobMasterFormComponent } from './labour-job-master-form.component';

describe('LabourJobMasterFormComponent', () => {
  let component: LabourJobMasterFormComponent;
  let fixture: ComponentFixture<LabourJobMasterFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [LabourJobMasterFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(LabourJobMasterFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
