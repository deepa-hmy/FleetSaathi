import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TripScheduleService } from '../trip-schedule.service';

@Component({
  selector: 'app-trip-selection-dialog',
  templateUrl: './trip-selection-dialog.component.html',
  styleUrls: ['./trip-selection-dialog.component.scss']
})
export class TripSelectionDialogComponent implements OnInit {

  allTripData: any[];
  originalData: any[];
  displayedColumns: string[] = ['title', 'origin', 'destination', 'actions'];
  selectedTrip: any = null;
  searchValue: any;
  constructor(
    public dialogRef: MatDialogRef<TripSelectionDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private tripScheduleService: TripScheduleService
  ) { }

  ngOnInit(): void {
    this.tripScheduleService.getCopyTrips().subscribe(tripInfo => {

      const uniqueRoutes = new Set();
      const filterTripInfo = tripInfo.filter(route => {
        // Create a unique identifier using origin, destination, and title
        const identifier = `${route['origin']?.placeName}-${route['destination']?.placeName}-${route['title']}`;
        if (!uniqueRoutes.has(identifier)) {
          uniqueRoutes.add(identifier);
          return true;
        }
        return false;
      });
      this.allTripData = filterTripInfo;
      this.originalData = filterTripInfo
    })
    // });
  }

  selectTrip(trip: any): void {
    if (this.selectedTrip === trip) {
      this.selectedTrip = null;
    } else {
      this.selectedTrip = trip;
    }
    this.dialogRef.close(this.selectedTrip);
  }

  isSelected(trip: any): boolean {
    return this.selectedTrip === trip;
  }

  closeDialog(): void {
    this.dialogRef.close(null);
  }

  truncateTitle(title: string, maxLength: number = 25) {
    if (!title) {
      return
    }
    return title.length > maxLength ? title.substring(0, maxLength) + '...' : title;
    // return titleValue
  }

  applySearch() {
    if (this.searchValue && this.searchValue !== null && this.searchValue !== '') {

      this.allTripData = this.originalData?.filter((x) => x?.title?.toLowerCase()?.includes(this.searchValue.toLowerCase())
        || x?.routeDetails?.origin?.placeName?.toLowerCase()?.includes(this.searchValue.toLowerCase())
        || x?.routeDetails?.destination?.placeName?.toLowerCase()?.includes(this.searchValue.toLowerCase())
      )
    } else {
      this.allTripData = this.originalData
    }
  }
}
