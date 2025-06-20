import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreSellComponent } from './tyre-sell.component';

describe('TyreSellComponent', () => {
  let component: TyreSellComponent;
  let fixture: ComponentFixture<TyreSellComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreSellComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreSellComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
