import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VehicleServiceEntryComponent } from './vehicle-service-entry.component';

describe('VehicleServiceEntryComponent', () => {
  let component: VehicleServiceEntryComponent;
  let fixture: ComponentFixture<VehicleServiceEntryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [VehicleServiceEntryComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(VehicleServiceEntryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
