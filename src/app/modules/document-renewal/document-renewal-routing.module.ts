import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { DocumentRenewalComponent } from './document-renewal.component';

const routes: Routes = [{ path: '', component: DocumentRenewalComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class DocumentRenewalRoutingModule {}
