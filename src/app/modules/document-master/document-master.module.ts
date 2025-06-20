import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { DocumentMasterRoutingModule } from './document-master-routing.module';
import { DocumentMasterComponent } from './document-master.component';
import { DocumentMasterFormComponent } from './document-master-form/document-master-form.component';
import { SharedModule } from 'src/app/shared/shared.module';

@NgModule({
  declarations: [DocumentMasterComponent, DocumentMasterFormComponent],
  imports: [CommonModule, DocumentMasterRoutingModule, SharedModule],
})
export class DocumentMasterModule {}
