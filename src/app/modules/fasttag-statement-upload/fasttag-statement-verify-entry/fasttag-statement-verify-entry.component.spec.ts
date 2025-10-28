import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FasttagStatementVerifyEntryComponent } from './fasttag-statement-verify-entry.component';

describe('FasttagStatementVerifyEntryComponent', () => {
  let component: FasttagStatementVerifyEntryComponent;
  let fixture: ComponentFixture<FasttagStatementVerifyEntryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ FasttagStatementVerifyEntryComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FasttagStatementVerifyEntryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
