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
  ApexPlotOptions,
  ApexXAxis,
  ApexGrid,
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
  plotOptions?: ApexPlotOptions;
};

@Component({
  selector: 'app-severity',
  templateUrl: './severity.component.html',
  styleUrls: ['./severity.component.scss'],
})
export class IssueSeverityComponent implements OnChanges {
  @ViewChild('chart', { static: false }) chart?: ChartComponent;
  public chartOptions!: ChartOptions;
  /** pie | horizontalBar | donut — bar/donut replace amateur pie defaults where useful */
  chartVisualization: 'pie' | 'horizontalBar' | 'donut' = 'pie';
  barChartOptions: {
    series?: { name: string; data: number[] }[];
    chart?: ApexChart;
    xaxis?: ApexXAxis;
    plotOptions?: ApexPlotOptions;
    dataLabels?: ApexDataLabels;
    colors?: string[];
    tooltip?: ApexTooltip;
    legend?: ApexLegend;
    grid?: ApexGrid;
  } = {};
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
  get isBarChartReady(): boolean {
    if (this.chartVisualization !== 'horizontalBar') return false;
    const s = this.barChartOptions?.series?.[0] as { data?: number[] } | undefined;
    return Array.isArray(s?.data) && (s?.data?.length ?? 0) > 0;
  }

  get isDonutReady(): boolean {
    if (this.chartVisualization !== 'donut') return false;
    return (
      Array.isArray(this.chartOptions?.series) &&
      this.chartOptions.series.length >= 1 &&
      this.chartOptions.series.every(
        (v: any) => v !== null && v !== undefined && !isNaN(v)
      )
    );
  }

  /** Legacy pie / non-axis charts */
  get isPieChartReady(): boolean {
    if (this.chartVisualization !== 'pie') return false;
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
      this.chartOptions = { ...this.chartOptions, chart: {  height: 250, ...this.chartOptions.chart, type: 'pie',} };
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

    this.chartVisualization = 'pie';
    this.barChartOptions = {};

    if (
      this.dashboard === 'vehicleCategory' ||
      this.dashboard === 'vehicleFuelType' ||
      this.dashboard === 'trip' ||
      this.dashboard === 'documentCategory' ||
      this.dashboard === 'vehicleConsumption'
    ) {
      let categoriesData =
        Array.isArray(this.categories) && this.categories.length
          ? [...this.categories]
          : [];

      categoriesData = categoriesData.filter(
        (category: { [key: string]: number }) =>
          Number(Object.values(category)[0]) > 0
      );

      if (!categoriesData.length) {
        this.chartVisualization = 'horizontalBar';
        this.barChartOptions = {
          series: [{ name: 'Count', data: [0] }],
          chart: { type: 'bar', height: 200, toolbar: { show: false } },
          plotOptions: { bar: { horizontal: true } },
          xaxis: { categories: ['—'] },
          dataLabels: { enabled: false },
          grid: { borderColor: '#f1f1f1' },
        };
        this.cdRef.detectChanges();
        return;
      }

      const pairs = categoriesData.map(
        (category: { [key: string]: number }) => ({
          label: Object.keys(category)[0],
          value: Number(Object.values(category)[0]) || 0,
        })
      );
      pairs.sort((a, b) => b.value - a.value);
      const top = pairs.slice(0, 10);
      const restSum = pairs.slice(10).reduce((s, p) => s + p.value, 0);
      if (restSum > 0) {
        top.push({ label: 'Other', value: restSum });
      }
      let h = Math.min(140 + top.length * 28, 440);
      if (this.height != null && !isNaN(Number(this.height))) {
        h = Math.min(h, Number(this.height));
      }
      this.chartVisualization = 'horizontalBar';
      this.barChartOptions = {
        series: [{ name: 'Count', data: top.map((p) => p.value) }],
        chart: { type: 'bar', height: h, toolbar: { show: false } },
        plotOptions: {
          bar: { horizontal: true, borderRadius: 4, barHeight: '75%' },
        },
        colors: ['#757FEF'],
        dataLabels: {
          enabled: true,
          formatter: (val: number) =>
            val % 1 === 0 ? String(val) : val.toFixed(1),
        },
        xaxis: {
          categories: top.map((p) => p.label),
          labels: { style: { fontSize: '11px' } },
        },
        tooltip: { y: { formatter: (val: number) => String(val) } },
        legend: { show: false },
        grid: { borderColor: '#f1f1f1' },
      };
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
        this.chartVisualization = 'horizontalBar';
        this.barChartOptions = {
          series: [{ name: 'Fuel', data: [0] }],
          chart: { type: 'bar', height: 200, toolbar: { show: false } },
          plotOptions: { bar: { horizontal: true } },
          xaxis: { categories: ['—'] },
          dataLabels: { enabled: false },
          grid: { borderColor: '#f1f1f1' },
        };
        return;
      }

      const pairs = fuelCategories
        .map((c: any) => ({
          label: c.label || 'Unknown',
          value: Number(c.fuelAmount) || 0,
          units: c.units,
        }))
        .filter((p) => p.value > 0);
      pairs.sort((a, b) => b.value - a.value);
      const top = pairs.slice(0, 10);
      const rest = pairs.slice(10).reduce((s, p) => s + p.value, 0);
      if (rest > 0) top.push({ label: 'Other', value: rest, units: undefined });
      let h = Math.min(140 + top.length * 28, 440);
      if (this.height != null && !isNaN(Number(this.height))) {
        h = Math.min(h, Number(this.height));
      }
      this.chartVisualization = 'horizontalBar';
      this.barChartOptions = {
        series: [{ name: 'Fuel amount', data: top.map((p) => p.value) }],
        chart: { type: 'bar', height: h, toolbar: { show: false } },
        plotOptions: {
          bar: { horizontal: true, borderRadius: 4, barHeight: '75%' },
        },
        colors: ['#90C6E0'],
        dataLabels: {
          enabled: true,
          formatter: (val: number) =>
            val % 1 === 0 ? String(val) : val.toFixed(1),
        },
        xaxis: {
          categories: top.map((p) => p.label),
          labels: { style: { fontSize: '11px' } },
        },
        tooltip: {
          y: { formatter: (val: number) => String(val) },
        },
        legend: { show: false },
        grid: { borderColor: '#f1f1f1' },
      };
    }
    else if (this.dashboard === 'docRenewalCount') {
      const pctRaw = this.totalDocLength
        ? (Number(this.renewalCount) / Number(this.totalDocLength)) * 100
        : 0;
      const pct = Number(pctRaw.toFixed(2));
      const remainder = Math.max(0, Number((100 - pct).toFixed(2)));
      this.chartVisualization = 'donut';
      this.chartOptions = {
        ...this.chartOptions,
        series: [pct, remainder],
        labels: ['On-time renewals', 'Remaining'],
        chart: { type: 'donut', height: 280 },
        colors: ['#00b69b', '#E5E7EB'],
        stroke: { width: 0 },
        dataLabels: { enabled: true },
        legend: { show: true, position: 'bottom' },
        plotOptions: {
          pie: {
            donut: {
              size: '70%',
              labels: {
                show: true,
                name: { show: true },
                value: { show: true },
                total: {
                  show: true,
                  label: 'Renewal rate',
                  formatter: () => `${pct}%`,
                },
              },
            },
          },
        },
        tooltip: {
          y: {
            formatter: (value: number) => `${value}%`,
          },
        },
      };
    } else if (this.dashboard === 'issue') {
      const lowVal = Number(this.lowSeverity) || 0;
      const mediumVal = Number(this.mediumSeverity) || 0;
      const highVal = Number(this.highSeverity) || 0;
      this.chartVisualization = 'horizontalBar';
      this.barChartOptions = {
        series: [{ name: 'Faults', data: [highVal, mediumVal, lowVal] }],
        chart: { type: 'bar', height: 280, toolbar: { show: false } },
        plotOptions: {
          bar: {
            horizontal: true,
            distributed: true,
            borderRadius: 4,
            barHeight: '62%',
          },
        },
        colors: ['#E53935', '#FB8C00', '#43A047'],
        dataLabels: {
          enabled: true,
          formatter: (val: number) => String(val),
        },
        xaxis: { categories: ['High', 'Medium', 'Low'] },
        tooltip: {
          y: { formatter: (val: number) => `${val} faults` },
        },
        legend: { show: false },
        grid: { borderColor: '#f1f1f1' },
      };
    } else {
      const s = Number(this.scheduleCount) || 0;
      const u = Number(this.unscheduleCount) || 0;
      this.chartVisualization = 'horizontalBar';
      this.barChartOptions = {
        series: [{ name: 'Services', data: [s, u] }],
        chart: { type: 'bar', height: 240, toolbar: { show: false } },
        plotOptions: {
          bar: {
            horizontal: true,
            distributed: true,
            borderRadius: 4,
            barHeight: '58%',
          },
        },
        colors: ['#00b69b', '#757FEF'],
        dataLabels: {
          enabled: true,
          formatter: (val: number) => String(val),
        },
        xaxis: { categories: ['Scheduled', 'Unscheduled'] },
        tooltip: {
          y: { formatter: (val: number) => `${val} services` },
        },
        legend: { show: false },
        grid: { borderColor: '#f1f1f1' },
      };
      this.cdRef.detectChanges();
    }

    if (this.chartVisualization === 'horizontalBar') {
      return;
    }

    if (
      !Array.isArray(this.chartOptions.series) ||
      this.chartOptions.series.length === 0 ||
      this.chartOptions.series.some(
        (v) => v === null || v === undefined || isNaN(Number(v))
      )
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
