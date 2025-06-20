import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DocumentRenewalComponent } from './document-renewal.component';

describe('DocumentRenewalComponent', () => {
  let component: DocumentRenewalComponent;
  let fixture: ComponentFixture<DocumentRenewalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [DocumentRenewalComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DocumentRenewalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
