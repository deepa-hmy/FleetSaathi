import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ActivitylogDetailComponent } from './activitylog-detail.component';

describe('ActivitylogDetailComponent', () => {
  let component: ActivitylogDetailComponent;
  let fixture: ComponentFixture<ActivitylogDetailComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ActivitylogDetailComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ActivitylogDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
