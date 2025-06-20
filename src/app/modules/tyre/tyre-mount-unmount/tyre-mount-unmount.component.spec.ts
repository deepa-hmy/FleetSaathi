import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreMountUnmountComponent } from './tyre-mount-unmount.component';

describe('TyreMountUnmountComponent', () => {
  let component: TyreMountUnmountComponent;
  let fixture: ComponentFixture<TyreMountUnmountComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreMountUnmountComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreMountUnmountComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
