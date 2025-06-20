import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UserRecordFormComponent } from './user-record-form.component';

describe('UserRecordFormComponent', () => {
  let component: UserRecordFormComponent;
  let fixture: ComponentFixture<UserRecordFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [UserRecordFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(UserRecordFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
