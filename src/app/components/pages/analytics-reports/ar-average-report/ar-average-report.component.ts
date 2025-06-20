import { Component, ViewChild } from '@angular/core';
import { CustomizerSettingsService } from '../../../customizer-settings/customizer-settings.service';
import {
  ChartComponent,
  ApexNonAxisChartSeries,
  ApexPlotOptions,
  ApexChart,
} from 'ng-apexcharts';

export type ChartOptions = {
  series: ApexNonAxisChartSeries;
  chart: ApexChart;
  labels: string[];
  colors: any;
  plotOptions: ApexPlotOptions;
};

@Component({
  selector: 'app-ar-average-report',
  templateUrl: './ar-average-report.component.html',
  styleUrls: ['./ar-average-report.component.scss'],
})
export class ArAverageReportComponent {
  @ViewChild('chart') chart: ChartComponent;
  public chartOptions: Partial<ChartOptions>;

  toggleTheme() {
    this.themeService.toggleTheme();
  }

  toggleRTLEnabledTheme() {
    this.themeService.toggleRTLEnabledTheme();
  }

  constructor(public themeService: CustomizerSettingsService) {
    this.chartOptions = {
      series: [65],
      chart: {
        height: 230,
        type: 'radialBar',
      },
      plotOptions: {
        radialBar: {
          hollow: {
            size: '50%',
          },
          dataLabels: {
            value: {
              offsetY: 5,
              fontSize: '15px',
              fontWeight: '700',
            },
          },
        },
      },
      colors: ['#757FEF'],
      labels: ['Revenue'],
    };
  }
}
