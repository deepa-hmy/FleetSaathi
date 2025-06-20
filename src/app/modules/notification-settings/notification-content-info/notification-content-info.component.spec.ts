import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NotificationContentInfoComponent } from './notification-content-info.component';

describe('NotificationContentInfoComponent', () => {
  let component: NotificationContentInfoComponent;
  let fixture: ComponentFixture<NotificationContentInfoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NotificationContentInfoComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NotificationContentInfoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
