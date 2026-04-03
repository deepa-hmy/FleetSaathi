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
  ApexPlotOptions,
  ApexGrid,
  ApexYAxis,
  ApexTitleSubtitle,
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
  grid: ApexGrid;
  colors: any;
  xaxis: ApexXAxis;
  fill: ApexFill;
  tooltip: ApexTooltip;
  title: ApexTitleSubtitle;
};

@Component({
  selector: 'app-total-issue',
  templateUrl: './total-issue.component.html',
  styleUrls: ['./total-issue.component.scss'],
})
export class IssueTotalComponent implements OnChanges {
  @ViewChild('chart') chart: ChartComponent;
  public chartOptions: Partial<ChartOptions>;
  buttonText = 'This Year';
  @Input() title: any;
  @Input() yearCount: any[] = [];
  @Input() yearCost: any[] = [];
  @Input() monthCount: any[] = [];
  @Input() weekCount: any[] = [];
  @Input() categories: any[] = [];
  @Input() tyreData: any[] = [];
  @Input() tyreCatData: any[] = [];
  @Output() catogoryCostData = new EventEmitter<any>();
  selectedOption = 'thisYear';
  selectedValue: string = 'All';

  constructor(public cdRef: ChangeDetectorRef) {
    // this.chartOptions = {
    //   series: [
    //     {
    //       name: 'Total:',
    //       data: [],
    //     },
    //   ],
    //   chart: {
    //     height: 360,
    //     type: 'bar',
    //     toolbar: {
    //       show: false,
    //     },
    //   },
    //   plotOptions: {
    //     bar: {
    //       borderRadius: 9,
    //       columnWidth: '60%',
    //       borderRadiusWhenStacked: 'last',
    //       borderRadiusApplication: 'around',
    //       dataLabels: {
    //         position: 'top',
    //       },
    //     },
    //   },
    //   dataLabels: {
    //     enabled: true,
    //     formatter: function (val: any) {
    //       return val;
    //     },
    //     offsetY: -28,
    //     style: {
    //       colors: ['#5B5B98'],
    //     },
    //   },
    //   colors: ['#757fef'],
    //   fill: {
    //     opacity: 1,
    //   },
    //   xaxis: {
    //     categories: [],
    //     position: 'top',
    //     labels: {
    //       style: {
    //         colors: '#a9a9c8',
    //         fontSize: '14px',
    //       },
    //     },
    //     axisBorder: {
    //       show: false,
    //     },
    //     axisTicks: {
    //       show: false,
    //     },
    //   },
    //   yaxis: {
    //     axisBorder: {
    //       show: false,
    //     },
    //     axisTicks: {
    //       show: false,
    //     },
    //   },
    //   grid: {
    //     show: true,
    //     strokeDashArray: 5,
    //     borderColor: '#EDEFF5',
    //   },
    // };
    this.chartOptions = {
      series: [
        {
          name: 'Total:',
          data: [],
        },
      ],
      chart: {
        height: 250, // Set Fixed Height
        width: 450,  // Set Fixed Width
        type: 'bar',
        toolbar: {
          show: false,
        },
      },
      plotOptions: {
        bar: {
          borderRadius: 9,
          columnWidth: '60%',
          borderRadiusWhenStacked: 'last',
          borderRadiusApplication: 'around',
          dataLabels: {
            position: 'top',
          },
        },
      },
      dataLabels: {
        enabled: true,
        formatter: function (val: any) {
          return val;
        },
        offsetY: -28,
        style: {
          colors: ['#5B5B98'],
        },
      },
      colors: ['#757fef'],
      fill: {
        opacity: 1,
      },
      xaxis: {
        categories: [],
        position: 'top',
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
        axisBorder: {
          show: false,
        },
        axisTicks: {
          show: false,
        },
      },
      grid: {
        show: true,
        strokeDashArray: 5,
        borderColor: '#EDEFF5',
      },
    };

  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes && changes['yearCount'] && changes['yearCount'].currentValue && changes['categories'] && changes['categories'].currentValue) {
      this.yearCount = changes['yearCount'].currentValue;
      this.cdRef.detectChanges();
      this.setUpChartData();
    }
    if (changes && changes['yearCost'] && changes['yearCost'].currentValue) {
      this.yearCost = changes['yearCost'].currentValue;
      this.cdRef.detectChanges();
    }
    if (changes && changes['tyreCatData'] && changes['tyreCatData'].currentValue) {
      this.tyreCatData = changes['tyreCatData'].currentValue;
      this.cdRef.detectChanges();
    }
    if (changes && changes['yearCount'] && changes['yearCount'].currentValue) {
      this.yearCount = changes['yearCount'].currentValue;
      this.cdRef.detectChanges();
      // this.onMenuSelect('thisYear');
      this.setUpChartData();
    }
    if (changes && changes['tyreData'] && changes['tyreData'].currentValue) {
      this.tyreData = changes['tyreData'].currentValue;
      this.cdRef.detectChanges();
      this.setUpChartData();
    }
    // if (
    //   changes &&
    //   changes['monthCount'] &&
    //   changes['monthCount'].currentValue
    // ) {
    //   this.monthCount = changes['monthCount'].currentValue;
    //   this.cdRef.detectChanges();
    // }
    // if (changes && changes['weekCount'] && changes['weekCount'].currentValue) {
    //   this.weekCount = changes['weekCount'].currentValue;
    //   this.cdRef.detectChanges();
    // }
    if (changes && changes['title'] && changes['title'].currentValue) {
      this.title = changes['title'].currentValue;
    }
  }

  // onMenuSelect(option: string) {
  //   this.selectedOption = option;
  //   console.log('Selected option:', option, this.selectedOption);
  //   console.log('this.yearCount', this.yearCount);
  //   console.log('this.monthCount', this.monthCount);
  //   console.log('this.weekCount', this.weekCount);

  //   switch (option) {
  //     case 'thisYear':
  //       this.buttonText = 'This Year';
  //       break;
  //     case 'thisMonth':
  //       this.buttonText = 'This Month';
  //       break;
  //     case 'thisWeek':
  //       this.buttonText = 'This Week';
  //       break;
  //     default:
  //       this.buttonText = 'This Year';
  //   }
  //   if (this.selectedOption === 'thisWeek') {
  //     this.chartOptions = {
  //       ...this.chartOptions,
  //       series: [
  //         {
  //           name: 'Total:',
  //           data: this.weekCount,
  //         },
  //       ],
  //       xaxis: {
  //         ...this.chartOptions.xaxis,
  //         // categories: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  //         categories : this.categories,
  //       },
  //     };
  //   }
  //   if (this.selectedOption === 'thisMonth') {
  //     this.chartOptions = {
  //       ...this.chartOptions,
  //       series: [
  //         {
  //           name: 'Total:',
  //           data: this.monthCount,
  //         },
  //       ],
  //       xaxis: {
  //         ...this.chartOptions.xaxis,
  //         categories: ['Week-1', 'Week-2', 'Week-3', 'Week-4', 'Week-5'],
  //       },
  //     };
  //   }
  //   if (this.selectedOption === 'thisYear') {

  //     this.chartOptions = {
  //       ...this.chartOptions,
  //       series: [
  //         {
  //           name: 'Total:',
  //           data: this.yearCount,
  //         },
  //       ],
  //       xaxis: {
  //         ...this.chartOptions.xaxis,
  //         categories : this.categories,
  //       },
  //     };
  //   }
  // }

  setUpChartData() {
    if (this.title == 'Documents renewal trends') {
      this.chartOptions = {
        ...this.chartOptions,
        series: [
          {
            name: 'Total:',
            data: Array.isArray(this.yearCount) ? this.yearCount : [],
          },
        ],
        xaxis: {
          ...this.chartOptions.xaxis,
          categories: Array.isArray(this.categories) ? this.categories : [],
        },
        tooltip: {
          enabled: true,
          y: {
            formatter: (value, { dataPointIndex }) => {
             const cost = (this.yearCost || [])[dataPointIndex] || 0;
              return `Documents: ${value} | Cost: ₹${cost}`;
            }
          }
        }
      };
    }
    else if (this.title == 'Tyres By Make and Size') {
      // Chart Options Logic
      const seriesData: any[] = [];
      const tooltipData: any[] = [];

     (this.tyreData || []).forEach((tyre: any) => {
        tyre.data.forEach((entry: any) => {
          let seriesEntry = seriesData.find(s => s.name === entry.brand);

          if (seriesEntry) {
            const sizeIndex = this.tyreCatData.indexOf(tyre.size);
            seriesEntry.data[sizeIndex] = entry.count;
          } else {
           const newSeriesData = Array((this.tyreCatData || []).length).fill(0);
            const sizeIndex = this.tyreCatData.indexOf(tyre.size);
            newSeriesData[sizeIndex] = entry.count;

            seriesData.push({
              name: entry.brand,
              data: newSeriesData
            });
          }

          tooltipData.push({
            size: tyre.size,
            brand: entry.brand,
            count: entry.count
          });
        });
      });

      this.chartOptions = {
        series: seriesData,
        xaxis: {
         categories: Array.isArray(this.tyreCatData) ? this.tyreCatData : [],
        },
        plotOptions: {
          bar: {
            horizontal: false,
            columnWidth: '50%',
            dataLabels: { position: 'top' },
          },
        },
        chart: {
          stacked: true,
          height: 350,
          type: 'bar',
        },
        tooltip: {
          enabled: true,
          custom: ({ seriesIndex, dataPointIndex }) => {
            const size = this.tyreCatData[dataPointIndex];
            const brand = seriesData[seriesIndex].name;
            const data = tooltipData.find(
              (d) => d.size === size && d.brand === brand
            );

            return data
              ? `<div class="custom-tooltip">
                   <strong>${data.brand}</strong><br/>
                   <span>Count: ${data.count}</span>
                 </div>`
              : '';
          },
        },
      };

      this.cdRef.detectChanges();

    }
    else {
      this.chartOptions = {
        ...this.chartOptions,
        series: [
          {
            name: 'Total:',
            data: Array.isArray(this.yearCount) ? this.yearCount : [],
          },
        ],
        xaxis: {
          ...this.chartOptions.xaxis,
          categories: Array.isArray(this.categories) ? this.categories : [],
        },
      };
    }
  }


  onMenuSelectCategory(val: string) {
    console.log("valllllllll", val);
    this.selectedValue = val;
    this.catogoryCostData.emit(val);
  }

}






// Steps to Achieve Vertical Stacking for Same Brand-Model
// 1)Enable the stacked property in chart and plotOptions.

// 2)Modify the series data structure to differentiate tyres with distinct size values for stacking.

// 3)Ensure the data values align correctly to match this.categories.