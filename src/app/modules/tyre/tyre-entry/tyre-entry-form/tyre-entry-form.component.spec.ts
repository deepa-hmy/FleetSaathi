import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreEntryFormComponent } from './tyre-entry-form.component';

describe('TyreEntryFormComponent', () => {
  let component: TyreEntryFormComponent;
  let fixture: ComponentFixture<TyreEntryFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreEntryFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreEntryFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
