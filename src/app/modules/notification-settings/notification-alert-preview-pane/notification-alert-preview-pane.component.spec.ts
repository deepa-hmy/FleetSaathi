import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NotificationAlertPreviewPaneComponent } from './notification-alert-preview-pane.component';

describe('NotificationAlertPreviewPaneComponent', () => {
  let component: NotificationAlertPreviewPaneComponent;
  let fixture: ComponentFixture<NotificationAlertPreviewPaneComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NotificationAlertPreviewPaneComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NotificationAlertPreviewPaneComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
