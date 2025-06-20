import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OutWardDashboardComponent } from './out-ward-dashboard.component';

describe('OutWardDashboardComponent', () => {
  let component: OutWardDashboardComponent;
  let fixture: ComponentFixture<OutWardDashboardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ OutWardDashboardComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OutWardDashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
