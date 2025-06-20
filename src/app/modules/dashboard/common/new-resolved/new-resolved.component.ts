import {
  ChangeDetectorRef,
  Component,
  Input,
  OnChanges,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import {
  ApexAxisChartSeries,
  ApexChart,
  ChartComponent,
  ApexTitleSubtitle,
  ApexDataLabels,
  ApexStroke,
  ApexGrid,
  ApexYAxis,
  ApexXAxis,
  ApexPlotOptions,
  ApexTooltip,
  ApexLegend,
} from 'ng-apexcharts';

export type ChartOptions = {
  series: ApexAxisChartSeries;
  chart: ApexChart;
  stroke: ApexStroke;
  dataLabels: ApexDataLabels;
  plotOptions: ApexPlotOptions;
  yaxis: ApexYAxis;
  xaxis: ApexXAxis;
  grid: ApexGrid;
  legend: ApexLegend;
  colors: string[];
  tooltip: ApexTooltip;
  title: ApexTitleSubtitle;
};

@Component({
  selector: 'app-new-resolved',
  templateUrl: './new-resolved.component.html',
  styleUrls: ['./new-resolved.component.scss'],
})
export class IssueNewResolvedComponent implements OnChanges {
  @ViewChild('chart') chart: ChartComponent;
  public chartOptions: Partial<ChartOptions>;
  totalNewCount = 0;
  totalClosedCount = 0;
  buttonText = 'This Year';
  @Input() yearCount: any;
  @Input() monthCount: any;
  @Input() weekCount: any;
  @Input() yearCloseCount: any;
  @Input() monthCloseCount: any;
  @Input() weekCloseCount: any;
  @Input() dashboard: any;
  @Input() categories: any;
  selectedOption = 'thisYear';
  constructor(public cdRef: ChangeDetectorRef) {
    this.chartOptions = {
      series: [],
      chart: {
        type: 'bar',
        height: 200,
        stacked: true,
        toolbar: {
          show: false,
        },
      },
      colors: ['#2DB6F5', '#757FEF'],
      plotOptions: {
        bar: {
          borderRadius: 5,
          columnWidth: '15%',
          borderRadiusWhenStacked: 'last',
        },
      },
      dataLabels: {
        enabled: false,
      },
      grid: {
        xaxis: {
          lines: {
            show: false,
          },
        },
        show: true,
        strokeDashArray: 5,
        borderColor: '#EDEFF5',
      },
      yaxis: {
        labels: {
          style: {
            colors: '#a9a9c8',
            fontSize: '14px',
          },
          formatter: function (val: any) {
            return Math.round(Number(val)).toString();
          },
        },
      },
      xaxis: {
        axisBorder: {
          show: false,
        },
        categories : this.categories,
        labels: {
          style: {
            colors: '#a9a9c8',
            fontSize: '14px',
          },
        },
      },
      legend: {
        show: false,
      },
    };
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes && changes['yearCount'] && changes['yearCount'].currentValue && changes['categories'] &&
      changes['categories'].currentValue) {
      this.yearCount = changes['yearCount'].currentValue;
      this.cdRef.detectChanges();
      this.onMenuSelect('thisYear');
    }
    // if (
    //   changes &&
    //   changes['monthCount'] &&
    //   changes['monthCount'].currentValue
    // ) {
    //   this.monthCount = changes['monthCount'].currentValue;
    // }
    // if (changes && changes['weekCount'] && changes['weekCount'].currentValue) {
    //   this.weekCount = changes['weekCount'].currentValue;
    // }
    if (
      changes &&
      changes['yearCloseCount'] &&
      changes['yearCloseCount'].currentValue
    ) {
      this.yearCloseCount = changes['yearCloseCount'].currentValue;
    }
    // if (
    //   changes &&
    //   changes['monthCloseCount'] &&
    //   changes['monthCloseCount'].currentValue
    // ) {
    //   this.monthCloseCount = changes['monthCloseCount'].currentValue;
    // }
    // if (
    //   changes &&
    //   changes['weekCloseCount'] &&
    //   changes['weekCloseCount'].currentValue
    // ) {
    //   this.weekCloseCount = changes['weekCloseCount'].currentValue;
    // }
    if (changes && changes['dashboard'] && changes['dashboard'].currentValue) {
      this.dashboard = changes['dashboard'].currentValue;
    }
  }

  onMenuSelect(option: string) {
    this.totalNewCount = 0;
    this.totalClosedCount = 0;
    this.selectedOption = option;
    // this.changeEvent.emit(option);
    switch (option) {
      case 'thisYear':
        this.buttonText = 'This Year';
        break;
      case 'thisMonth':
        this.buttonText = 'This Month';
        break;
      case 'thisWeek':
        this.buttonText = 'This Week';
        break;
      default:
        this.buttonText = 'This Year';
    }
    if (this.selectedOption === 'thisWeek') {
      this.chartOptions = {
        ...this.chartOptions,
        tooltip: {
          y: {
            formatter: (val: number) => {
              return Math.abs(val).toString(); // Show positive value in tooltip
            },
          },
        },
        series: [
          {
            name: this.dashboard === 'service' ? 'Completed:' : 'New:',
            data: this.weekCount,
          },
          {
            name: this.dashboard === 'service' ? 'Pending:' : 'Closed:',
            data: this.weekCloseCount,
          },
        ],
        xaxis: {
          ...this.chartOptions.xaxis,
          categories: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        },
      };
      this.totalNewCount += this.weekCount.reduce((sum: any, element: any) => {
        return element !== 0 ? sum + element : sum;
      }, 0);
      this.totalClosedCount += this.weekCloseCount.reduce(
        (sum: any, element: any) => {
          return element !== 0 ? sum + element : sum;
        },
        0
      );
    }
    if (this.selectedOption === 'thisMonth') {
      this.chartOptions = {
        ...this.chartOptions,
        tooltip: {
          y: {
            formatter: (val: number) => {
              return Math.abs(val).toString(); // Show positive value in tooltip
            },
          },
        },
        series: [
          {
            name: this.dashboard === 'service' ? 'Completed:' : 'New:',
            data: this.monthCount,
          },
          {
            name: this.dashboard === 'service' ? 'Pending:' : 'Closed:',
            data: this.monthCloseCount,
          },
        ],
        xaxis: {
          ...this.chartOptions.xaxis,
          categories: ['Week-1', 'Week-2', 'Week-3', 'Week-4', 'Week-5'],
        },
      };
      this.totalNewCount += this.monthCount.reduce((sum: any, element: any) => {
        return element !== 0 ? sum + element : sum;
      }, 0);
      this.totalClosedCount += this.monthCloseCount.reduce(
        (sum: any, element: any) => {
          return element !== 0 ? sum + element : sum;
        },
        0
      );
    }
    if (this.selectedOption === 'thisYear') {
      console.log("yearCloseCount",this.yearCloseCount);
      console.log("yearCount",this.yearCount);
      
      this.chartOptions = {
        ...this.chartOptions,
        tooltip: {
          y: {
            formatter: (val: number) => {
              return Math.abs(val).toString(); // Show positive value in tooltip
            },
          },
        },
        series: [
          {
            name: this.dashboard === 'service' ? 'Completed:' : 'New:',
            data: this.yearCount,
          },
          {
            name: this.dashboard === 'service' ? 'Pending:' : 'Closed:',
            data: this.yearCloseCount,
          },
        ],
        xaxis: {
          ...this.chartOptions.xaxis,
          // categories: [
          //   'Jan',
          //   'Feb',
          //   'Mar',
          //   'Apr',
          //   'May',
          //   'Jun',
          //   'Jul',
          //   'Aug',
          //   'Sep',
          //   'Oct',
          //   'Nov',
          //   'Dec',
          // ],
          categories:this.categories,
        },
      };
      this.totalNewCount += this.yearCount.reduce((sum: any, element: any) => {
        return element !== 0 ? sum + element : sum;
      }, 0);
      this.totalClosedCount += this.yearCloseCount.reduce(
        (sum: any, element: any) => {
          return element !== 0 ? sum + element : sum;
        },
        0
      );
    }
  }
}
