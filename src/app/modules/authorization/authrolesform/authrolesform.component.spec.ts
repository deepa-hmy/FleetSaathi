import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AuthrolesformComponent } from './authrolesform.component';

describe('AuthrolesformComponent', () => {
  let component: AuthrolesformComponent;
  let fixture: ComponentFixture<AuthrolesformComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ AuthrolesformComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AuthrolesformComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
