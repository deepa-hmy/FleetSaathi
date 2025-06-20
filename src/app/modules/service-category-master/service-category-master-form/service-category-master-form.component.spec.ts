import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ServiceCategoryMasterFormComponent } from './service-category-master-form.component';

describe('ServiceCategoryMasterFormComponent', () => {
  let component: ServiceCategoryMasterFormComponent;
  let fixture: ComponentFixture<ServiceCategoryMasterFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ServiceCategoryMasterFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ServiceCategoryMasterFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
