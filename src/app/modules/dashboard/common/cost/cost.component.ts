import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import {
  ApexAxisChartSeries,
  ApexChart,
  ChartComponent,
  ApexDataLabels,
  ApexGrid,
  ApexPlotOptions,
  ApexResponsive,
  ApexXAxis,
  ApexYAxis,
  ApexLegend,
  ApexFill,
  ApexTooltip,
} from 'ng-apexcharts';

export type ChartOptions = {
  series: ApexAxisChartSeries;
  grid: ApexGrid;
  chart: ApexChart;
  yaxis: ApexYAxis;
  tooltip: ApexTooltip;
  dataLabels: ApexDataLabels;
  plotOptions: ApexPlotOptions;
  responsive: ApexResponsive[];
  xaxis: ApexXAxis;
  legend: ApexLegend;
  fill: ApexFill;
  colors: any;
};

@Component({
  selector: 'app-cost',
  templateUrl: './cost.component.html',
  styleUrls: ['./cost.component.scss'],
})
export class IssueCostComponent implements OnChanges {
  @ViewChild('chart') chart: ChartComponent;
  public chartOptions: Partial<ChartOptions>;
  buttonText = 'This Year';
  @Input() title: any;
  selectedOption = 'thisYear';
  @Input() yearLabourCost: any;
  @Input() yearPartCost: any;
  @Input() monthLabourCost: any;
  @Input() monthPartCost: any;
  @Input() weekPartCost: any;
  @Input() weekLabourCost: any;
  @Input() categories: any;
  @Output() catogoryCostData = new EventEmitter<any>();
  selectedValue: string = 'All'; // Default value

  constructor(public cdRef: ChangeDetectorRef) {
    this.chartOptions = {
      series: [],
      chart: {
        type: 'bar',
        height: 250,
        stacked: true,
        toolbar: {
          show: false,
        },
      },
      dataLabels: {
        enabled: false,
      },
      plotOptions: {
        bar: {
          horizontal: false,
        },
      },
      xaxis: {
        type: 'category',
        axisBorder: {
          show: false,
        },
        categories:this.categories,
        labels: {
          style: {
            colors: '#a9a9c8',
            fontSize: '14px',
          },
        },
      },
      colors: ['#165BAA', '#F765A3'],
      legend: {
        offsetY: 0,
        position: 'top',
        fontSize: '14px',
        horizontalAlign: 'left',
        labels: {
          colors: '#5B5B98',
        },
      },
      // yaxis: {
      //   labels: {
      //     style: {
      //       colors: '#a9a9c8',
      //       fontSize: '14px',
      //     },
      //   },
      //   axisBorder: {
      //     show: false,
      //   },
      // },
      yaxis: {
        labels: {
          formatter: function (val) {
            return Math.abs(Math.round(val)).toString(); // Formats values to 2 decimal places
          },
          style: {
            colors: '#a9a9c8',
            fontSize: '14px',
          },
        },
        axisBorder: {
          show: false,
        },
      },      
      fill: {
        opacity: 1,
      },
      grid: {
        show: true,
        strokeDashArray: 5,
        borderColor: '#EDEFF5',
      },
    };
  }

  ngOnChanges(changes: SimpleChanges): void {
    console.log('changes', changes);
    if (
      changes &&
      changes['yearLabourCost'] &&
      changes['yearLabourCost'].currentValue
    ) {
      this.yearLabourCost = changes['yearLabourCost'].currentValue;
      this.onMenuSelect('thisYear');
      this.cdRef.detectChanges();
    }
    if (
      changes &&
      changes['yearPartCost'] &&
      changes['yearPartCost'].currentValue
    ) {
      this.yearPartCost = changes['yearPartCost'].currentValue;
      this.onMenuSelect('thisYear');
      this.cdRef.detectChanges();
    }
    // if (
    //   changes &&
    //   changes['monthLabourCost'] &&
    //   changes['monthLabourCost'].currentValue
    // ) {
    //   this.monthLabourCost = changes['monthLabourCost'].currentValue;
    //   this.cdRef.detectChanges();
    // }
    // if (
    //   changes &&
    //   changes['monthPartCost'] &&
    //   changes['monthPartCost'].currentValue
    // ) {
    //   this.monthPartCost = changes['monthPartCost'].currentValue;
    //   this.cdRef.detectChanges();
    // }
    // if (
    //   changes &&
    //   changes['weekLabourCost'] &&
    //   changes['weekLabourCost'].currentValue
    // ) {
    //   this.weekLabourCost = changes['weekLabourCost'].currentValue;
    //   this.cdRef.detectChanges();
    // }
    // if (
    //   changes &&
    //   changes['weekPartCost'] &&
    //   changes['weekPartCost'].currentValue
    // ) {
    //   this.weekPartCost = changes['weekPartCost'].currentValue;
    //   this.cdRef.detectChanges();
    // }
  }

  onMenuSelect(option: string) {
    this.selectedOption = option;
    console.log('Selected option:', option, this.selectedOption);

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
            name: 'Labour Cost:',
            data: this.weekLabourCost,
          },
          {
            name: 'Part Cost:',
            data: this.weekPartCost,
          },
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
            name: 'Labour Cost:',
            data: this.monthLabourCost,
          },
          {
            name: 'Part Cost:',
            data: this.monthPartCost,
          },
        ],
        xaxis: {
          ...this.chartOptions.xaxis,
          categories: ['Week-1', 'Week-2', 'Week-3', 'Week-4', 'Week-5'],
        },
      };
    }
    if (this.selectedOption === 'thisYear') {
      this.chartOptions = {
        ...this.chartOptions,
        tooltip: {
          y: {
            formatter: (val: number) => {
              return `${Math.abs(Math.round(val))}`;
            },
          },
        },
        series: [
          {
            name: 'Labour Cost:',
            data: this.yearLabourCost,
          },
          {
            name: 'Part Cost:',
            data: this.yearPartCost,
          },
        ],
        xaxis: {
          ...this.chartOptions.xaxis,
          categories:this.categories,
        },
      };
    }
  }


  onMenuSelectCategory(val:string)
  {
    console.log("valllllllll",val);
    this.selectedValue = val;
    this.catogoryCostData.emit(val);
  }


}
