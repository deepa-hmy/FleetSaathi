import {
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
  ApexDataLabels,
  ApexPlotOptions,
  ApexYAxis,
  ApexLegend,
  ApexStroke,
  ApexGrid,
  ApexXAxis,
  ApexFill,
  ApexTooltip,
} from 'ng-apexcharts';

export type ChartOptions = {
  series: ApexAxisChartSeries;
  chart: ApexChart;
  dataLabels: ApexDataLabels;
  plotOptions: ApexPlotOptions;
  yaxis: ApexYAxis;
  xaxis: ApexXAxis;
  grid: ApexGrid;
  fill: ApexFill;
  tooltip: ApexTooltip;
  stroke: ApexStroke;
  legend: ApexLegend;
  colors: any;
};

@Component({
  selector: 'app-fuel-consumption',
  templateUrl: './fuel-consumption.component.html',
  styleUrls: ['./fuel-consumption.component.scss'],
})
export class FuelConsumptionComponent implements OnChanges {
  @ViewChild('chart') chart: ChartComponent;
  public chartOptions: Partial<ChartOptions>;
  buttonText = 'This Year';
  selectedOption = 'thisYear';
  @Input() consumptionPrice: any;
  @Input() categories: any;
  // @Input() yearCost: any;
  // @Input() monthCost: any;
  // @Input() weekCost: any;
  tempData: any = [];

  constructor() {
    this.chartOptions = {
      series: [
        // {
        //   name: 'Orders',
        //   data: [22, 16, 25, 13, 18, 12, 20, 24, 17],
        // },
        // {
        //   name: 'Net Revenue',
        //   data: [18, 13, 21, 11, 15, 7, 18, 22, 14],
        // },
        // {
        //   name: 'Refunds',
        //   data: [8, 7, 6, 8, 9, 7, 7, 8, 6],
        // },
      ],
      chart: {
        type: 'bar',
        height: 230,
      },
      plotOptions: {
        bar: {
          borderRadius: 3,
          horizontal: false,
          columnWidth: '33%',
          borderRadiusApplication: 'end',
        },
      },
      dataLabels: {
        enabled: false,
      },
      colors: ['#757fef', '#2db6f5', '#ee368c', '#2d00f5'],
      stroke: {
        width: 5,
        show: true,
        colors: ['transparent'],
      },
      xaxis: {
        categories:this.categories,
        labels: {
          style: {
            colors: '#a9a9c8',
            fontSize: '14px',
          },
        },
        axisBorder: {
          show: false,
        },
        axisTicks: {
          show: false,
        },
      },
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
      tooltip: {
        y: {
          formatter: function (val) {
            // return val;
            return '₹' + Math.round(val);
          },
        },
      },
      legend: {
        offsetY: 0,
        position: 'top',
        fontSize: '14px',
        horizontalAlign: 'left',
      },
      grid: {
        show: true,
        strokeDashArray: 5,
        borderColor: '#EDEFF5',
      },
    };
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['consumptionPrice'] &&
      changes['consumptionPrice'].currentValue
    ) {
      this.consumptionPrice = this.consumptionPrice;
      console.log("consumptionPrice=========",this.consumptionPrice);
      
      this.onMenuSelect('thisYear'); 
    }
    if (changes['categories'] && changes['categories'].currentValue) {
      this.categories = this.categories;
      console.log("categories=========",this.categories);
      
      this.onMenuSelect('thisYear'); 
    }
    this.tempData = this.consumptionPrice;
    console.log('this.tempData', this.tempData);
    if (this.consumptionPrice && this.consumptionPrice.length) {
      const seriesData = this.consumptionPrice.map((item: any) => {
        const [key, value]: any = Object.entries(item)[0];
        return {
          name: key,
          data: value.yearCount,
        };
      });
      this.chartOptions = {
        ...this.chartOptions,
        series: seriesData,
      };
    }
  }

  onMenuSelect(option: string) {
    this.selectedOption = option;
    console.log('Selected option:', option, this.selectedOption);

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
      const seriesData = this.tempData.map((item: any) => {
        const [key, value]: any = Object.entries(item)[0];
        console.log('Object.entries(item)[0];', Object.entries(item)[0]);
        return {
          name: key,
          data: value.weekCount,
        };
      });
      this.chartOptions = {
        ...this.chartOptions,
        series: seriesData,
        xaxis: {
          ...this.chartOptions.xaxis,
          categories: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        },
      };
      // this.chartOptions = {
      //   ...this.chartOptions,
      //   series: [
      //     {
      //       name: 'Cost:',
      //       data: this.weekCost,
      //     },
      //   ],
      //   xaxis: {
      //     ...this.chartOptions.xaxis,
      //     categories: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      //   },
      // };
    }
    if (this.selectedOption === 'thisMonth') {
      const seriesData = this.tempData.map((item: any) => {
        const [key, value]: any = Object.entries(item)[0];
        console.log('Object.entries(item)[0];', Object.entries(item)[0]);
        return {
          name: key,
          data: value.monthCount,
        };
      });
      this.chartOptions = {
        ...this.chartOptions,
        series: seriesData,
        xaxis: {
          ...this.chartOptions.xaxis,
          categories: ['Week-1', 'Week-2', 'Week-3', 'Week-4', 'Week-5'],
        },
      };
      // this.chartOptions = {
      //   ...this.chartOptions,
      //   series: [
      //     {
      //       name: 'Cost:',
      //       data: this.monthCost,
      //     },
      //   ],
      //   xaxis: {
      //     ...this.chartOptions.xaxis,
      //     categories: ['Week-1', 'Week-2', 'Week-3', 'Week-4', 'Week-5'],
      //   },
      // };
    }
    if (this.selectedOption === 'thisYear') {
      const seriesData = this?.tempData?.map((item: any) => {
        const [key, value]: any = Object?.entries(item)?.[0];
        return {
          name: key,
          data: value.yearCount,
        };
      });
      this.chartOptions = {
        ...this.chartOptions,
        series: seriesData,
        xaxis: {
          ...this.chartOptions.xaxis,
          categories:this.categories,
        },
      };
      // this.chartOptions = {
      //   ...this.chartOptions,
      //   series: [
      //     {
      //       name: 'Cost:',
      //       data: this.yearCost,
      //     },
      //   ],
      //   xaxis: {
      //     ...this.chartOptions.xaxis,
      //     categories: [
      //       'Jan',
      //       'Feb',
      //       'Mar',
      //       'Apr',
      //       'May',
      //       'Jun',
      //       'Jul',
      //       'Aug',
      //       'Sep',
      //       'Oct',
      //       'Nov',
      //       'Dec',
      //     ],
      //   },
      // };
    }
  }
}
