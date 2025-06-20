import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreScrapSellComponent } from './tyre-scrap-sell.component';

describe('TyreScrapSellComponent', () => {
  let component: TyreScrapSellComponent;
  let fixture: ComponentFixture<TyreScrapSellComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreScrapSellComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreScrapSellComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
