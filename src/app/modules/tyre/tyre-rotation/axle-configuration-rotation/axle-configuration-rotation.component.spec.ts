import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AxleConfigurationRotationComponent } from './axle-configuration-rotation.component';

describe('AxleConfigurationRotationComponent', () => {
  let component: AxleConfigurationRotationComponent;
  let fixture: ComponentFixture<AxleConfigurationRotationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ AxleConfigurationRotationComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AxleConfigurationRotationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
