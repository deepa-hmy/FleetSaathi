import {
  ChangeDetectorRef,
  Component,
  Input,
  OnChanges,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import {
  ChartComponent,
  ApexNonAxisChartSeries,
  ApexChart,
  ApexStroke,
  ApexTooltip,
  ApexDataLabels,
  ApexLegend,
} from 'ng-apexcharts';

export type ChartOptions = {
  series: ApexNonAxisChartSeries;
  stroke: ApexStroke;
  chart: ApexChart;
  tooltip: ApexTooltip;
  dataLabels: ApexDataLabels;
  labels: any;
  legend: ApexLegend;
  colors: any;
};

@Component({
  selector: 'app-severity',
  templateUrl: './severity.component.html',
  styleUrls: ['./severity.component.scss'],
})
export class IssueSeverityComponent implements OnChanges {
  @ViewChild('chart', { static: false }) chart?: ChartComponent;
  public chartOptions!: ChartOptions;
  @Input() dashboard: any;
  @Input() renewalCount: any;
  @Input() totalDocLength: any;
  @Input() lowSeverity: any = 0;
  @Input() mediumSeverity: any = 0;
  @Input() highSeverity: any = 0;
  @Input() scheduleCount: any;
  @Input() unscheduleCount: any;
  @Input() height: any;
  @Input() categories: any;
  sum: any;
  Array: any;
  constructor(private cdRef: ChangeDetectorRef) {
    this.chartOptions = {
      series: [0],
      chart: {
        height: 250,
        type: 'pie',
      },
      stroke: {
        width: 0,
        show: true,
      },
      colors: ['#757FEF', '#90C6E0', '#E040FB', '#00b69b'],
      dataLabels: {
        enabled: false,
        style: {
          fontSize: '14px',
        },
        dropShadow: {
          enabled: false,
        },
      },
      tooltip: {
        style: {
          fontSize: '14px',
        },
        y: {
          formatter: function (val: any) {
            return val + '%';
          },
        },
      },
      legend: {
        offsetY: 0,
        show: false,
        position: 'bottom',
        fontSize: '14px',
        labels: {
          colors: '#5B5B98',
        },
      },
      labels: [''],
    };
  }
  get isChartReady(): boolean {
    return (
      !!this.dashboard &&
      Array.isArray(this.chartOptions?.series) &&
      this.chartOptions.series.length > 0 &&
      Array.isArray(this.chartOptions?.labels) &&
      this.chartOptions.labels.length > 0 &&
      this.chartOptions.series.every(
        (s: any) => s !== null && s !== undefined && !isNaN(s)
      )
    );
  }

  /** Ensure ApexCharts always has chart.type so it never reads undefined. */
  private ensureChartType(): void {
    if (!this.chartOptions) {
      this.chartOptions = {
        series: [0],
        labels: [''],
        chart: { type: 'pie', height: 250 },
        stroke: { width: 0, show: true },
        colors: ['#757FEF', '#90C6E0', '#E040FB', '#00b69b'],
        dataLabels: { enabled: false },
        tooltip: { y: { formatter: (val: number) => val + '%' } },
        legend: { offsetY: 0, show: false, position: 'bottom' },
      };
      return;
    }
    if (!this.chartOptions.chart || typeof this.chartOptions.chart.type !== 'string') {
      this.chartOptions = { ...this.chartOptions, chart: { type: 'pie', height: 250, ...this.chartOptions.chart } };
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.dashboard) return;

    if (!this.chartOptions) {
      this.chartOptions = {
        series: [0],
        chart: {
          height: 250,
          type: 'pie',
        },
        stroke: {
          width: 0,
          show: true,
        },
        colors: ['#757FEF', '#90C6E0', '#E040FB', '#00b69b'],
        dataLabels: {
          enabled: false,
        },
        tooltip: {},
        legend: { show: false },
        labels: [''],
      };
    }

    this.ensureChartType();
    console.log('changes', changes);
    if (
      changes &&
      changes['lowSeverity'] &&
      changes['lowSeverity'].currentValue
    ) {
      this.lowSeverity = Number(changes['lowSeverity'].currentValue);
    }
    if (
      changes &&
      changes['renewalCount'] &&
      changes['renewalCount'].currentValue
    ) {
      this.renewalCount = changes['renewalCount'].currentValue;
      console.log("renewalCount", this.renewalCount);

    }
    if (
      changes &&
      changes['totalDocLength'] &&
      changes['totalDocLength'].currentValue
    ) {
      this.totalDocLength = changes['totalDocLength'].currentValue;
      console.log("totalDocLength", this.totalDocLength);
    }
    if (
      changes &&
      changes['mediumSeverity'] &&
      changes['mediumSeverity'].currentValue
    ) {
      this.mediumSeverity = Number(changes['mediumSeverity'].currentValue);
    }
    if (
      changes &&
      changes['highSeverity'] &&
      changes['highSeverity'].currentValue
    ) {
      this.highSeverity = Number(changes['highSeverity'].currentValue);
    }
    // if (changes && changes['dashboard'] && changes['dashboard'].currentValue) {
    //   this.dashboard = changes['dashboard'].currentValue;
    // }
    if (changes['scheduleCount']) {
      this.scheduleCount = Number(changes['scheduleCount'].currentValue) || 0;
    }
    if (changes['unscheduleCount']) {
      this.unscheduleCount = Number(changes['unscheduleCount'].currentValue) || 0;
    }
    if (
      changes &&
      changes['categories'] &&
      changes['categories'].currentValue
    ) {
      this.categories = changes['categories'].currentValue;
      console.log("categories Input", this.categories);
      //sort in desc 
      // if (Array.isArray(this.categories)) {
      //   this.categories.sort((a: any, b: any) => {
      //     const valueA = Number(Object.values(a)[0]) || 0;
      //     const valueB = Number(Object.values(b)[0]) || 0;
      //     return valueB - valueA;
      //   });
      // }

    }
    if (
      changes &&
      changes['dashboard'] &&
      changes['dashboard'].currentValue
    ) {
      this.dashboard = changes['dashboard'].currentValue;
      console.log("dashboard Input", this.dashboard);

    }
    if (!this.dashboard) {
      return;
    }

    if (
      this.dashboard === 'vehicleCategory' ||
      this.dashboard === 'vehicleFuelType' ||
      this.dashboard === 'trip' ||
      this.dashboard === 'documentCategory' ||
      this.dashboard === 'vehicleConsumption'
    ) {
      // const categoriesData = Array.isArray(this.categories)
      //   ? [...this.categories]
      //   : [];
      let categoriesData =
        Array.isArray(this.categories) && this.categories.length
          ? [...this.categories]
          : [];

      /* Filter zero value categories */
      categoriesData = categoriesData.filter(
        (category: { [key: string]: number }) =>
          Number(Object.values(category)[0]) > 0
      );

      if (!categoriesData.length) {
        this.chartOptions = {
          ...this.chartOptions,
          series: [0],
          labels: [''],
          chart: { type: 'pie', height: 250, ...this.chartOptions?.chart },
        };
        this.cdRef.detectChanges();
        return;
      }

      const totalCategoryCount = categoriesData.reduce(
        (total: number, category: { [key: string]: number }) =>
          total + (Number(Object.values(category)[0]) || 0),
        0
      );


      if (totalCategoryCount > 0) {
        const categoryLabels = categoriesData?.map(
          (category: { [key: string]: number }) => Object.keys(category)[0]
        );
        const categorySeries = categoriesData?.map(
          (category: { [key: string]: number }) => {
            const rawValue = Number(Object.values(category)[0]) || 0;
            return totalCategoryCount > 0
              ? Number(((rawValue / totalCategoryCount) * 100).toFixed(2))
              : 0;
          }
        );

        console.log("categorySeries Input", categorySeries);
        console.log("categoryLabels Input", categoryLabels);

        this.chartOptions = {
          ...this.chartOptions,
          series: categorySeries ?? [],
          labels: categoryLabels,
          chart: this.chartOptions?.chart ?? { type: 'pie', height: 250 },
        };
        // this.cdRef.detectChanges();
      } else {
        this.chartOptions = {
          ...this.chartOptions,
          series: this.categories?.map(() => 0) ?? [],
          labels: this.categories?.map(
            (category: { [key: string]: number }) => Object.keys(category)[0]
          ),
          chart: this.chartOptions?.chart ?? { type: 'pie', height: 250 },
        };
      }
    }
    // if (this.dashboard === 'fuel') {
    //   const categoriesData = [...this?.categories];
    //   console.log("categoriesData 187", categoriesData);

    //   const totalCategoryCount = categoriesData?.reduce(
    //     (total: number, category: { [key: string]: number }) =>
    //       total + Object.values(category)[0],
    //     0
    //   );
    //   console.log("totalCategoryCount 194", totalCategoryCount);

    //   if (totalCategoryCount > 0) {
    //     const categoryLabels = categoriesData?.map(
    //       (category: { [key: string]: number }) => Object.keys(category)[0]
    //     );
    //     const categorySeries = categoriesData?.map(
    //       (category: { [key: string]: number }) =>
    //         Number(
    //           ((Object.values(category)[0] / totalCategoryCount) * 100).toFixed(
    //             2
    //           )
    //         )
    //     );
    //     console.log("categorySeries Input 208", categorySeries);
    //     console.log("categoryLabels Input 209", categoryLabels);

    //     this.chartOptions = {
    //       ...this.chartOptions,
    //       series: categorySeries ?? [],
    //       labels: categoryLabels,
    //     };
    //     this.cdRef.detectChanges();
    //   } else {
    //     this.chartOptions = {
    //       ...this.chartOptions,
    //       series: this.categories?.map(() => 0) ?? [],
    //       labels: this.categories?.map(
    //         (category: { [key: string]: number }) => Object.keys(category)[0]
    //       ),
    //     };
    //   }
    // }

    else if (this.dashboard === 'fuel') {
      const fuelCategories = Array.isArray(this.categories) ? this.categories : [];

      const totalFuelAmount = fuelCategories.reduce(
        (total: number, category: any) =>
          total + (Number(category?.fuelAmount) || 0),
        0
      );


      if (totalFuelAmount === 0) {
        this.chartOptions = {
          ...this.chartOptions,
          series: fuelCategories.map(() => 0),
          labels: fuelCategories.map((c: any) => c.label),
          chart: this.chartOptions?.chart ?? { type: 'pie', height: 250 },
        };
        // this.cdRef.detectChanges();
        return;
      }


      const categorySeries = fuelCategories.map((category: any) =>
        Number(((category.fuelAmount / totalFuelAmount) * 100).toFixed(2))
      );

      const categoryLabels = fuelCategories.map(
        (category: any) => category.label || 'Unknown'
      );

      if (!categorySeries.length || categorySeries.length !== categoryLabels.length) {
        this.chartOptions = {
          ...this.chartOptions,
          series: [0],
          labels: [''],
          chart: this.chartOptions?.chart ?? { type: 'pie', height: 250 },
        };
        this.cdRef.detectChanges();
        return;
      }


      this.chartOptions = {
        ...this.chartOptions,
        series: categorySeries && categorySeries.length ? categorySeries : [0],
        labels: categoryLabels,
        chart: this.chartOptions?.chart ?? { type: 'pie', height: 250 },
        tooltip: {
          y: {
            formatter: (val, { seriesIndex }) => {
              const category = this.categories[seriesIndex];
              console.log("Category during ", category);
              return `${Math.round(val)}% <br> ${category.units} units`;
            }
          }
        }
      };
      // this.cdRef.detectChanges();
    }
    else if (this.dashboard === 'docRenewalCount') {
      const percentage = this.renewalCount
        ? (this.renewalCount / this.totalDocLength) * 100
        : 0; // Avoid division by zero

      this.chartOptions = {
        ...this.chartOptions,
        series: [Number(percentage.toFixed(2))],
        labels: ['Total Renewals'],
        chart: this.chartOptions?.chart ?? { type: 'pie', height: 250 },
        tooltip: {
          y: {
            formatter: (value) => `${value}%`
          }
        }
      };

      // this.cdRef.detectChanges();
    }
    else if (this.dashboard === 'issue') {

      const lowVal = Number(this.lowSeverity) || 0;
      const mediumVal = Number(this.mediumSeverity) || 0;
      const highVal = Number(this.highSeverity) || 0;

      const totalSeverity = lowVal + mediumVal + highVal;

      if (totalSeverity > 0) {
        const low = Number(((lowVal / totalSeverity) * 100).toFixed(2));
        const medium = Number(((mediumVal / totalSeverity) * 100).toFixed(2));
        const high = Number(((highVal / totalSeverity) * 100).toFixed(2));

        this.chartOptions = {
          ...this.chartOptions,
          series: [low || 0, medium || 0, high || 0],
          labels: ['Low', 'Medium', 'High'],
          chart: this.chartOptions?.chart ?? { type: 'pie', height: 250 },
        };
      } else {
        this.chartOptions = {
          ...this.chartOptions,
          series: [0, 0, 0],
          labels: ['Low', 'Medium', 'High'],
          chart: this.chartOptions?.chart ?? { type: 'pie', height: 250 },
        };
      }

      // this.cdRef.detectChanges();
    }
    else {
      const totalCount =
        (Number(this.scheduleCount) || 0) +
        (Number(this.unscheduleCount) || 0);

      if (totalCount > 0) {
        const schedule = Number(
          ((this.scheduleCount / totalCount) * 100).toFixed(2)
        );
        const unschedule = Number(
          ((this.unscheduleCount / totalCount) * 100).toFixed(2)
        );

        this.chartOptions = {
          ...this.chartOptions,
          series: [schedule, unschedule],
          labels: ['Schedule', 'Unschedule'],
          chart: this.chartOptions?.chart ?? { type: 'pie', height: 250 },
        };
      } else {
        this.chartOptions = {
          ...this.chartOptions,
          series: [0, 0],
          labels: ['Schedule', 'Unschedule'],
          chart: this.chartOptions?.chart ?? { type: 'pie', height: 250 },
        };
      }

      this.cdRef.detectChanges();
    }
    // ApexCharts final safety guard
    if (
      !Array.isArray(this.chartOptions.series) ||
      this.chartOptions.series.length === 0 ||
      this.chartOptions.series.some(v => v === null || v === undefined || isNaN(v))
    ) {
      this.chartOptions.series = [0];
    }
    if (!this.chartOptions.chart || !this.chartOptions.chart.type) {
      this.chartOptions.chart = {
        height: 250,
        type: 'pie',
      };
    }

    if (
      !Array.isArray(this.chartOptions.labels) ||
      this.chartOptions.labels.length === 0
    ) {
      this.chartOptions.labels = [''];
    }
  }
  truncateTitle(titleValue: string, maxLength: number = 16) {
    return titleValue?.length > maxLength ? titleValue?.substring(0, maxLength)?.toUpperCase() + '...' : titleValue?.toUpperCase();
  }

  // ngDoCheck() {
  //   console.log('ngDoCheck called!');

  // }

  // ngOnDestroy() {
  //   this.dashboard = null;
  //   this.categories = [];
  //   this.chartOptions = {
  //     series: [0],
  //     labels: [''],
  //   };
  // }



}
