import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { DocumentListingComponent } from './document-listing.component';

const routes: Routes = [{ path: '', component: DocumentListingComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class DocumentListingRoutingModule {}
