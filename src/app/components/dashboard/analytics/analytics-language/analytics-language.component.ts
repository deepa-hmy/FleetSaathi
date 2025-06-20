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
  selector: 'app-analytics-language',
  templateUrl: './analytics-language.component.html',
  styleUrls: ['./analytics-language.component.scss'],
})
export class AnalyticsLanguageComponent {
  @ViewChild('chart') chart: ChartComponent;
  public chartOptions: Partial<ChartOptions>;

  constructor(public themeService: CustomizerSettingsService) {
    this.chartOptions = {
      series: [36],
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
            name: {
              show: false,
            },
            value: {
              offsetY: 5,
              fontSize: '15px',
              fontWeight: '700',
            },
          },
        },
      },
      colors: ['#2DB6F5'],
      labels: ['English & Others'],
    };
  }

  toggleTheme() {
    this.themeService.toggleTheme();
  }

  toggleRTLEnabledTheme() {
    this.themeService.toggleRTLEnabledTheme();
  }
}
