import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VmsMapComponent } from './vms-map.component';

describe('VmsMapComponent', () => {
  let component: VmsMapComponent;
  let fixture: ComponentFixture<VmsMapComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ VmsMapComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VmsMapComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
