import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AutoCompletePlaceComponent } from './auto-complete-place.component';

describe('AutoCompletePlaceComponent', () => {
  let component: AutoCompletePlaceComponent;
  let fixture: ComponentFixture<AutoCompletePlaceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ AutoCompletePlaceComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AutoCompletePlaceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
