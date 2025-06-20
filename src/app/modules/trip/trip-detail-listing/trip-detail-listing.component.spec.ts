import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TripDetailListingComponent } from './trip-detail-listing.component';

describe('TripDetailListingComponent', () => {
  let component: TripDetailListingComponent;
  let fixture: ComponentFixture<TripDetailListingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TripDetailListingComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TripDetailListingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
