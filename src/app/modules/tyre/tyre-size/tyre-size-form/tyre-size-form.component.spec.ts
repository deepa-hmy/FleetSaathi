import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreSizeFormComponent } from './tyre-size-form.component';

describe('TyreSizeFormComponent', () => {
  let component: TyreSizeFormComponent;
  let fixture: ComponentFixture<TyreSizeFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreSizeFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreSizeFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
