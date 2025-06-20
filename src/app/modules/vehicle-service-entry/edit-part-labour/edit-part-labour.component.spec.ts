import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EditPartLabourComponent } from './edit-part-labour.component';

describe('EditPartLabourComponent', () => {
  let component: EditPartLabourComponent;
  let fixture: ComponentFixture<EditPartLabourComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ EditPartLabourComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EditPartLabourComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
