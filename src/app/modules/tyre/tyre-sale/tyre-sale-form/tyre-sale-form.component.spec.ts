import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreSaleFormComponent } from './tyre-sale-form.component';

describe('TyreSaleFormComponent', () => {
  let component: TyreSaleFormComponent;
  let fixture: ComponentFixture<TyreSaleFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreSaleFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreSaleFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
