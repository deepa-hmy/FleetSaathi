import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ServiceCategoryMasterComponent } from './service-category-master.component';

describe('ServiceCategoryMasterComponent', () => {
  let component: ServiceCategoryMasterComponent;
  let fixture: ComponentFixture<ServiceCategoryMasterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ServiceCategoryMasterComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ServiceCategoryMasterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
