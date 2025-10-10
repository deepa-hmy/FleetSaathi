import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AssignFasttagComponent } from './assign-fasttag.component';

const routes: Routes = [{ path: '', component: AssignFasttagComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AssignFasttagRoutingModule { }
