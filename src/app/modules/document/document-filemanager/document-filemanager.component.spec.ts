import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DocumentFilemanagerComponent } from './document-filemanager.component';

describe('DocumentFilemanagerComponent', () => {
  let component: DocumentFilemanagerComponent;
  let fixture: ComponentFixture<DocumentFilemanagerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ DocumentFilemanagerComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DocumentFilemanagerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
