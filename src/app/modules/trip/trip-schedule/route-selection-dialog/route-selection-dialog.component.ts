import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TripScheduleService } from '../trip-schedule.service';
import { TripSchedule } from 'src/app/shared/interfaces/trip-schedule';

@Component({
  selector: 'app-route-selection-dialog',
  templateUrl: './route-selection-dialog.component.html',
  styleUrls: ['./route-selection-dialog.component.scss']
})
export class RouteSelectionDialogComponent implements OnInit {
  allRouteData: any[] = [];
  originalData: any[] = [];
  searchValue: any;
  selectedRoute: any = null;
  displayedColumns: string[] = ['origin', 'destination', 'stops', 'actions'];

  constructor(
    public dialogRef: MatDialogRef<RouteSelectionDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private tripScheduleService: TripScheduleService
  ) { }

  ngOnInit(): void {
    // this.tripScheduleService.getRouteInformation().subscribe(routeInfo => {
    //   // this.tripScheduleService.getTripInformation().subscribe(tripInfo => {

    //   this.allRouteData = routeInfo;
    //   this.originalData = routeInfo;

    //   const uniqueOrigins = new Map();
    //   const uniqueDestinations = new Map();

    //   const filteredRoutes = routeInfo.map(route => {
    //     // Check and store unique origins
    //     if (!uniqueOrigins.has(route['origin'].placeName)) {
    //       uniqueOrigins.set(route['origin'].placeName, route['origin']);
    //     }

    //     // Check and store unique destinations
    //     if (!uniqueDestinations.has(route['destination'].placeName)) {
    //       uniqueDestinations.set(route['destination'].placeName, route['destination']);
    //     }

    //     return {
    //       origin: uniqueOrigins.get(route['origin'].placeName),
    //       destination: uniqueDestinations.get(route['destination'].placeName),
    //       stops: route['stops'],
    //       duration: route['duration'],
    //       distance: route['distance']
    //     };
    //   });

    //   // return filteredRoutes;
    //   console.log("routes", filteredRoutes)

    // });

    this.tripScheduleService.getRouteInformation().subscribe(routeInfo => {


      const uniqueRoutes = new Map();

      const filteredRoutes = routeInfo.filter(route => {
        const key = `${route['origin'].placeName}-${route['destination'].placeName}`;
        if (!uniqueRoutes.has(key)) {
          uniqueRoutes.set(key, true);
          return true;
        }
        return false;
      });


      console.log("Filtered Routes:", filteredRoutes);
      this.allRouteData = filteredRoutes;
      this.originalData = filteredRoutes;
    });

  }
  getCommaSeparatedPlaceNames(stops: any[]): string {
    return stops?.map(stop => stop?.placeName)?.join(', ');
  }
  selectTrip(route: any): void {
    // if (this.selectedRoute === route) {
    //   this.selectedRoute = null;
    // } else {
    //   this.selectedRoute = route;
    // }

    console.log("route", route);

    this.dialogRef.close(route);
  }

  isSelected(route: any): boolean {
    return this.selectedRoute === route;
  }

  closeDialog(): void {
    this.dialogRef.close(null);
  }

  truncateTitle(title: string, maxLength: number = 30) {
    if (!title) {
      return
    }
    return title.length > maxLength ? title.substring(0, maxLength) + '...' : title;
    // return titleValue
  }

  applySearch() {
    if (this.searchValue && this.searchValue !== null && this.searchValue !== '') {
      this.allRouteData = this.originalData?.filter((x) =>
        x?.origin?.placeName?.toLowerCase()?.includes(this.searchValue.toLowerCase()) ||
        x?.destination?.placeName?.toLowerCase()?.includes(this.searchValue.toLowerCase()) ||
        x?.stops?.some((stop: any) => stop?.placeName?.toLowerCase()?.includes(this.searchValue.toLowerCase()))
      );
    } else {
      this.allRouteData = this.originalData
    }
  }
}
