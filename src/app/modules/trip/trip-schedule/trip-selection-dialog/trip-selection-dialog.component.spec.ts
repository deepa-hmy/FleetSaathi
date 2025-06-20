import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TripSelectionDialogComponent } from './trip-selection-dialog.component';

describe('TripSelectionDialogComponent', () => {
  let component: TripSelectionDialogComponent;
  let fixture: ComponentFixture<TripSelectionDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TripSelectionDialogComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TripSelectionDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
