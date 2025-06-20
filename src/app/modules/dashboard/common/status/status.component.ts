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
  ApexLegend,
  ChartComponent,
} from 'ng-apexcharts';

export type ChartOptions = {
  series: ApexNonAxisChartSeries;
  chart: ApexChart;
  labels: string[];
  colors: string[];
  legend: ApexLegend;
  plotOptions: ApexPlotOptions;
};

@Component({
  selector: 'app-status',
  templateUrl: './status.component.html',
  styleUrls: ['./status.component.scss'],
})
export class IssueStatusComponent implements OnChanges {
  @ViewChild('chart') chart: ChartComponent;
  public chartOptions: Partial<ChartOptions>;
  @Input() dashboard: any;
  @Input() openCount: any;
  @Input() inprogressCount: any;
  @Input() closedCount: any;
  @Input() scheduleCount: any;
  @Input() unscheduleCount: any;
  @Input() upcomingCount: any;
  @Input() overDueCount: any;

  constructor() {
    this.chartOptions = {
      series: [],
      chart: {
        height: 300,
        type: 'radialBar',
      },
      plotOptions: {
        radialBar: {
          offsetY: 0,
          startAngle: 0,
          endAngle: 270,
          hollow: {
            margin: 10,
            size: '30%',
            image: undefined,
            background: 'transparent',
          },
          dataLabels: {
            name: {
              show: false,
            },
            value: {
              show: false,
            },
          },
        },
      },
      legend: {
        show: true,
        offsetY: 0,
        offsetX: -20,
        floating: true,
        position: 'left',
        fontSize: '14px',
        labels: {
          colors: '#5B5B98',
        },
        formatter: function (seriesName, opts) {
          return seriesName + ':  ' + opts.w.globals.series[opts.seriesIndex];
        },
      },
    };
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes && changes['openCount'] && changes['openCount'].currentValue) {
      this.openCount = changes['openCount'].currentValue;
    } else if (
      changes &&
      changes['inprogressCount'] &&
      changes['inprogressCount'].currentValue
    ) {
      this.inprogressCount = changes['inprogressCount'].currentValue;
    } else if (
      changes &&
      changes['closedCount'] &&
      changes['closedCount'].currentValue
    ) {
      this.closedCount = changes['closedCount'].currentValue;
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
    if (this.dashboard === 'Issue') {
      this.chartOptions = {
        ...this.chartOptions,
        colors: ['#757FEF', '#9EA5F4', '#C8CCF9'],
        labels: ['Open', 'Inprogress', 'Closed'],
        series: [this.openCount, this.inprogressCount, this.closedCount],
      };
    } else if (this.dashboard === 'Service') {
      this.chartOptions = {
        ...this.chartOptions,
        colors: ['#757FEF', '#9EA5F4', '#C8CCF9', '#F1F2FD'],
        labels: ['Scheduled', 'Unscheduled', 'Overdue', 'Upcoming'],
        series: [
          this.scheduleCount,
          this.unscheduleCount,
          this.overDueCount,
          this.upcomingCount,
        ],
      };
    }
  }
}
