import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RFIDFormComponent } from './rfid-form.component';

describe('RFIDFormComponent', () => {
  let component: RFIDFormComponent;
  let fixture: ComponentFixture<RFIDFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ RFIDFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RFIDFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
