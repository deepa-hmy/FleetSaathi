import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EcommerceSalesComponent } from './ecommerce-sales.component';

describe('EcommerceSalesComponent', () => {
  let component: EcommerceSalesComponent;
  let fixture: ComponentFixture<EcommerceSalesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ EcommerceSalesComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EcommerceSalesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
