import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreRetreadingAllComponent } from './tyre-retreading-all.component';

describe('TyreRetreadingAllComponent', () => {
  let component: TyreRetreadingAllComponent;
  let fixture: ComponentFixture<TyreRetreadingAllComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreRetreadingAllComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreRetreadingAllComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
