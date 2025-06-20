import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TyreMountUnmountFormComponent } from './tyre-mount-unmount-form.component';

describe('TyreMountUnmountFormComponent', () => {
  let component: TyreMountUnmountFormComponent;
  let fixture: ComponentFixture<TyreMountUnmountFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TyreMountUnmountFormComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TyreMountUnmountFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
