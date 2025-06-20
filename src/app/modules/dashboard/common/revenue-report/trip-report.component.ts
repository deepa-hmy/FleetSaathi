import { Component, Input, ViewChild, SimpleChanges, ChangeDetectorRef, OnChanges } from '@angular/core';
import {
  ApexAxisChartSeries,
  ApexTitleSubtitle,
  ApexResponsive,
  ApexChart,
  ApexXAxis,
  ApexYAxis,
  ApexLegend,
  ChartComponent,
} from 'ng-apexcharts';

export type ChartOptions = {
  series: ApexAxisChartSeries;
  chart: ApexChart;
  responsive: ApexResponsive[];
  title: ApexTitleSubtitle;
  legend: ApexLegend;
  xaxis: ApexXAxis;
  yaxis: ApexYAxis;
  colors: any;
};

@Component({
  selector: 'app-trip-report',
  templateUrl: './trip-report.component.html',
  styleUrls: ['./trip-report.component.scss'],
  // changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TripReportComponent implements OnChanges {
  @ViewChild('chart') chart: ChartComponent;
  public chartOptions: Partial<ChartOptions>;
  @Input() totalPayingCost: any;
  @Input() totalEarning: any;
  @Input() categories: any;


  constructor(private cdRef: ChangeDetectorRef) {
    this.chartOptions = {
      series: [
        // {
        //   name: 'Earning',
        //   data: [80, 50, 110, 80, 50, 40, 155, 120, 50, 95, 120, 60],
        // },
        // {
        //   name: 'Cost',
        //   data: [70, 110, 90, 130, 100, 20, 60, 80, 150, 110, 40, 100],
        // },
      ],
      chart: {
        height: 250,
        type: 'radar',
        toolbar: {
          show: false,
        },
      },
      xaxis: {
        categories:['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] ,
        // [
        //   'January',
        //   'February',
        //   'March',
        //   'April',
        //   'May',
        //   'June',
        //   'July',
        //   'August',
        //   'September',
        //   'October',
        //   'November',
        //   'December',
        // ],
      },
      yaxis: {
        show: false,
      },
      colors: ['#757FEF', '#FF8A65'],
      legend: {
        offsetY: 0,
        position: 'top',
        fontSize: '14px',
        horizontalAlign: 'center',
        labels: {
          colors: '#5B5B98',
        },
      },
    };
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (
      changes &&
      changes['totalEarning'] &&
      changes['totalEarning'].currentValue
    ) {
      this.totalEarning = changes['totalEarning'].currentValue;
      this.cdRef.detectChanges();
    }
    if (
      changes &&
      changes['totalPayingCost'] &&
      changes['totalPayingCost'].currentValue
    ) {
      this.totalPayingCost = changes['totalPayingCost'].currentValue;
      this.cdRef.detectChanges();
    }
    if (
      changes &&
      changes['categories'] &&
      changes['categories'].currentValue
    ) {
      console.log("categoriescategories", changes['categories'].currentValue);
      this.categories = changes['categories'].currentValue;  
      this.chartOptions = {
        ...this.chartOptions,
        xaxis: {
          categories: this.categories,
        }
      };
    
      this.cdRef.detectChanges();
    }
    
    if (this.totalEarning || this.totalPayingCost) {
      
      this.chartOptions = {
        ...this.chartOptions,
        series: [
          {
            name: 'Earning',
            data: this.totalEarning,
          },
          {
            name: 'Cost',
            data: this.totalPayingCost,
          },
        ],
      };
      this.cdRef.detectChanges();
    }
  }
    // const hasEarningChange = changes?.['totalEarning']?.currentValue;
    // const hasCostChange = changes?.['totalPayingCost']?.currentValue;

    // if (hasEarningChange || hasCostChange) {
    //   this.totalEarning = hasEarningChange ? changes['totalEarning'].currentValue : this.totalEarning;
    //   this.totalPayingCost = hasCostChange ? changes['totalPayingCost'].currentValue : this.totalPayingCost;

    //   console.log("totalEarning", this.totalEarning, changes?.['totalEarning']?.currentValue);
    //   console.log("totalPayingCost", this.totalPayingCost, changes?.['totalPayingCost']?.currentValue);
    //   this.cdRef.detectChanges();
    // }

}
