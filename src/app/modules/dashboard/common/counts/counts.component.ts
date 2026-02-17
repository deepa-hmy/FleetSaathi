import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
@Component({
  selector: 'app-counts',
  templateUrl: './counts.component.html',
  styleUrls: ['./counts.component.scss'],
})
export class IssueCountsComponent implements OnChanges {
[x: string]: any;
@Input() dashboard: string = 'trip';
  @Input() openCount: any;
  @Input() inprogressCount: any;
  @Input() closedCount: any;
  @Input() scheduleCount: any;
  @Input() unscheduleCount: any;
  @Input() upcomingCount: any;
  @Input() overDueCount: any;
  @Input() totalVehicles: any;
  @Input() idleVehicles: any;
  @Input() onTripVehicles: any;
  @Input() inMaintenanceVehicles: any;
  @Input() totalTripData : number = 0;
  @Input() totalPlannedTrips: number = 0;
  @Input() totalOngoingTrips: number = 0;
  @Input() totalCompletedTrips: number = 0;
  @Input() totalCancellledTrips: number = 0;
  @Input() totalTerminatedTrips: number = 0;
  @Input() damageScrap: number = 0;
  @Input() inMaintenance: number = 0;
  @Input() onVehilce: number = 0;
  @Input() idleCount: number = 0;
  @Input() expiredCount: any;
  @Input() totalDocCount: number = 0;
  @Input() upForRenewal: any;
  @Input() activeCompliant: any;
  @Input() totalStockValue: number = 0;
  @Input() outwardStockValue: number = 0;
  @Input() damageStockCount: number = 0;
  @Input() nearLowStockCount: number = 0;
  @Input() lowStockCount: number = 0;
  @Input() TotalDocuments:Number = 0;
  @Input() Expired :Number = 0;
  @Input() totalDocLength: number = 0;
@Input() totalTyres: number = 0;
  @Input() documentSceheduleData: any[] = [];


  ngOnChanges(changes: SimpleChanges): void {
    if (changes && changes['openCount'] && changes['openCount'].currentValue) {
      this.openCount = changes['openCount'].currentValue;
      // console.log("this.openCount",this.openCount);
      
    } else if (
      changes &&
      changes['inprogressCount'] &&
      changes['inprogressCount'].currentValue
    ) {
      this.inprogressCount = changes['inprogressCount'].currentValue;
      // console.log("this.inprogressCount",this.inprogressCount);
    } else if (
      changes &&
      changes['closedCount'] &&
      changes['closedCount'].currentValue
    ) {
      this.closedCount = changes['closedCount'].currentValue;
      // console.log("this.closedCount",this.closedCount);
    } else if (
      changes &&
      changes['dashboard'] &&
      changes['dashboard'].currentValue
    ) {
      this.dashboard = changes['dashboard'].currentValue;
    } else if (
      changes &&
      changes['scheduleCount'] && 
      changes['scheduleCount'].currentValue
    ) {
      this.scheduleCount = changes['scheduleCount'].currentValue;
    } else if (
      changes &&
      changes['unscheduleCount'] &&
      changes['unscheduleCount'].currentValue
    ) {
      this.unscheduleCount = changes['unscheduleCount'].currentValue;
    } else if (
      changes &&
      changes['upcomingCount'] &&
      changes['upcomingCount'].currentValue
    ) {
      this.upcomingCount = changes['upcomingCount'].currentValue;
    } else if (
      changes &&
      changes['overDueCount'] &&
      changes['overDueCount'].currentValue
    ) {
      this.overDueCount = changes['overDueCount'].currentValue;
    }
    else if (
      changes &&
      changes['totalTripData'] &&
      changes['totalTripData'].currentValue
    ) {
      this.totalTripData = changes['totalTripData'].currentValue;
    }

    else if (
      changes &&
      changes['totalPlannedTrips'] &&
      changes['totalPlannedTrips'].currentValue
    ) {
      this.totalPlannedTrips = changes['totalPlannedTrips'].currentValue;
    }

    else if (
      changes &&
      changes['totalOngoingTrips'] &&
      changes['totalOngoingTrips'].currentValue
    ) {
      this.totalOngoingTrips = changes['totalOngoingTrips'].currentValue;
    }

    else if (
      changes &&
      changes['totalDocCount'] &&
      changes['totalDocCount'].currentValue
    ) {
      this.totalDocCount = changes['totalDocCount'].currentValue;
    }

    else if (
      changes &&
      changes['totalCompletedTrips'] &&
      changes['totalCompletedTrips'].currentValue
    ) {
      this.totalCompletedTrips = changes['totalCompletedTrips'].currentValue;
    }

    else if (
      changes &&
      changes['totalCancellledTrips'] &&
      changes['totalCancellledTrips'].currentValue
    ) {
      this.totalCancellledTrips = changes['totalCancellledTrips'].currentValue;
    }

    else if (
      changes &&
      changes['totalTerminatedTrips'] &&
      changes['totalTerminatedTrips'].currentValue
    ) {
      this.totalTerminatedTrips = changes['totalTerminatedTrips'].currentValue;
    }
  }
}
