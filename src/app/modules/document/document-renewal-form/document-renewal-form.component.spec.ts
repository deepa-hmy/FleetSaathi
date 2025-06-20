import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DocumentRenewalFormComponent } from './document-renewal-form.component';

describe('DocumentRenewalFormComponent', () => {
  let component: DocumentRenewalFormComponent;
  let fixture: ComponentFixture<DocumentRenewalFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ DocumentRenewalFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DocumentRenewalFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
