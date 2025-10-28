import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FasttagCreationFormComponent } from './fasttag-creation-form.component';

describe('FasttagCreationFormComponent', () => {
  let component: FasttagCreationFormComponent;
  let fixture: ComponentFixture<FasttagCreationFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ FasttagCreationFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FasttagCreationFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
