import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NotificationInfoPopupComponent } from './notification-info-popup.component';

describe('NotificationInfoPopupComponent', () => {
  let component: NotificationInfoPopupComponent;
  let fixture: ComponentFixture<NotificationInfoPopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NotificationInfoPopupComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NotificationInfoPopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
