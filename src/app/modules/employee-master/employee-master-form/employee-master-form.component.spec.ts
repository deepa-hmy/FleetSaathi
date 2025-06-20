import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmployeeMasterFormComponent } from './employee-master-form.component';

describe('EmployeeMasterFormComponent', () => {
  let component: EmployeeMasterFormComponent;
  let fixture: ComponentFixture<EmployeeMasterFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ EmployeeMasterFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EmployeeMasterFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
