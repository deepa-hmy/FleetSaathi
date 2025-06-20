import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FasttagFormComponent } from './fasttag-form.component';

describe('FasttagFormComponent', () => {
  let component: FasttagFormComponent;
  let fixture: ComponentFixture<FasttagFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ FasttagFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FasttagFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
