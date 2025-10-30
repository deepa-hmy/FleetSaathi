import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FasttagTransactionComponent } from './fasttag-transaction.component';

describe('FasttagTransactionComponent', () => {
  let component: FasttagTransactionComponent;
  let fixture: ComponentFixture<FasttagTransactionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ FasttagTransactionComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FasttagTransactionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
