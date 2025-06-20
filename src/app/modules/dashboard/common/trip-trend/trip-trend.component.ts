import { Component, ViewChild, SimpleChanges, Input, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import {
  ChartComponent,
  ApexAxisChartSeries,
  ApexChart,
  ApexXAxis,
  ApexYAxis,
  ApexDataLabels,
  ApexGrid,
  ApexTooltip,
  ApexStroke,
} from 'ng-apexcharts';

export type ChartOptions = {
  series: ApexAxisChartSeries;
  chart: ApexChart;
  xaxis: ApexXAxis;
  yaxis: ApexYAxis;
  stroke: ApexStroke;
  grid: ApexGrid;
  colors: any;
  tooltip: ApexTooltip;
  dataLabels: ApexDataLabels;
};

@Component({
  selector: 'app-trip-trend',
  templateUrl: './trip-trend.component.html',
  styleUrls: ['./trip-trend.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TripTrendComponent {
  @ViewChild('chart') chart: ChartComponent;
  public chartOptions: Partial<ChartOptions>;
  @Input() yearCount: any;
  @Input() monthCount: any;
  @Input() weekCount: any;
  @Input() categories: any;
  buttonText: string;
  selectedOption: string;
  constructor(public cdRef: ChangeDetectorRef) {
    this.chartOptions = {
      series: [
        {
          name: 'Value',
          data: [40, 45, 50, 40, 45, 51, 49, 43, 45, 50, 55, 35],
        },
      ],
      chart: {
        height: 255,
        type: 'area',
        toolbar: {
          show: false,
        },
      },
      dataLabels: {
        enabled: false,
      },
      stroke: {
        curve: 'smooth',
      },
      colors: ['#757fef'],
      xaxis: {
        categories:this.categories,
        labels: {
          style: {
            colors: '#a9a9c8',
            fontSize: '13px',
          },
        },
      },
      yaxis: {
        labels: {
          style: {
            colors: '#a9a9c8',
            fontSize: '13px',
          },
        },
      },
      grid: {
        show: true,
        strokeDashArray: 5,
        borderColor: '#EDEFF5',
      },
      tooltip: {
        x: {
          format: 'dd/MM/yy HH:mm',
        },
        y: {
          formatter: function (val) {
            return '$' + val + 'k';
          },
        },
      },
    };
  }


  ngOnChanges(changes: SimpleChanges): void {

    if (changes && changes['yearCount'] && changes['yearCount'].currentValue) {
      this.yearCount = changes['yearCount'].currentValue;
      if (this.yearCount) {
        console.log("yearCount",this.yearCount);
        this.onMenuSelect('thisYear');
        this.cdRef.detectChanges();

      }
    }
    if (
      changes &&
      changes['monthCount'] &&
      changes['monthCount'].currentValue
    ) {
      this.monthCount = changes['monthCount'].currentValue;
    }
    if (changes && changes['weekCount'] && changes['weekCount'].currentValue) {
      this.weekCount = changes['weekCount'].currentValue;
    }

  }


  onMenuSelect(option: string) {
    this.selectedOption = option;
    console.log("called",option);
    console.log("called trueorfalse",option === 'thisYear');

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
            name: 'value',
            data: this.weekCount,
          }
        ],
        xaxis: {
          ...this.chartOptions.xaxis,
          categories: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        },
      };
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
            name: 'value',
            data: this.monthCount,
          },
        ],
        xaxis: {
          ...this.chartOptions.xaxis,
          categories: ['Week-1', 'Week-2', 'Week-3', 'Week-4', 'Week-5'],
        },
      };
    }
    if (this.selectedOption === 'thisYear') {
      if (this.yearCount && this.monthCount && this.weekCount) {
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
              name: 'value',
              data: this.yearCount,
            },
          ],
          xaxis: {
            ...this.chartOptions.xaxis,
            categories:this.categories,
          },
        };
      }
      this.cdRef.detectChanges();
    }

    // Trigger change detection
  }


}
