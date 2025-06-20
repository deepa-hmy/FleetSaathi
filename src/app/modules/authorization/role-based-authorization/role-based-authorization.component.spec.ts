import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RoleBasedAuthorizationComponent } from './role-based-authorization.component';

describe('RoleBasedAuthorizationComponent', () => {
  let component: RoleBasedAuthorizationComponent;
  let fixture: ComponentFixture<RoleBasedAuthorizationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ RoleBasedAuthorizationComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RoleBasedAuthorizationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
