import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NotificationRecipientInfoComponent } from './notification-recipient-info.component';

describe('NotificationRecipientInfoComponent', () => {
  let component: NotificationRecipientInfoComponent;
  let fixture: ComponentFixture<NotificationRecipientInfoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NotificationRecipientInfoComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NotificationRecipientInfoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
