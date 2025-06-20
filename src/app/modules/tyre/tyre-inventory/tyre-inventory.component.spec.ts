import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreInventoryComponent } from './tyre-inventory.component';

describe('TyreInventoryComponent', () => {
  let component: TyreInventoryComponent;
  let fixture: ComponentFixture<TyreInventoryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreInventoryComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreInventoryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
