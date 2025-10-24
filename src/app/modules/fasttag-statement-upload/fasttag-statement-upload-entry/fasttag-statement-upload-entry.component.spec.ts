import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FasttagStatementUploadEntryComponent } from './fasttag-statement-upload-entry.component';

describe('FasttagStatementUploadEntryComponent', () => {
  let component: FasttagStatementUploadEntryComponent;
  let fixture: ComponentFixture<FasttagStatementUploadEntryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ FasttagStatementUploadEntryComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FasttagStatementUploadEntryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
