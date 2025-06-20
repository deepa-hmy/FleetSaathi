import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VmsDropdownComponent } from './vms-dropdown.component';

describe('VmsDropdownComponent', () => {
  let component: VmsDropdownComponent;
  let fixture: ComponentFixture<VmsDropdownComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [VmsDropdownComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(VmsDropdownComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
