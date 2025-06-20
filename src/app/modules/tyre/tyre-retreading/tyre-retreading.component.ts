import { Component } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { TyreEntryService } from '../tyre-entry/tyre-entry.service';
import { forkJoin, firstValueFrom } from 'rxjs';
import { LocationMaster } from 'src/app/shared/interfaces/location-master';
import { TyreSize } from 'src/app/shared/interfaces/tyre/tyre-size';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { BackendService } from 'src/app/shared/services/backend.service';
import { LocationMasterService } from '../../location-master/location-master.service';
import { TyreEntryFormComponent } from '../tyre-entry/tyre-entry-form/tyre-entry-form.component';
import { TyreSizeService } from '../tyre-size/tyre-size.service';
import { VendorMaster } from 'src/app/shared/interfaces/vendor-master';
import { MatTabChangeEvent } from '@angular/material/tabs';

@Component({
  selector: 'app-tyre-retreading',
  templateUrl: './tyre-retreading.component.html',
  styleUrls: ['./tyre-retreading.component.scss']
})
export class TyreRetreadingComponent {


  tyreSizeData: TyreSize[] = [];
  locationMaster: LocationMaster[] = [];
  vehicleMaster: VehicleMaster[] = [];
  selectedTabIndex = 0;
  vendorMaster: VendorMaster[] = [];
  tyreBrands: import("@angular/fire/firestore").DocumentData[];
  tyreModals: import("@angular/fire/firestore").DocumentData[];

  constructor(
    public dialog: MatDialog,
    public createFormDialogRef: MatDialogRef<TyreEntryFormComponent>,
    private tyreEntryService: TyreEntryService,
    private tyreSizeService: TyreSizeService,
    private locationMasterService: LocationMasterService,
    private backendService: BackendService,

  ) {

  }

  initializeData() {
    forkJoin({
      locationMaster: firstValueFrom(this.locationMasterService.getFilteredLocationMaster()),
      tyreBrands: firstValueFrom(this.tyreEntryService.getTyreBrands()),
      tyreModals: firstValueFrom(this.tyreEntryService.getModelsFromTyreEntry()),
      vehicleMaster: firstValueFrom(this.backendService.getAllVehicleMasterOfLoggedInUser()),
      tyreSizeData: firstValueFrom(this.tyreSizeService.getAllTyreSize("Active"))

    }).subscribe(
      (results) => {
        this.locationMaster = results.locationMaster as LocationMaster[];
        this.tyreBrands = results.tyreBrands;
        this.tyreModals = results.tyreModals
        this.vehicleMaster = results.vehicleMaster as VehicleMaster[]
        this.tyreSizeData = results.tyreSizeData as TyreSize[]

        console.log('All data initialized:', results);
        // this.getDataSource();

      },
      (error) => {
        console.error('Error initializing data:', error);
      }
    );
  }

  onTabSelectionChange(event: MatTabChangeEvent) {
    this.selectedTabIndex = event.index;
  }

}



