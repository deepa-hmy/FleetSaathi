import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StockInwardEntryComponent } from './stock-inward-entry.component';

describe('StockInwardEntryComponent', () => {
  let component: StockInwardEntryComponent;
  let fixture: ComponentFixture<StockInwardEntryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [StockInwardEntryComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(StockInwardEntryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
