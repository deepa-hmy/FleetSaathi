import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CopyTyreDataComponent } from './copy-tyre-data.component';

describe('CopyTyreDataComponent', () => {
  let component: CopyTyreDataComponent;
  let fixture: ComponentFixture<CopyTyreDataComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ CopyTyreDataComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CopyTyreDataComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
