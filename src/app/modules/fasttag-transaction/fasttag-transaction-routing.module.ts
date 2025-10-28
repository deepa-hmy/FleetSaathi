import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { FasttagTransactionComponent } from './fasttag-transaction.component';

const routes: Routes = [{ path: '', component: FasttagTransactionComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class FasttagTransactionRoutingModule { }
