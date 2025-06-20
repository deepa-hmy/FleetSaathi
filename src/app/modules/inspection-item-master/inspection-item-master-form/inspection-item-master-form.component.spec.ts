import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InspectionItemMasterFormComponent } from './inspection-item-master-form.component';

describe('InspectionItemMasterFormComponent', () => {
  let component: InspectionItemMasterFormComponent;
  let fixture: ComponentFixture<InspectionItemMasterFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [InspectionItemMasterFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(InspectionItemMasterFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
