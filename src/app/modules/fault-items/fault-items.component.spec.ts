import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FaultItemsComponent } from './fault-items.component';

describe('FaultItemsComponent', () => {
  let component: FaultItemsComponent;
  let fixture: ComponentFixture<FaultItemsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ FaultItemsComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FaultItemsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
