import { Component, Input, ViewChild, SimpleChanges } from '@angular/core';
import {
  ApexNonAxisChartSeries,
  ApexPlotOptions,
  ApexChart,
  ApexFill,
  ChartComponent,
} from 'ng-apexcharts';

export type ChartOptions = {
  series: ApexNonAxisChartSeries;
  chart: ApexChart;
  labels: string[];
  colors: any;
  plotOptions: ApexPlotOptions;
  fill: ApexFill;
};
export type ChartOptions2 = {
  series: ApexNonAxisChartSeries;
  chart: ApexChart;
  labels: string[];
  colors: any;
  plotOptions: ApexPlotOptions;
  fill: ApexFill;
};
export type ChartOptions3 = {
  series: ApexNonAxisChartSeries;
  chart: ApexChart;
  labels: string[];
  colors: any;
  plotOptions: ApexPlotOptions;
  fill: ApexFill;
};

@Component({
  selector: 'app-average',
  templateUrl: './average.component.html',
  styleUrls: ['./average.component.scss'],
})
export class AverageComponent {
  @ViewChild('chart') chart: ChartComponent;
  public chartOptions: Partial<ChartOptions>;
  public chartOptions2: Partial<ChartOptions2>;
  public chartOptions3: Partial<ChartOptions3>;
  @Input() totalVehicles: any;
  @Input() idleVehicles: any;
  @Input() onTripVehicles: any;
  @Input() inMaintenanceVehicles: any;

  constructor() {
    this.chartOptions = {
      series: [this.idleVehicles],
      chart: {
        width: 100,
        height: 100,
        offsetX: 2.5,
        type: 'radialBar',
        sparkline: {
          enabled: true,
        },
      },
      colors: ['#00B69B'],
      plotOptions: {
        radialBar: {
          startAngle: -120,
          endAngle: 120,
          dataLabels: {
            name: {
              show: false,
            },
            value: {
              offsetY: 3,
              fontSize: '14px',
              fontWeight: '700',
            },
          },
        },
      },
    };
    this.chartOptions2 = {
      series: [this.onTripVehicles],
      chart: {
        width: 100,
        height: 100,
        offsetX: 2.5,
        type: 'radialBar',
        sparkline: {
          enabled: true,
        },
      },
      colors: ['#757FEF'],
      plotOptions: {
        radialBar: {
          startAngle: -120,
          endAngle: 120,
          dataLabels: {
            name: {
              show: false,
            },
            value: {
              offsetY: 3,
              fontSize: '14px',
              fontWeight: '700',
            },
          },
        },
      },
    };
    this.chartOptions3 = {
      series: [this.inMaintenanceVehicles],
      chart: {
        width: 100,
        height: 100,
        offsetX: 2.5,
        type: 'radialBar',
        sparkline: {
          enabled: true,
        },
      },
      colors: ['#EE368C'],
      plotOptions: {
        radialBar: {
          startAngle: -120,
          endAngle: 120,
          dataLabels: {
            name: {
              show: false,
            },
            value: {
              offsetY: 3,
              fontSize: '14px',
              fontWeight: '700',
            },
          },
        },
      },
    };
  }


  ngOnChanges(changes: SimpleChanges) {
    if (changes && changes['idleVehicles'] && changes['idleVehicles'].currentValue) {
      this.idleVehicles = changes['idleVehicles'].currentValue;
      let totalpercenntOfIdle = Number((this.idleVehicles / this.totalVehicles * 100).toFixed(2));
      this.chartOptions
      this.chartOptions = {
        ...this.chartOptions,
        series: [totalpercenntOfIdle]
      }
    }
    if (changes && changes['onTripVehicles'] && changes['onTripVehicles'].currentValue) {
      this.onTripVehicles = changes['onTripVehicles'].currentValue;
      let onTripVehicles = Number((this.onTripVehicles / this.totalVehicles * 100).toFixed(2));
      this.chartOptions2 = {
        ...this.chartOptions2,
        series: [onTripVehicles]
      }
    }
    if (changes && changes['inMaintenanceVehicles'] && changes['inMaintenanceVehicles'].currentValue) {
      this.inMaintenanceVehicles = changes['inMaintenanceVehicles'].currentValue;
      let inMaintenanceVehicles = Number((this.inMaintenanceVehicles / this.totalVehicles * 100).toFixed(2));
      this.chartOptions3 = {
        ...this.chartOptions3,
        series: [inMaintenanceVehicles]
      }
    }
  }
}
