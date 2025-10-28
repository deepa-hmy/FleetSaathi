import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FasttagStatementUploadComponent } from './fasttag-statement-upload.component';

describe('FasttagStatementUploadComponent', () => {
  let component: FasttagStatementUploadComponent;
  let fixture: ComponentFixture<FasttagStatementUploadComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ FasttagStatementUploadComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FasttagStatementUploadComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
