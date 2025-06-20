import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RouteSelectionDialogComponent } from './route-selection-dialog.component';

describe('RouteSelectionDialogComponent', () => {
  let component: RouteSelectionDialogComponent;
  let fixture: ComponentFixture<RouteSelectionDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ RouteSelectionDialogComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RouteSelectionDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
