import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EcommerceTotalordersComponent } from './ecommerce-totalorders.component';

describe('EcommerceTotalordersComponent', () => {
  let component: EcommerceTotalordersComponent;
  let fixture: ComponentFixture<EcommerceTotalordersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ EcommerceTotalordersComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EcommerceTotalordersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
