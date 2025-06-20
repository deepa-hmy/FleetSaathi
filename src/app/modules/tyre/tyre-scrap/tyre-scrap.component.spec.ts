import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreScrapComponent } from './tyre-scrap.component';

describe('TyreScrapComponent', () => {
  let component: TyreScrapComponent;
  let fixture: ComponentFixture<TyreScrapComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreScrapComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreScrapComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
