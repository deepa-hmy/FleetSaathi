import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreRetreadingOutComponent } from './tyre-retreading-out.component';

describe('TyreRetreadingOutComponent', () => {
  let component: TyreRetreadingOutComponent;
  let fixture: ComponentFixture<TyreRetreadingOutComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreRetreadingOutComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreRetreadingOutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
