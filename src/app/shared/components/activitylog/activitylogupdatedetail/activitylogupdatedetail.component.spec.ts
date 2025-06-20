import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ActivitylogupdatedetailComponent } from './activitylogupdatedetail.component';

describe('ActivitylogupdatedetailComponent', () => {
  let component: ActivitylogupdatedetailComponent;
  let fixture: ComponentFixture<ActivitylogupdatedetailComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ActivitylogupdatedetailComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ActivitylogupdatedetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
