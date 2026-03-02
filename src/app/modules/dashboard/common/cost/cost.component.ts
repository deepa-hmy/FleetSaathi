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
  @ViewChild('chart', { static: false }) chart?: ChartComponent;
  public chartOptions!: ChartOptions;
  buttonText = 'This Year';
  @Input() title: any;
  selectedOption = 'thisYear';
  @Input() yearLabourCost: any[] = [];
  @Input() yearPartCost: any[] = [];
  @Input() monthLabourCost: any[] = [];
  @Input() monthPartCost: any[] = [];
  @Input() weekPartCost: any[] = [];
  @Input() weekLabourCost: any[] = [];
  @Input() categories: any[] = [];
  @Output() catogoryCostData = new EventEmitter<any>();
  selectedValue: string = 'All'; // Default value

  constructor(public cdRef: ChangeDetectorRef) {
    this.chartOptions = {
      series: [
        { name: 'Labour Cost:', data: [] },
        { name: 'Part Cost:', data: [] }
      ],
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
        categories: this.categories || [],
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
      yaxis: {
        labels: {
          formatter: function (val) {
            return Math.abs(Math.round(val)).toString();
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

      // ✅ ADD THESE TWO
      tooltip: {},
      responsive: []
    };
  }

  ngOnChanges(changes: SimpleChanges): void {
    console.log('changes', changes);

    // Always ensure arrays exist
    this.yearLabourCost = this.yearLabourCost || [];
    this.yearPartCost = this.yearPartCost || [];
    this.monthLabourCost = this.monthLabourCost || [];
    this.monthPartCost = this.monthPartCost || [];
    this.weekLabourCost = this.weekLabourCost || [];
    this.weekPartCost = this.weekPartCost || [];
    this.categories = this.categories || [];

    // Only update chart if data actually changed
    if (
      changes['yearLabourCost'] ||
      changes['yearPartCost'] ||
      changes['categories']
    ) {
      if (
        Array.isArray(this.yearLabourCost) &&
        Array.isArray(this.yearPartCost) &&
        Array.isArray(this.categories) &&
        this.yearLabourCost.length > 0 &&
        this.yearPartCost.length > 0 &&
        this.categories.length > 0
      ) {
        this.onMenuSelect(this.selectedOption);
      }
    }
  }

  onMenuSelect(option: string) {

    if (
      !Array.isArray(this.yearLabourCost) ||
      !Array.isArray(this.yearPartCost) ||
      !Array.isArray(this.categories)
    ) {
      return;
    }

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

      const labour = this.weekLabourCost || [];
      const part = this.weekPartCost || [];

      const safeLength = Math.min(labour.length, part.length);
      if (safeLength === 0) {
        return;
      }
      this.chartOptions = {
        ...this.chartOptions,
        tooltip: {
          y: {
            formatter: (val: number) => {
              return Math.abs(val).toString();
            },
          },
        },
        series: [
          {
            name: 'Labour Cost:',
            data: labour.slice(0, safeLength),
          },
          {
            name: 'Part Cost:',
            data: part.slice(0, safeLength),
          },
        ],
        xaxis: {
          ...this.chartOptions.xaxis,
          categories: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].slice(0, safeLength),
        },
      };
    }
    if (this.selectedOption === 'thisMonth') {

      const labour = this.monthLabourCost || [];
      const part = this.monthPartCost || [];

      const safeLength = Math.min(labour.length, part.length);
      if (safeLength === 0) {
        return;
      }
      this.chartOptions = {
        ...this.chartOptions,
        tooltip: {
          y: {
            formatter: (val: number) => {
              return Math.abs(val).toString();
            },
          },
        },
        series: [
          {
            name: 'Labour Cost:',
            data: labour.slice(0, safeLength),
          },
          {
            name: 'Part Cost:',
            data: part.slice(0, safeLength),
          },
        ],
        xaxis: {
          ...this.chartOptions.xaxis,
          categories: ['Week-1', 'Week-2', 'Week-3', 'Week-4', 'Week-5'].slice(0, safeLength),
        },
      };
    }
    if (this.selectedOption === 'thisYear') {

      const labour = this.yearLabourCost || [];
      const part = this.yearPartCost || [];
      const cats = this.categories || [];

      const safeLength = Math.min(labour.length, part.length, cats.length);

      if (safeLength === 0) {
        return;
      }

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
            data: labour.slice(0, safeLength),
          },
          {
            name: 'Part Cost:',
            data: part.slice(0, safeLength),
          },
        ],
        xaxis: {
          ...this.chartOptions.xaxis,
          categories: cats.slice(0, safeLength),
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
