import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedModule } from 'src/app/shared/shared.module';
import { DocumentListingRoutingModule } from './document-listing-routing.module';
import { DocumentListingComponent } from './document-listing.component';

@NgModule({
  declarations: [DocumentListingComponent],
  imports: [CommonModule, DocumentListingRoutingModule, SharedModule],
})
export class DocumentListingModule { }
