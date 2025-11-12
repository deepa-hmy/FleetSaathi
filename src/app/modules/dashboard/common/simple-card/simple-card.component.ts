import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';

@Component({
  selector: 'app-simple-card',
  templateUrl: './simple-card.component.html',
  styleUrls: ['./simple-card.component.scss'],
})
export class SimpleCardComponent implements OnChanges {
  @Input() dashboard: any;
  @Input() petroCardData: any;
  @Input() availableBalance: any;
  @Input() avgOfOdometer: any;
  @Input() avgOfOFleet: any;
  @Input() totalPlannedTrips : any
  @Input() vehicleUpTime : any
  @Input() fleetUtilisation : any
  @Input() renewalCount : any
  @Input() totalDocLength : any
  lostStolen : number = 0;
  ngOnChanges(changes: SimpleChanges): void {
    if (
      changes &&
      changes['petroCardData'] &&
      changes['petroCardData'].currentValue
    ) {
      this.petroCardData = changes['petroCardData'].currentValue;
      this.lostStolen =  this.petroCardData.filter((item: any) => item?.cardStatus == 'lostStolen')?.length ?? 0;
    }

    if (
      changes &&
      changes['availableBalance'] &&
      changes['availableBalance'].currentValue
    ) {
      this.availableBalance = Math.round(changes['availableBalance'].currentValue);
    }

    if (
      changes &&
      changes['avgOfOdometer'] &&
      changes['avgOfOdometer'].currentValue
    ) {
      this.avgOfOdometer = changes['avgOfOdometer'].currentValue;
    }

    if (
      changes &&
      changes['vehicleUpTime'] &&
      changes['vehicleUpTime'].currentValue
    ) {
      this.vehicleUpTime = changes['vehicleUpTime'].currentValue;
    }

    if (
      changes &&
      changes['fleetUtilisation'] &&
      changes['fleetUtilisation'].currentValue
    ) {
      this.fleetUtilisation = changes['fleetUtilisation'].currentValue;
    }

    if (
      changes &&
      changes['totalPlannedTrips'] &&
      changes['totalPlannedTrips'].currentValue
    ) {
      this.totalPlannedTrips = changes['totalPlannedTrips'].currentValue;
    }

    if (
      changes &&
      changes['renewalCount'] &&
      changes['renewalCount'].currentValue
    ) {
      this.renewalCount = changes['renewalCount'].currentValue;
    }

    if (
      changes &&
      changes['totalDocLength'] &&
      changes['totalDocLength'].currentValue
    ) {
      this.totalDocLength = changes['totalDocLength'].currentValue;
    }
  }

  getTotalCards() {
    return (
      this.petroCardData?.reduce(
        (total: any, item: any) =>
          total + (item.active || item.expired || item.lostStolen || 0),
        0
      ) || 0
    );
  }
}
