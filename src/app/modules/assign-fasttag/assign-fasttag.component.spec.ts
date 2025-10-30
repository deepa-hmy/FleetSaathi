import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AssignFasttagComponent } from './assign-fasttag.component';

describe('AssignFasttagComponent', () => {
  let component: AssignFasttagComponent;
  let fixture: ComponentFixture<AssignFasttagComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ AssignFasttagComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AssignFasttagComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
