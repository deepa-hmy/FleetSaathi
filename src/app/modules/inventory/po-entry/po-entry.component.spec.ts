import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PoEntryComponent } from './po-entry.component';

describe('PoEntryComponent', () => {
  let component: PoEntryComponent;
  let fixture: ComponentFixture<PoEntryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ PoEntryComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PoEntryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
