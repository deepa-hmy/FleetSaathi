import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FasttagCreationComponent } from './fasttag-creation.component';

describe('FasttagCreationComponent', () => {
  let component: FasttagCreationComponent;
  let fixture: ComponentFixture<FasttagCreationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ FasttagCreationComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FasttagCreationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
