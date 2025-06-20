import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';

@Component({
  selector: 'app-fuel-counts',
  templateUrl: './counts.component.html',
  styleUrls: ['./counts.component.scss'],
})
export class FuelCountsComponent implements OnChanges {
  @Input() fuelTypesQtyAmount: any;

  ngOnChanges(changes: SimpleChanges): void {
    if (
      changes &&
      changes['fuelTypesQtyAmount'] &&
      changes['fuelTypesQtyAmount'].currentValue
    ) {
      this.fuelTypesQtyAmount = changes['fuelTypesQtyAmount'].currentValue;
    }
  }

  getFuelTypeName(fuelType: any): string {
    return Object.keys(fuelType)[0];
  }

  getFuelTypeRate(fuelType: any): number {
    return Math.round(fuelType[this.getFuelTypeName(fuelType)].rate);
  }

  getFuelTypeQty(fuelType: any): any {
    if (fuelType === 'Petrol' || fuelType === 'Diesel') {
      return Math.round(fuelType[this.getFuelTypeName(fuelType)].qty);
    } else if (fuelType === 'CNG') {
      return Math.round(fuelType[this.getFuelTypeName(fuelType)].qty);
    } else {
      return Math.round(fuelType[this.getFuelTypeName(fuelType)].qty);
    }
  }

  getFuelTypeMeasurement(fuelType: any): any {
    if (
      this.getFuelTypeName(fuelType) === 'Petrol' ||
      this.getFuelTypeName(fuelType) === 'Diesel'
    ) {
      return `Ltr`;
    } else if (this.getFuelTypeName(fuelType) === 'CNG') {
      return `Kgs`;
    } else {
      return `kWh`;
    }
  }

  getTotalConsumption(flag: string) {
    let totalQty = 0;
    let totalRate = 0;
    this.fuelTypesQtyAmount &&
      this.fuelTypesQtyAmount.forEach((fuelType: any) => {
        totalQty += fuelType[Object.keys(fuelType)[0]].qty;
        totalRate += fuelType[Object.keys(fuelType)[0]].rate;
      });
    if (flag === 'rate') {
      return Math.round(totalRate);
    } else {
      return Math.round(totalQty);
    }
  }
}
