import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { FasttagTransactionRoutingModule } from './fasttag-transaction-routing.module';
import { FasttagTransactionComponent } from './fasttag-transaction.component';
import { FasttagTransactionFormComponent } from './fasttag-transaction-form/fasttag-transaction-form.component';
import { SharedModule } from 'src/app/shared/shared.module';


@NgModule({
  declarations: [
    FasttagTransactionComponent,
    FasttagTransactionFormComponent
  ],
  imports: [
    CommonModule,
    FasttagTransactionRoutingModule,
    SharedModule
  ]
})
export class FasttagTransactionModule { }
