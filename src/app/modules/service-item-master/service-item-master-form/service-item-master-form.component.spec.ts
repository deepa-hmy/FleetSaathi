import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ServiceItemMasterFormComponent } from './service-item-master-form.component';

describe('ServiceItemMasterFormComponent', () => {
  let component: ServiceItemMasterFormComponent;
  let fixture: ComponentFixture<ServiceItemMasterFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ServiceItemMasterFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ServiceItemMasterFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
