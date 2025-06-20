import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NotificationCheckUsagePopupComponent } from './notification-check-usage-popup.component';

describe('NotificationCheckUsagePopupComponent', () => {
  let component: NotificationCheckUsagePopupComponent;
  let fixture: ComponentFixture<NotificationCheckUsagePopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NotificationCheckUsagePopupComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NotificationCheckUsagePopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
