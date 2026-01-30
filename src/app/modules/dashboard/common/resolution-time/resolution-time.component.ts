import {
  Component,
  Input,
  OnChanges,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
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

@Component({
  selector: 'app-resolution-time',
  templateUrl: './resolution-time.component.html',
  styleUrls: ['./resolution-time.component.scss'],
})
export class IssueResolutionTimeComponent implements OnChanges {
  @ViewChild('chart') chart: ChartComponent;
  public chartOptions: Partial<ChartOptions>;
 @Input() resolutionAvgCount: number | string;
  @Input() resolutionCount: any;

  ngOnChanges(changes: SimpleChanges): void {
    if (
      changes &&
      changes['resolutionCount'] &&
      changes['resolutionCount'].currentValue
    ) {
      this.resolutionCount = changes['resolutionCount'].currentValue;
    }
    if (
      changes &&
      changes['resolutionAvgCount'] &&
      changes['resolutionAvgCount'].currentValue
    ) {
      this.resolutionAvgCount =
        (
          changes['resolutionAvgCount'].currentValue / this.resolutionCount
        ).toFixed(2);

    }
  }
}
