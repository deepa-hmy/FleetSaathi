import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NotificationSettingsEditComponent } from './notification-settings-edit.component';

describe('NotificationSettingsEditComponent', () => {
  let component: NotificationSettingsEditComponent;
  let fixture: ComponentFixture<NotificationSettingsEditComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NotificationSettingsEditComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NotificationSettingsEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
