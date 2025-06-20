import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreRetreadingComponent } from './tyre-retreading.component';

describe('TyreRetreadingComponent', () => {
  let component: TyreRetreadingComponent;
  let fixture: ComponentFixture<TyreRetreadingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreRetreadingComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreRetreadingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
