import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InspectionsEntryFormComponent } from './inspections-entry-form/inspections-entry-form.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { InspectionsEntryRoutingModule } from './inspections-entry-routing.module';
import { CommonModelComponent } from './common-model/common-model.component';
import { InspectionsEntryComponent } from './inspections-entry.component';

@NgModule({
  declarations: [InspectionsEntryFormComponent,InspectionsEntryComponent,CommonModelComponent],
  imports: [CommonModule, SharedModule, InspectionsEntryRoutingModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class InspectionsEntryModule {}
