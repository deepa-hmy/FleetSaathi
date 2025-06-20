import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LocationMasterFormComponent } from './location-master-form.component';

describe('LocationMasterFormComponent', () => {
  let component: LocationMasterFormComponent;
  let fixture: ComponentFixture<LocationMasterFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [LocationMasterFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(LocationMasterFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
