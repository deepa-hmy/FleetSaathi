import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreSaleComponent } from './tyre-sale.component';

describe('TyreSaleComponent', () => {
  let component: TyreSaleComponent;
  let fixture: ComponentFixture<TyreSaleComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreSaleComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreSaleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
