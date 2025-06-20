import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ShowMultipleAlertComponent } from './show-multiple-alert.component';

describe('ShowMultipleAlertComponent', () => {
  let component: ShowMultipleAlertComponent;
  let fixture: ComponentFixture<ShowMultipleAlertComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ShowMultipleAlertComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ShowMultipleAlertComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
