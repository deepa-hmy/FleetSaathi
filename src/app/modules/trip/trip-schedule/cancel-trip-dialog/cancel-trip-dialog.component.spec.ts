import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CancelTripDialogComponent } from './cancel-trip-dialog.component';

describe('CancelTripDialogComponent', () => {
  let component: CancelTripDialogComponent;
  let fixture: ComponentFixture<CancelTripDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ CancelTripDialogComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CancelTripDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
