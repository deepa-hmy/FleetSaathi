import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InspectionItemMasterComponent } from './inspection-item-master.component';

describe('InspectionItemMasterComponent', () => {
  let component: InspectionItemMasterComponent;
  let fixture: ComponentFixture<InspectionItemMasterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [InspectionItemMasterComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(InspectionItemMasterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
