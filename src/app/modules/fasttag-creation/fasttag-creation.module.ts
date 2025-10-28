import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { FasttagCreationRoutingModule } from './fasttag-creation-routing.module';
import { FasttagCreationComponent } from './fasttag-creation.component';
import { FasttagCreationFormComponent } from './fasttag-creation-form/fasttag-creation-form.component';
import { SharedModule } from 'src/app/shared/shared.module';


@NgModule({
  declarations: [
    FasttagCreationComponent,
    FasttagCreationFormComponent
  ],
  imports: [
    CommonModule,
    FasttagCreationRoutingModule,
    SharedModule,
  ]
})
export class FasttagCreationModule { }
