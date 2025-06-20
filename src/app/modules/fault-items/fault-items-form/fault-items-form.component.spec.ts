import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FaultItemsFormComponent } from './fault-items-form.component';

describe('FaultItemsFormComponent', () => {
  let component: FaultItemsFormComponent;
  let fixture: ComponentFixture<FaultItemsFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ FaultItemsFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FaultItemsFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
