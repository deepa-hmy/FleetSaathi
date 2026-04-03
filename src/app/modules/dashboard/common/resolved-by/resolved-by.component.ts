import {
  Component,
  Input,
  OnChanges,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import { ChartComponent } from 'ng-apexcharts';

import {
  ApexNonAxisChartSeries,
  ApexTooltip,
  ApexLegend,
  ApexStroke,
  ApexChart,
} from 'ng-apexcharts';

export type ChartOptions = {
  series: ApexNonAxisChartSeries;
  chart: ApexChart;
  tooltip: ApexTooltip;
  stroke: ApexStroke;
  legend: ApexLegend;
  labels: any;
  colors: any;
};

@Component({
  selector: 'app-resolved-by',
  templateUrl: './resolved-by.component.html',
  styleUrls: ['./resolved-by.component.scss'],
})
export class IssueResolvedByComponent implements OnChanges {
  private safeNumber(value: any): number {
    const n = Number(value);
    return isFinite(n) ? n : 0;
  }

  private safeSeries(a: any, b: any): number[] {
    return [this.safeNumber(a), this.safeNumber(b)];
  }

  @ViewChild('chart', { static: false }) chart?: ChartComponent;
  public chartOptions!: ChartOptions;
  // @Input() totalServiceProvider: any;
  @Input() title: any;
  @Input() totalScheduleLabourCost: any;
  @Input() totalSchedulePartCost: any;
  @Input() totalUnscheduleLabourCost: any;
  @Input() totalUnschedulePartCost: any;

  @Input() inHouseScheduleLabourCost: any;
  @Input() inHouseSchedulePartCost: any;
  @Input() inHouseUnScheduleLabourCost: any;
  @Input() inHouseUnSchedulePartCost: any;

  @Input() outSideSchedulePartCost: any;
  @Input() outSideScheduleLabourCost: any;
  @Input() outSideUnScheduleLabourCost: any;
  @Input() outSideUnSchedulePartCost: any;

  constructor() {
    this.chartOptions = {
      series: [0, 0],
      colors: ['#ee368c', '#757fef'],
      chart: {
        height: 250,
        type: 'donut',
      },
      tooltip: {
        y: {
          // return a string with the given value and the % sign
          // example: 55%
          formatter: function (val) {
            return '' + val + '%';
          },
        },
      },
      stroke: {
        width: 1,
        show: true,
      },
      legend: {
        offsetY: 0,
        fontSize: '14px',
        position: 'bottom',
        horizontalAlign: 'center',
      },
      labels: ['Inhouse', 'Outside'],
      // labels: ['Inhouse Garage', 'Outside Service Center'],
    };
  }


  ngOnChanges(changes: SimpleChanges): void {

    Object.keys(changes).forEach(key => {
      if (changes[key] && changes[key].currentValue !== undefined) {
        (this as any)[key] = changes[key].currentValue;
      }
    });

    if (!this.title) return;
    let inhouseTotal = 0;
    let outsideTotal = 0;

    if (this.title === 'Schedule') {

      inhouseTotal =
        this.safeNumber(this.inHouseScheduleLabourCost) +
        this.safeNumber(this.inHouseSchedulePartCost);

      outsideTotal =
        this.safeNumber(this.outSideScheduleLabourCost) +
        this.safeNumber(this.outSideSchedulePartCost);

    }

    if (this.title === 'Unschedule') {

      inhouseTotal =
        this.safeNumber(this.inHouseUnScheduleLabourCost) +
        this.safeNumber(this.inHouseUnSchedulePartCost);

      outsideTotal =
        this.safeNumber(this.outSideUnScheduleLabourCost) +
        this.safeNumber(this.outSideUnSchedulePartCost);
    }
    const grandTotal = inhouseTotal + outsideTotal;
    //  If no data, do not render blank chart
    if (grandTotal === 0) {
      this.chartOptions = {
        ...this.chartOptions,
        series: [0.01, 0.01]
      };
      setTimeout(() => {
        if (this.chart) {
          this.chart.updateOptions(this.chartOptions, true, true);
        }
      });

      return;
    }
    const inhousePercent =
      grandTotal > 0
        ? Number(((inhouseTotal / grandTotal) * 100).toFixed(2))
        : 0;

    const outsidePercent =
      grandTotal > 0
        ? Number(((outsideTotal / grandTotal) * 100).toFixed(2))
        : 0;
    this.chartOptions = {
      ...this.chartOptions,
      series: [
        this.safeNumber(inhousePercent) || 0,
        this.safeNumber(outsidePercent) || 0
      ],
      labels:
        this.title === 'Schedule'
          ? ['Inhouse Schedule Cost', 'Outside Schedule Cost']
          : ['Inhouse UnSchedule Cost', 'Outside UnSchedule Cost'],
    };
    setTimeout(() => {
      if (this.chart) {
        this.chart.updateOptions(this.chartOptions, true, true);
      }
    });
    console.log("Inhouse %:", inhousePercent);
    console.log("Outside %:", outsidePercent);
  }


  // constructor() {
  //   this.chartOptions = {
  //     series: [],
  //     colors: ['#ee368c', '#757fef'],
  //     chart: {
  //       height: 365,
  //       type: 'donut',
  //     },
  //     tooltip: {
  //       y: {
  //         // formatter: (val: number, opts: any) => {
  //         //   console.log("opts", opts);
  //         //   console.log("val", val);     
  //         //   const label = opts.w.config.labels[opts.seriesIndex];
  //         //   const percentage = ((val / opts.w.globals.seriesTotals[opts.seriesIndex]) * 100).toFixed(2);
  //         //   return `${label}: ${val} (${percentage}%)`; // Display label, value, and percentage
  //         // },
  //         formatter: function (val: any) {
  //           return val + '%';
  //         },
  //       },
  //     },
  //     stroke: {
  //       width: 1,
  //       show: true,
  //     },
  //     legend: {
  //       offsetY: 0,
  //       fontSize: '14px',
  //       position: 'bottom',
  //       horizontalAlign: 'center',
  //     },
  //     labels: [],
  //   };
  // }

  // ngOnChanges(changes: SimpleChanges): void {
  //   // if (
  //   //   changes &&
  //   //   changes['totalServiceProvider'] &&
  //   //   changes['totalServiceProvider']?.currentValue
  //   // ) {
  //   //   const total = changes?.['totalServiceProvider']?.currentValue || [0, 0];
  //   //   this.totalServiceProvider = total.map((item: any) =>
  //   //     isNaN(Number(item)) ? 0 : Number(item)
  //   //   );

  //   //   const inHouseValues = [
  //   //     this.inHouseScheduleLabourCost,
  //   //     this.inHouseSchedulePartCost,
  //   //     this.inHouseUnScheduleLabourCost,
  //   //     this.inHouseUnSchedulePartCost,
  //   //   ];

  //   //   const outSideValues = [
  //   //     this.outSideScheduleLabourCost,
  //   //     this.outSideSchedulePartCost,
  //   //     this.outSideUnScheduleLabourCost,
  //   //     this.outSideUnSchedulePartCost,
  //   //   ];

  //   //   const totalInHouse = inHouseValues.reduce((sum, value) => sum + value, 0);
  //   //   const totalOutSide = outSideValues.reduce((sum, value) => sum + value, 0);

  //   //   const grandTotal = totalInHouse + totalOutSide;

  //   //   // Update chartOptions with the series (individual values) and labels for the chart
  //   //   this.chartOptions = {
  //   //     ...this.chartOptions,
  //   //     // series: [...inHouseValues, ...outSideValues], // Series includes each individual value for Inhouse and Outside
  //   //     // labels: [          'Inhouse Schedule Labour Cost           Inhouse Schedule Part Cost          Inhouse UnSchedule Labour Cost          Inhouse UnSchedule Part Cost',
  //   //     //   'Outside Schedule Labour Cost           Outside Schedule Part Cost           Outside UnSchedule Labour Cost           Outside UnSchedule Part Cost'
  //   //     // ], // Labels for each segment
  //   //     series: [totalInHouse, totalOutSide], // Series includes each individual value for Inhouse and Outside
  //   //     labels: ['Inhouse Schedule Labour Cost Inhouse Schedule Part Cost Inhouse UnSchedule Labour Cost Inhouse UnSchedule Part Cost',
  //   //       'Outside Schedule Labour Cost Outside Schedule Part Cost Outside UnSchedule Labour Cost Outside UnSchedule Part Cost'
  //   //     ], 
  //   //     // tooltip: {
  //   //     //   y: {
  //   //     //     formatter: (val: number, opts: any) => {   
  //   //     //       const label = opts.w.config.labels[opts.seriesIndex];
  //   //     //       const value = val;
  //   //     //       const percentage = ((val / grandTotal) * 100).toFixed(2);
  //   //     //       return `${label}: ${value} (${percentage}%)`;
  //   //     //     },
  //   //     //   },
  //   //     // },
  //   //   };
  //   // }

  //   // Handling the other inputs that are not directly related to chart configuration but are part of the changes

  //   if (  //kavita code for total service provider
  //     changes &&
  //     changes['totalServiceProvider'] &&
  //     changes['totalServiceProvider']?.currentValue
  //   ) {
  //     console.log("totalServiceProvider resolve",this.totalServiceProvider);

  //     const inHouseValues = [
  //       this.inHouseScheduleLabourCost,
  //       this.inHouseSchedulePartCost,
  //       this.inHouseUnScheduleLabourCost,
  //       this.inHouseUnSchedulePartCost,
  //     ];

  //     const outSideValues = [
  //       this.outSideScheduleLabourCost,
  //       this.outSideSchedulePartCost,
  //       this.outSideUnScheduleLabourCost,
  //       this.outSideUnSchedulePartCost,
  //     ];

  //     const totalInHouse = inHouseValues.reduce((sum, value) => sum + value, 0);
  //     const totalOutSide = outSideValues.reduce((sum, value) => sum + value, 0);

  //     const grandTotal = totalInHouse + totalOutSide;

  //     const total = changes?.['totalServiceProvider']?.currentValue || [0, 0];
  //     console.log('changes------> step 2', total);
  //     this.totalServiceProvider = total && total?.map((item: any) => (isNaN(Number(item)) ? 0 : Number(item)));
  //     console.log('changes------> step 3', this.totalServiceProvider);

  //     // Update chartOptions with the series (individual values) and labels for the chart
  //     // this.chartOptions = {
  //     //   ...this.chartOptions,
  //     //   // series: [...inHouseValues, ...outSideValues], // Series includes each individual value for Inhouse and Outside
  //     //   // labels: [          'Inhouse Schedule Labour Cost           Inhouse Schedule Part Cost          Inhouse UnSchedule Labour Cost          Inhouse UnSchedule Part Cost',
  //     //   //   'Outside Schedule Labour Cost           Outside Schedule Part Cost           Outside UnSchedule Labour Cost           Outside UnSchedule Part Cost'
  //     //   // ], // Labels for each segment
  //     //   series: [totalInHouse, totalOutSide], // Series includes each individual value for Inhouse and Outside
  //     //   labels: ['Inhouse Schedule Labour Cost Inhouse Schedule Part Cost Inhouse UnSchedule Labour Cost Inhouse UnSchedule Part Cost',
  //     //     'Outside Schedule Labour Cost Outside Schedule Part Cost Outside UnSchedule Labour Cost Outside UnSchedule Part Cost'
  //     //   ], 
  //     // }

  //     this.chartOptions = {
  //       ...this.chartOptions,
  //       series: this.totalServiceProvider,
  //     labels: ['Inhouse Garage', 'Outside Service Center'],
  //     };
  //     console.log('changes chartOptions------> step 4', this.chartOptions);
  //   }

  //   if (changes['title'] && changes['title'].currentValue) {
  //     this.title = changes['title'].currentValue;
  //   }
  //   if (changes['totalScheduleLabourCost']) {
  //     this.totalScheduleLabourCost = changes['totalScheduleLabourCost']?.currentValue;
  //   }
  //   if (changes['totalSchedulePartCost']) {
  //     this.totalSchedulePartCost = changes['totalSchedulePartCost']?.currentValue;
  //   }
  //   if (changes['totalUnscheduleLabourCost']) {
  //     this.totalUnscheduleLabourCost = changes['totalUnscheduleLabourCost']?.currentValue;
  //   }
  //   if (changes['totalUnschedulePartCost']) {
  //     this.totalUnschedulePartCost = changes['totalUnschedulePartCost']?.currentValue;
  //   }
  //   if (changes['inHouseScheduleLabourCost']) {
  //     this.inHouseScheduleLabourCost = changes['inHouseScheduleLabourCost']?.currentValue;
  //   }
  //   if (changes['inHouseSchedulePartCost']) {
  //     this.inHouseSchedulePartCost = changes['inHouseSchedulePartCost']?.currentValue;
  //   }
  //   if (changes['inHouseUnScheduleLabourCost']) {
  //     this.inHouseUnScheduleLabourCost = changes['inHouseUnScheduleLabourCost']?.currentValue;
  //   }
  //   if (changes['inHouseUnSchedulePartCost']) {
  //     this.inHouseUnSchedulePartCost = changes['inHouseUnSchedulePartCost']?.currentValue;
  //   }
  //   if (changes['outSideScheduleLabourCost']) {
  //     this.outSideScheduleLabourCost = changes['outSideScheduleLabourCost']?.currentValue;
  //   }
  //   if (changes['outSideSchedulePartCost']) {
  //     this.outSideSchedulePartCost = changes['outSideSchedulePartCost']?.currentValue;
  //   }
  //   if (changes['outSideUnScheduleLabourCost']) {
  //     this.outSideUnScheduleLabourCost = changes['outSideUnScheduleLabourCost']?.currentValue;
  //   }
  //   if (changes['outSideUnSchedulePartCost']) {
  //     this.outSideUnSchedulePartCost = changes['outSideUnSchedulePartCost']?.currentValue;
  //   }
  // }
}
// i want to show the percentage now
// inHouseScheduleLabourCost
// inHouseSchedulePartCost
// inHouseUnScheduleLabourCost
// inHouseUnSchedulePartCost

// outSideScheduleLabourCost
// outSideSchedulePartCost
// outSideUnScheduleLabourCost
// outSideUnSchedulePartCost


// kavita code for total service provider
// ngOnChanges(changes: SimpleChanges): void {
// if (  //kavita code for total service provider
//   changes &&
//   changes['totalServiceProvider'] &&
//   changes['totalServiceProvider']?.currentValue
// ) {
//   console.log("totalServiceProvider resolve",this.totalServiceProvider);

//   const total = changes?.['totalServiceProvider']?.currentValue || [0, 0];
//   console.log('changes------> step 2', total);
//   this.totalServiceProvider = total && total?.map((item: any) => (isNaN(Number(item)) ? 0 : Number(item)));
//   console.log('changes------> step 3', this.totalServiceProvider);
//   this.chartOptions = {
//     ...this.chartOptions,
//     series: this.totalServiceProvider,
//   };
//   console.log('changes chartOptions------> step 4', this.chartOptions);
// }


// const totalInHouse =
//   this.inHouseScheduleLabourCost +
//   this.inHouseSchedulePartCost +
//   this.inHouseUnScheduleLabourCost +
//   this.inHouseUnSchedulePartCost;

// const totalOutSide =
//   this.outSideScheduleLabourCost +
//   this.outSideSchedulePartCost +
//   this.outSideUnScheduleLabourCost +
//   this.outSideUnSchedulePartCost;

// const grandTotal = totalInHouse + totalOutSide;

// const inHousePercentage = grandTotal > 0 ? (totalInHouse / grandTotal) * 100 : 0;
// const outSidePercentage = grandTotal > 0 ? (totalOutSide / grandTotal) * 100 : 0;

// this.chartOptions = {
//   ...this.chartOptions,
//   series: [totalInHouse, totalOutSide],
//   labels: ['Inhouse Garage', 'Outside Service Center'],
// };

// console.log('Updated chart options:', this.chartOptions);
// console.log('Inhouse Garage:', totalInHouse, 'Outside Service Center:', totalOutSide);
