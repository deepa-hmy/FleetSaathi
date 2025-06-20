import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NotificationSettingsDashboardComponent } from './notification-settings-dashboard.component';

describe('NotificationSettingsDashboardComponent', () => {
  let component: NotificationSettingsDashboardComponent;
  let fixture: ComponentFixture<NotificationSettingsDashboardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NotificationSettingsDashboardComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NotificationSettingsDashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
