import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PartMasterFormComponent } from './part-master-form.component';

describe('PartMasterFormComponent', () => {
  let component: PartMasterFormComponent;
  let fixture: ComponentFixture<PartMasterFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [PartMasterFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PartMasterFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
