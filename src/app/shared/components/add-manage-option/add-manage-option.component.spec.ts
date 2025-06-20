import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddManageOptionComponent } from './add-manage-option.component';

describe('AddManageOptionComponent', () => {
  let component: AddManageOptionComponent;
  let fixture: ComponentFixture<AddManageOptionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ AddManageOptionComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddManageOptionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
