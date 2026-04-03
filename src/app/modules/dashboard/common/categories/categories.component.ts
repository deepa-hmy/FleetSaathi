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
  ApexYAxis,
  ApexLegend,
  ApexStroke,
  ApexGrid,
  ApexXAxis,
  ApexFill,
  ApexTooltip,
} from 'ng-apexcharts';
import { ServiceCategoryMasterService } from 'src/app/modules/service-category-master/service-category-master.service';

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
  selector: 'app-categories',
  templateUrl: './categories.component.html',
  styleUrls: ['./categories.component.scss'],
})
export class IssueCategoriesComponent implements OnChanges {
  @Input() title: any;
  @Input() categories: any;
  @Input() totalCategoryCounts: any;
  @Output() catogoryData = new EventEmitter<any>();

  @ViewChild('chart') chart: ChartComponent;
  public chartOptions: Partial<ChartOptions>;
  categoryData: any;
  selectedValue: string = 'All'; // Default value

  constructor(
    public categoryMasterService: ServiceCategoryMasterService,
    public cdRef: ChangeDetectorRef
  ) {
    this.chartOptions = {
      chart: {
        height: 250, // Set Fixed Height
        width: 450,
        type: 'bar',
        toolbar: {
          show: false,
        },
      },
      plotOptions: {
        bar: {
          horizontal: true,
        },
      },
      dataLabels: {
        enabled: false,
      },
      colors: ['#757FEF'],
      stroke: {
        width: 0,
        show: true,
        colors: ['transparent'],
      },
      xaxis: {
        categories: [],
        labels: {
          show: true,
          style: {
            colors: '#a9a9c8',
            fontSize: '14px',
          },
          formatter: function (val: string) {
            return Math.round(Number(val)).toString();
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
            return val + ' ';
          },
        },
      },
      legend: {
        offsetY: 5,
        fontSize: '14px',
        position: 'bottom',
        horizontalAlign: 'center',
        labels: {
          colors: '#5B5B98',
        },
      },
      grid: {
        show: true,
        borderColor: '#EDEFF5',
        strokeDashArray: 5,
      },
    };
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (
      changes &&
      changes['totalCategoryCounts'] &&
      changes['totalCategoryCounts'].currentValue
    ) {
      this.totalCategoryCounts = changes['totalCategoryCounts'].currentValue;
    }
    if (changes && changes['title'] && changes['title'].currentValue) {
      this.title = changes['title'].currentValue;
    }
    if (
      changes &&
      changes['categories'] &&
      changes['categories'].currentValue
    ) {
      this.categories = changes['categories'].currentValue;
    }

    if (Array.isArray(this.totalCategoryCounts) && Array.isArray(this.categories)) {

      /* 🔥 FILTER ZERO COUNT CATEGORIES */
      const filtered = this.categories
        .map((cat: string, index: number) => ({
          category: cat,
          count: Number(this.totalCategoryCounts[index]) || 0
        }))
        .filter(item => item.count > 0);

      const filteredCategories = filtered.map(item => item.category);
      const filteredCounts = filtered.map(item => item.count);

      if (!filteredCategories.length) {
        this.chartOptions = {
          ...this.chartOptions,
          xaxis: {
            ...this.chartOptions.xaxis,
            categories: [],
          },
          series: [
            {
              name:
                this.title === 'Types of Issues'
                  ? 'Total Issue:'
                  : 'Total Services:',
              data: [],
            },
          ],
        };
        this.cdRef.detectChanges();
        return;
      }

      this.chartOptions = {
        ...this.chartOptions,
        xaxis: {
          ...this.chartOptions.xaxis,
          categories: filteredCategories,
        },
        series: [
          {
            name:
              this.title === 'Types of Issues'
                ? 'Total Issue:'
                : 'Total Services:',
            data: filteredCounts,
          },
        ],
      };

      this.cdRef.detectChanges();
    }
  }


onMenuSelect(val: string)
{
  this.selectedValue = val;
  console.log("valllllllll", val);
  this.catogoryData.emit(val);

}
}
