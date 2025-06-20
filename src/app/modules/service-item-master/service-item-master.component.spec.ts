import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ServiceItemMasterComponent } from './service-item-master.component';

describe('ServiceItemMasterComponent', () => {
  let component: ServiceItemMasterComponent;
  let fixture: ComponentFixture<ServiceItemMasterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ServiceItemMasterComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ServiceItemMasterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
