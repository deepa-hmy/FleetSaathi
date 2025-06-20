import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreSellFormComponent } from './tyre-sell-form.component';

describe('TyreSellFormComponent', () => {
  let component: TyreSellFormComponent;
  let fixture: ComponentFixture<TyreSellFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreSellFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreSellFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
