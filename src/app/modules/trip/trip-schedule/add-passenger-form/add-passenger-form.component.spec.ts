import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddPassengerFormComponent } from './add-passenger-form.component';

describe('AddPassengerFormComponent', () => {
  let component: AddPassengerFormComponent;
  let fixture: ComponentFixture<AddPassengerFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ AddPassengerFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddPassengerFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
