import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AssignPetroCardComponent } from './assign-petro-card.component';

const routes: Routes = [{ path: '', component: AssignPetroCardComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AssignPetroCardRoutingModule {}
