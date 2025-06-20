import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DocumentEntryFormComponent } from './document-entry-form.component';

describe('DocumentEntryFormComponent', () => {
  let component: DocumentEntryFormComponent;
  let fixture: ComponentFixture<DocumentEntryFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [DocumentEntryFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DocumentEntryFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
