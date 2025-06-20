import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VehicleServiceEntryFormComponent } from './vehicle-service-entry-form.component';

describe('VehicleServiceEntryFormComponent', () => {
  let component: VehicleServiceEntryFormComponent;
  let fixture: ComponentFixture<VehicleServiceEntryFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [VehicleServiceEntryFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(VehicleServiceEntryFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
