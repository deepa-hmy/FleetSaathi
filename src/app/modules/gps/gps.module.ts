import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { GPSRoutingModule } from './gps-routing.module';
import { GPSComponent } from './gps.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { GoogleMapsModule } from '@angular/google-maps';
import { HttpClientModule, HttpClientJsonpModule } from '@angular/common/http';

@NgModule({
  declarations: [GPSComponent],
  imports: [
    CommonModule,
    GPSRoutingModule,
    SharedModule,
    GoogleMapsModule,
    HttpClientModule,
    HttpClientJsonpModule,
  ],
})
export class GPSModule {}
