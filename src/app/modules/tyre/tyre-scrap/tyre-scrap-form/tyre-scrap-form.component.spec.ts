import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreScrapFormComponent } from './tyre-scrap-form.component';

describe('TyreScrapFormComponent', () => {
  let component: TyreScrapFormComponent;
  let fixture: ComponentFixture<TyreScrapFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreScrapFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreScrapFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
