import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { FasttagStatementUploadComponent } from './fasttag-statement-upload.component';

const routes: Routes = [{ path: '', component: FasttagStatementUploadComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class FasttagStatementUploadRoutingModule { }
