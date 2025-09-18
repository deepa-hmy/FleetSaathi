import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddEditPoPartsComponent } from './add-edit-po-parts.component';

describe('AddEditPoPartsComponent', () => {
  let component: AddEditPoPartsComponent;
  let fixture: ComponentFixture<AddEditPoPartsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ AddEditPoPartsComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddEditPoPartsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
