import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { PetroCardComponent } from './petro-card.component';

const routes: Routes = [{ path: '', component: PetroCardComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class PetroCardRoutingModule {}
