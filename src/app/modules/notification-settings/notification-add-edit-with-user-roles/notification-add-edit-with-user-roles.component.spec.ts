import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NotificationAddEditWithUserRolesComponent } from './notification-add-edit-with-user-roles.component';

describe('NotificationAddEditWithUserRolesComponent', () => {
  let component: NotificationAddEditWithUserRolesComponent;
  let fixture: ComponentFixture<NotificationAddEditWithUserRolesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NotificationAddEditWithUserRolesComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NotificationAddEditWithUserRolesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
