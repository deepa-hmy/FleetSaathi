import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ShareDashboardComponent } from './sharedashboard.component';

describe('SharedashboardComponent', () => {
  let component: ShareDashboardComponent;
  let fixture: ComponentFixture<ShareDashboardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ShareDashboardComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ShareDashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
