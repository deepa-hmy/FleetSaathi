import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { GoogleMapsModule } from '@angular/google-maps';

// Material imports
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatCardModule } from '@angular/material/card';
import { MatListModule } from '@angular/material/list';
import { MatBadgeModule } from '@angular/material/badge';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabsModule } from '@angular/material/tabs';
import { MatDialogModule } from '@angular/material/dialog';

// Components - FIXED: Use correct relative paths
import { ControlCenterComponent } from './pages/control-center/control-center.component';
import { MapViewerComponent } from './components/map-viewer/map-viewer.component';
import { TripsListComponent } from './components/trips-list/trips-list.component';
import { VehiclesListComponent } from './components/vehicles-list/vehicles-list.component';
import { DriversListComponent } from './components/drivers-list/drivers-list.component';
import { MapControlsComponent } from './components/map-controls/map-controls.component';
import { VideoDialogComponent } from './components/video-dialog/video-dialog.component';
import { FilterService } from './services/filter.service';

// Create the routes
const routes: Routes = [
  {
    path: '',
    component: ControlCenterComponent
  }
];

@NgModule({
  declarations: [
    ControlCenterComponent,
    MapViewerComponent,
    TripsListComponent,
    VehiclesListComponent,
    DriversListComponent,
    MapControlsComponent,
    VideoDialogComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    GoogleMapsModule,
    
    // Material Modules
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatCardModule,
    MatListModule,
    MatBadgeModule,
    MatProgressSpinnerModule,
    MatTabsModule,
    MatDialogModule,

    RouterModule.forChild(routes)
  ],
  exports: [
    ControlCenterComponent,
    MapViewerComponent,
    TripsListComponent,
    VehiclesListComponent,
    DriversListComponent,
    MapControlsComponent
  ],
  providers: [FilterService]
})
export class GpsControlCenterModule { }