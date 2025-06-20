import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { FastTagRoutingModule } from './fast-tag-routing.module';
import { FastTagComponent } from './fast-tag.component';
import { FasttagFormComponent } from './fasttag-form/fasttag-form.component';
import { SharedModule } from 'src/app/shared/shared.module';


@NgModule({
  declarations: [
    FastTagComponent,
    FasttagFormComponent
  ],
  imports: [CommonModule, SharedModule,FastTagRoutingModule]
})
export class FastTagModule { }
