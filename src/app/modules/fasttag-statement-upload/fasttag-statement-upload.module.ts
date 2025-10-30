import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { FasttagStatementUploadRoutingModule } from './fasttag-statement-upload-routing.module';
import { FasttagStatementUploadComponent } from './fasttag-statement-upload.component';
import { FasttagStatementUploadEntryComponent } from './fasttag-statement-upload-entry/fasttag-statement-upload-entry.component';
import { FasttagStatementVerifyEntryComponent } from './fasttag-statement-verify-entry/fasttag-statement-verify-entry.component';
import { SharedModule } from 'src/app/shared/shared.module';


@NgModule({
  declarations: [
    FasttagStatementUploadComponent,
    FasttagStatementUploadEntryComponent,
    FasttagStatementVerifyEntryComponent
  ],
  imports: [
    CommonModule,
    FasttagStatementUploadRoutingModule,
    SharedModule
  ]
})
export class FasttagStatementUploadModule { }
