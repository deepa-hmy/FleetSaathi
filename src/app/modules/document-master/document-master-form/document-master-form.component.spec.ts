import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DocumentMasterFormComponent } from './document-master-form.component';

describe('DocumentMasterFormComponent', () => {
  let component: DocumentMasterFormComponent;
  let fixture: ComponentFixture<DocumentMasterFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [DocumentMasterFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DocumentMasterFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
