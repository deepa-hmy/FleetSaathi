import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreAxleConfigurationComponent } from './tyre-axle-configuration.component';

describe('TyreAxleConfigurationComponent', () => {
  let component: TyreAxleConfigurationComponent;
  let fixture: ComponentFixture<TyreAxleConfigurationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreAxleConfigurationComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreAxleConfigurationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
