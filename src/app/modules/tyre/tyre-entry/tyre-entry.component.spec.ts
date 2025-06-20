import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreEntryComponent } from './tyre-entry.component';

describe('TyreEntryComponent', () => {
  let component: TyreEntryComponent;
  let fixture: ComponentFixture<TyreEntryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreEntryComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreEntryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
