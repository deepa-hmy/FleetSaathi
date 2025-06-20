import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreRetreadingInComponent } from './tyre-retreading-in.component';

describe('TyreRetreadingInComponent', () => {
  let component: TyreRetreadingInComponent;
  let fixture: ComponentFixture<TyreRetreadingInComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreRetreadingInComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreRetreadingInComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
