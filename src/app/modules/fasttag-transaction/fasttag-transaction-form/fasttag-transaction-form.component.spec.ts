import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FasttagTransactionFormComponent } from './fasttag-transaction-form.component';

describe('FasttagTransactionFormComponent', () => {
  let component: FasttagTransactionFormComponent;
  let fixture: ComponentFixture<FasttagTransactionFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ FasttagTransactionFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FasttagTransactionFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
