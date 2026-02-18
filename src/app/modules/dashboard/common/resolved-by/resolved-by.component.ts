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

  @ViewChild('chart') chart: ChartComponent;
public chartOptions!: ChartOptions;
  @Input() totalServiceProvider: any;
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
      series: [],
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
      labels: [],
      // labels: ['Inhouse Garage', 'Outside Service Center'],
    };
  }


  ngOnChanges(changes: SimpleChanges): void {
    // 🔒 HARD GUARD – do NOT render chart until title exists
    if (!this.title) {
      return;
    }
    if (
      changes &&
      changes['totalServiceProvider'] &&
      changes['totalServiceProvider']?.currentValue && this.title == 'Schedule'
    ) {
      console.log("totalServiceProvider resolve", this.totalServiceProvider);

      // const total = changes?.['totalServiceProvider']?.currentValue || [0, 0];
      // console.log('changes------> step 2', total);
      // this.totalServiceProvider = total && total?.map((item: any) => (isNaN(Number(item)) ? 0 : Number(item)));
      // console.log('changes------> step 3', this.totalServiceProvider);

      const total =
        (this.inHouseScheduleLabourCost || 0) +
        (this.inHouseSchedulePartCost || 0) +
        (this.outSideScheduleLabourCost || 0) +
        (this.outSideSchedulePartCost || 0);

      // Calculate percentages
      const inhouseTotal =
        (this.inHouseScheduleLabourCost || 0) +
        (this.inHouseSchedulePartCost || 0);
      const outsideTotal =
        (this.outSideScheduleLabourCost || 0) +
        (this.outSideSchedulePartCost || 0);

      const inhousePercent = Number(total ? ((inhouseTotal / total) * 100).toFixed(2) : 0);
      const outsidePercent = Number(total ? ((outsideTotal / total) * 100).toFixed(2) : 0);

      // this.chartOptions = {
      //   ...this.chartOptions,
      //   series: [inhousePercent, outsidePercent],
      //   labels: [`Inhouse Schedule Labour Cost ${this.inHouseScheduleLabourCost || 0} <br> Inhouse Schedule Part Cost ${this.inHouseSchedulePartCost || 0} <br> `,
      //   `Outside Schedule Labour Cost ${this.outSideScheduleLabourCost || 0} <br> Outside Schedule Part Cost ${this.outSideSchedulePartCost || 0} <br>`
      //   ],
      //   // labels: ['Inhouse Garage', 'Outside Service Center']
      // };

      // this.chartOptions = {
      //   ...this.chartOptions,
      //   series: [inhousePercent, outsidePercent], // Numeric series values
      //   labels: ['Inhouse Schedule Cost', 'Outside Schedule Cost'],
      //   tooltip: {
      //     enabled: true, // Ensure tooltips are enabled
      //     custom: ({ series, seriesIndex }) => {
      //       const inhousePercent = `${(series[0] || 0).toFixed(2)}%`;
      //       const outsidePercent = `${(series[1] || 0).toFixed(2)}%`;
      //       return `
      //         <div style="padding: 10px;">
      //           <strong>Details:</strong><br>
      //           Inhouse Schedule Labour Cost: ${this.inHouseScheduleLabourCost || 0}<br>
      //           Inhouse Schedule Part Cost: ${this.inHouseSchedulePartCost || 0}<br>
      //           ${inhousePercent}<br>
      //           Outside Schedule Labour Cost: ${this.outSideScheduleLabourCost || 0}<br>
      //           Outside Schedule Part Cost: ${this.outSideSchedulePartCost || 0}<br>
      //           ${outsidePercent}
      //         </div>`;
      //     },
      //   } as ApexTooltip, // Cast to ApexTooltip to prevent TypeScript errors
      // };

      this.chartOptions = {
        ...this.chartOptions,
        series: this.safeSeries(inhouseTotal, outsideTotal),
        labels: ['Inhouse Schedule Cost', 'Outside Schedule Cost'],
        colors: ['#ee368c', '#757fef'], // Customize label colors (Inhouse: Blue, Outside: Red)
        tooltip: {
          enabled: true,
          custom: ({ series, seriesIndex }) => {
            if (seriesIndex === 0) {
              // Inhouse data
              return `
                <div style="
                  background-color: #ee368c;
                  color: #fff;
                  padding: 10px;
                  border-radius: 5px;
                  box-shadow: 0px 2px 10px rgba(0, 0, 0, 0.1);
                  font-family: Arial, sans-serif;
                ">
                  <strong>Inhouse Schedule Details:</strong><br>
                  Labour Cost: ${Math.round(this.inHouseScheduleLabourCost) || 0}<br>
                  Part Cost: ${Math.round(this.inHouseSchedulePartCost) || 0}<br>
                 Total: ${Math.round(this.safeNumber(series?.[0]))}
                </div>`;
            } else if (seriesIndex === 1) {
              // Outside data
              return `
                <div style="
                  background-color:#757fef;
                  color: #fff;
                  padding: 10px;
                  border-radius: 5px;
                  box-shadow: 0px 2px 10px rgba(0, 0, 0, 0.1);
                  font-family: Arial, sans-serif;
                ">
                  <strong>Outside Schedule Details:</strong><br>
                  Labour Cost: ${Math.round(this.outSideScheduleLabourCost) || 0}<br>
                  Part Cost: ${Math.round(this.outSideSchedulePartCost) || 0}<br>
                 Total: ${Math.round(this.safeNumber(series?.[1]))}

                </div>`;
            }
            // Default return to avoid "Not all code paths return a value" error
            return `
              <div style="padding: 10px; font-family: Arial, sans-serif;">
                No data available.
              </div>`;
          },
        } as ApexTooltip,
      };



      console.log('changes chartOptions------> step 4', this.chartOptions);
    }
    else if (changes &&
      changes['totalServiceProvider'] &&
      changes['totalServiceProvider']?.currentValue && this.title == 'Unschedule') {
      // const total = changes?.['totalServiceProvider']?.currentValue || [0, 0];
      // console.log('changes------> step 2', total);
      // this.totalServiceProvider = total && total?.map((item: any) => (isNaN(Number(item)) ? 0 : Number(item)));
      const total =
        (this.inHouseUnScheduleLabourCost || 0) +
        (this.inHouseUnSchedulePartCost || 0) +
        (this.outSideUnScheduleLabourCost || 0) +
        (this.outSideUnSchedulePartCost || 0);

      // Calculate percentages
      const inhouseTotal =
        (this.inHouseUnScheduleLabourCost || 0) +
        (this.inHouseUnSchedulePartCost || 0);
      const outsideTotal =
        (this.outSideUnScheduleLabourCost || 0) +
        (this.outSideUnSchedulePartCost || 0);

      const inhousePercent = Number(total ? ((inhouseTotal / total) * 100).toFixed(2) : 0);
      const outsidePercent = Number(total ? ((outsideTotal / total) * 100).toFixed(2) : 0);

      // this.chartOptions = {
      //   ...this.chartOptions,
      //    series: [inhousePercent, outsidePercent],
      //   labels: [`Inhouse UnSchedule Labour Cost ${this.inHouseUnScheduleLabourCost || 0} <br> Inhouse UnSchedule Part Cost ${this.inHouseUnSchedulePartCost || 0} <br>`,
      //   `Outside UnSchedule Labour Cost ${this.outSideUnScheduleLabourCost || 0} <br> Outside UnSchedule Part Cost ${this.outSideUnSchedulePartCost || 0} <br>`
      //   ],
      // };


      this.chartOptions = {
        ...this.chartOptions,
        series: this.safeSeries(inhouseTotal, outsideTotal),
        labels: ['Inhouse UnSchedule Cost', 'Outside UnSchedule Cost'],
        colors: ['#ee368c', '#757fef'], // Customize label colors (Inhouse: Blue, Outside: Red)
        tooltip: {
          enabled: true,
          custom: ({ series, seriesIndex }) => {
            if (seriesIndex === 0) {
              // Inhouse data
              return `
                <div style="
                  background-color: #ee368c;
                  color: #fff;
                  padding: 10px;
                  border-radius: 5px;
                  box-shadow: 0px 2px 10px rgba(0, 0, 0, 0.1);
                  font-family: Arial, sans-serif;
                ">
                  <strong>Inhouse UnSchedule Details:</strong><br>
                  Labour Cost: ${Math.round(this.inHouseUnScheduleLabourCost) || 0}<br>
                  Part Cost: ${Math.round(this.inHouseUnSchedulePartCost) || 0}<br>
                 Total: ${Math.round(this.safeNumber(series?.[0]))}
                </div>`;
            } else if (seriesIndex === 1) {
              // Outside data
              return `
                <div style="
                  background-color: #757fef;
                  color: #fff;
                  padding: 10px;
                  border-radius: 5px;
                  box-shadow: 0px 2px 10px rgba(0, 0, 0, 0.1);
                  font-family: Arial, sans-serif;
                ">
                  <strong>Outside UnSchedule Details:</strong><br>
                  Labour Cost: ${Math.round(this.outSideUnScheduleLabourCost) || 0}<br>
                  Part Cost: ${Math.round(this.outSideUnSchedulePartCost) || 0}<br>
                Total: ${Math.round(this.safeNumber(series?.[1]))}

                </div>`;
            }
            // Default return to avoid "Not all code paths return a value" error
            return `
              <div style="padding: 10px; font-family: Arial, sans-serif;">
                No data available.
              </div>`;
          },
        } as ApexTooltip,
      };


    }
    else {
      const total = changes?.['totalServiceProvider']?.currentValue || [0, 0];
      if (total && total?.length > 0) {
        console.log('changes------> step 2', total);
        this.totalServiceProvider = total && total?.map((item: any) => (isNaN(Number(item)) ? 0 : Number(item)));

        this.chartOptions = {
          ...this.chartOptions,
          series: this.safeSeries(
            this.totalServiceProvider?.[0],
            this.totalServiceProvider?.[1]
          ),

          labels: ['Inhouse Garage', 'Outside Service Center']
        }
      }
    }

    if (
      changes &&
      changes['totalScheduleLabourCost'] &&
      changes['totalScheduleLabourCost']?.currentValue
    ) {
      this.totalScheduleLabourCost =
        changes['totalScheduleLabourCost']?.currentValue;
      // console.log("totalScheduleLabourCost resolve",this.totalScheduleLabourCost);
      // console.log("totalScheduleLabourCost resolve",this.totalScheduleLabourCost);

    }
    if (
      changes &&
      changes['totalSchedulePartCost'] &&
      changes['totalSchedulePartCost']?.currentValue
    ) {
      this.totalSchedulePartCost =
        changes['totalSchedulePartCost']?.currentValue;
    }
    if (
      changes &&
      changes['totalUnscheduleLabourCost'] &&
      changes['totalUnscheduleLabourCost']?.currentValue
    ) {
      this.totalUnscheduleLabourCost =
        changes['totalUnscheduleLabourCost']?.currentValue;
    }
    if (
      changes &&
      changes['totalUnschedulePartCost'] &&
      changes['totalUnschedulePartCost']?.currentValue
    ) {
      this.totalUnschedulePartCost =
        changes['totalUnschedulePartCost']?.currentValue;
    }

    if (
      changes &&
      changes['inHouseScheduleLabourCost'] &&
      changes['inHouseScheduleLabourCost']?.currentValue
    ) {
      this.inHouseScheduleLabourCost =
        changes['inHouseScheduleLabourCost']?.currentValue;
    }

    if (
      changes &&
      changes['inHouseSchedulePartCost'] &&
      changes['inHouseSchedulePartCost']?.currentValue
    ) {
      this.inHouseSchedulePartCost =
        changes['inHouseSchedulePartCost']?.currentValue;
    }

    if (
      changes &&
      changes['inHouseUnScheduleLabourCost'] &&
      changes['inHouseUnScheduleLabourCost']?.currentValue
    ) {
      this.inHouseUnScheduleLabourCost =
        changes['inHouseUnScheduleLabourCost']?.currentValue;
    }

    if (
      changes &&
      changes['inHouseUnSchedulePartCost'] &&
      changes['inHouseUnSchedulePartCost']?.currentValue
    ) {
      this.inHouseUnSchedulePartCost =
        changes['inHouseUnSchedulePartCost']?.currentValue;
    }

    if (
      changes &&
      changes['outSideScheduleLabourCost'] &&
      changes['outSideScheduleLabourCost']?.currentValue
    ) {
      this.outSideScheduleLabourCost =
        changes['outSideScheduleLabourCost']?.currentValue;
    }

    if (
      changes &&
      changes['outSideSchedulePartCost'] &&
      changes['outSideSchedulePartCost']?.currentValue
    ) {
      this.outSideSchedulePartCost =
        changes['outSideSchedulePartCost']?.currentValue;
    }

    if (
      changes &&
      changes['inHouseUnSchedulePartCost'] &&
      changes['inHouseUnSchedulePartCost']?.currentValue
    ) {
      this.inHouseUnSchedulePartCost =
        changes['inHouseUnSchedulePartCost']?.currentValue;
    }

    if (
      changes &&
      changes['outSideUnSchedulePartCost'] &&
      changes['outSideUnSchedulePartCost']?.currentValue
    ) {
      this.outSideUnSchedulePartCost =
        changes['outSideUnSchedulePartCost']?.currentValue;
    }

    if (changes && changes['title'] && changes['title'].currentValue) {
      this.title = changes['title'].currentValue;
    }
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
