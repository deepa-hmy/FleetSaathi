import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { LocationMasterRoutingModule } from './location-master-routing.module';
import { LocationMasterComponent } from './location-master.component';
import { LocationMasterFormComponent } from './location-master-form/location-master-form.component';
import { SharedModule } from 'src/app/shared/shared.module';

@NgModule({
  declarations: [LocationMasterComponent, LocationMasterFormComponent],
  imports: [CommonModule, LocationMasterRoutingModule, SharedModule],
})
export class LocationMasterModule {}
