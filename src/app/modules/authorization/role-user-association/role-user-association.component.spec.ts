import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RoleUserAssociationComponent } from './role-user-association.component';

describe('RoleUserAssociationComponent', () => {
  let component: RoleUserAssociationComponent;
  let fixture: ComponentFixture<RoleUserAssociationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ RoleUserAssociationComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RoleUserAssociationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
