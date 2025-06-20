import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { RoleBasedAuthorizationComponent } from './role-based-authorization.component';


const routes: Routes = [{ path: '', component: RoleBasedAuthorizationComponent}];


@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class RoleBasedAuthorizationRoutingModule { }
