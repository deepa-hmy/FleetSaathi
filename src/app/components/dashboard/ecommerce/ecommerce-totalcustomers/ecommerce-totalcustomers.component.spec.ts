import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EcommerceTotalcustomersComponent } from './ecommerce-totalcustomers.component';

describe('EcommerceTotalcustomersComponent', () => {
  let component: EcommerceTotalcustomersComponent;
  let fixture: ComponentFixture<EcommerceTotalcustomersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ EcommerceTotalcustomersComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EcommerceTotalcustomersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
