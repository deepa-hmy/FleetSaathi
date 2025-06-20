import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { DocumentRenewalRoutingModule } from './document-renewal-routing.module';
import { DocumentRenewalComponent } from './document-renewal.component';
import { DocumentEntryFormComponent } from './document-entry-form/document-entry-form.component';
import { SharedModule } from 'src/app/shared/shared.module';

@NgModule({
  declarations: [DocumentRenewalComponent, DocumentEntryFormComponent],
  imports: [CommonModule, DocumentRenewalRoutingModule, SharedModule],
})
export class DocumentRenewalModule {}
