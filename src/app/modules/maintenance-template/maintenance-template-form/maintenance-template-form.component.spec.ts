import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MaintenanceTemplateFormComponent } from './maintenance-template-form.component';

describe('MaintenanceTemplateFormComponent', () => {
  let component: MaintenanceTemplateFormComponent;
  let fixture: ComponentFixture<MaintenanceTemplateFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [MaintenanceTemplateFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(MaintenanceTemplateFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
