import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { FasttagCreationComponent } from './fasttag-creation.component';

const routes: Routes = [{ path: '', component: FasttagCreationComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class FasttagCreationRoutingModule { }
