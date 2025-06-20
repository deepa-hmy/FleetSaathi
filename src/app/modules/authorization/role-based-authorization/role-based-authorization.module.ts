import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { RoleBasedAuthorizationComponent } from './role-based-authorization.component';
import { SharedModule } from 'src/app/shared/shared.module';
const routes: Routes = [{ path: '', component: RoleBasedAuthorizationComponent}];

@NgModule({
  declarations: [RoleBasedAuthorizationComponent],
  imports: [CommonModule,SharedModule,RouterModule.forChild(routes)],
  exports:[RouterModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class RoleBasedAuthorizationModule { }
