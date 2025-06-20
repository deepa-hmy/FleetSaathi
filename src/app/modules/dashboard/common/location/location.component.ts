import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';

@Component({
  selector: 'app-location',
  templateUrl: './location.component.html',
  styleUrls: ['./location.component.scss'],
})
export class LocationComponent implements OnChanges {
  @Input() locationArray: any;
  @Input() totalFuelQuantity: any;
  @Input() title: any;
  @Input() totalVehicles: any;
  ngOnChanges(changes: SimpleChanges): void {
    if (
      changes &&
      changes['locationArray'] &&
      changes['locationArray'].currentValue
    ) {
      this.locationArray = changes['locationArray'].currentValue;
      console.log("locationArray",this.locationArray);
      
    }
    if (
      changes &&
      changes['totalFuelQuantity'] &&
      changes['totalFuelQuantity'].currentValue
    ) {
      this.totalFuelQuantity = changes['totalFuelQuantity'].currentValue;
      console.log("totalFuelQuantity",this.totalFuelQuantity);
      
    }

    if (changes && changes['title'] && changes['title'].currentValue) {
      this.title = changes['title'].currentValue;
      console.log("title",this.title)
    }

    if (changes && changes['totalVehicles'] && changes['totalVehicles'].currentValue) {
      this.totalVehicles = changes['totalVehicles'].currentValue;
    }
  }

  getStationName(station: any): string {    
    return Object.keys(station)[0];
  }

  calculatePercentage(qty: number): number {
    return Number(((qty / this.totalFuelQuantity) * 100).toFixed(2));
  }

  getPreCentageOfVehicle(vehicleCount:any) {
    return ((vehicleCount / this.totalVehicles) * 100).toFixed(2);
  }
}
