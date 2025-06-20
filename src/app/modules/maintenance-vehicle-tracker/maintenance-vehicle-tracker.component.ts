import { Component } from '@angular/core';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { MatTabChangeEvent } from '@angular/material/tabs';
import { MaintenanceVehicleTrackerFormComponent } from './maintenance-vehicle-tracker-form/maintenance-vehicle-tracker-form.component';

export const MY_FORMATS = {
  parse: {
    dateInput: 'DD/MM/YYYY',
  },
  display: {
    dateInput: 'DD/MM/YYYY',
    monthYearLabel: 'MMM YYYY',
  },

};

@Component({
  selector: 'app-maintenance-vehicle-tracker',
  templateUrl: './maintenance-vehicle-tracker.component.html',
  styleUrls: ['./maintenance-vehicle-tracker.component.scss']
})
export class MaintenanceVehicleTrackerComponent {
  selectedIndex = 0;
  selectedTabIndex = 0;
  constructor(public dialog: MatDialog) { }

  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    //open employee master form dialog
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '80vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.height = '90vh';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      selectedIndex: this.selectedIndex,
    };
    const dialogRef = this.dialog.open(
      MaintenanceVehicleTrackerFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`MaintenanceVehicleTrackerForm Dialog result: ${result}`);
    });
  }

  onTabSelectionChange(event: MatTabChangeEvent) {
    this.selectedTabIndex = event.index;
  }
}
