import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthorizationComponent } from './authorization.component';
import { RolesComponent } from './roles/roles.component';
import { RoleUserAssociationComponent } from './role-user-association/role-user-association.component';

const routes: Routes = [
  { path: '', component: AuthorizationComponent },
  { path: 'roles', component: RolesComponent },
  { path: 'roles-user-association', component: RoleUserAssociationComponent },

]

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AuthorizationRoutingModule { }
