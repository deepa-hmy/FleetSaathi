import { Component, ViewChild } from '@angular/core';
import { MAT_MOMENT_DATE_ADAPTER_OPTIONS, MomentDateAdapter } from '@angular/material-moment-adapter';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MY_FORMATS } from '../../employee-master/employee-master.component';
import { OutWardDashboardService } from './out-ward-dashboard.service';
import { firstValueFrom } from 'rxjs';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { Timestamp } from 'firebase/firestore';

@Component({
  selector: 'app-out-ward-dashboard',
  templateUrl: './out-ward-dashboard.component.html',
  styleUrls: ['./out-ward-dashboard.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ]
})
export class OutWardDashboardComponent {
  currentDate = new Date();
  startDate: any = new Date(this.currentDate);
  endDate: any = this.currentDate.toISOString().split('T')[0];
  yearCount: any = new Array(12).fill(0);
  categoriesYear: any;
  stockOutwardData: any = [];
  stockInwardData: any = [];
  partData: any = [];
  supplierData: any = [];
  employeeData: any = [];
  vehicleData: any = [];
  vehicleCategorieData: any = [];
  vtmData: any = [];
  locationData: any = [];
  availableStockData: any = [];
  vehicleConsumptionData: any = [];
  issuedPartsOfEachLocation: any = [];
  topFiveInwards: any = [];
  topFiveoutWard: any = [];
  topFiveValueInwards: any = [];
  topFiveValueoutWard: any = [];
  totalStockValue: number = 0;
  outwardStockValue: number = 0;
  damageStockCount: number = 0;
  partMap!: Map<string, string>;
  unitPriceMap!: Map<string, number>;
  nearLowStockCount: number = 0;
  lowStockCount: number = 0;
  totalAvailableParts: number = 0;
  displayedColumns: string[] = ['partName', 'availableQty', 'minQtythreshold',];
  dataSource = new MatTableDataSource<any>();
  // @ViewChild(MatPaginator) paginator: MatPaginator;
  // @ViewChild(MatSort) sort: MatSort;
  columnFilteringEnabled = false;
  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'partName',
      header: 'Part Name',
      cell: (element: any) => `${element.partName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'availableQty',
      header: 'Avaiable Qty',
      cell: (element: any) => `${element.availableQty}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'minQtythreshold',
      header: 'Min Qty threshold',
      cell: (element: any) => `${element.minQtythreshold}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];
  minQtythresholdData: any = [];

  recentInwardStockSummary: any = [];
  displayedColumnInwards: string[] = ['partName', 'inwardDate', 'qtyReceived', 'receivedBy', 'supplierName', 'totalValue', 'warehouse'];
  dataSourceInwards = new MatTableDataSource<any>();
  // @ViewChild(MatPaginator) paginator1: MatPaginator;
  // @ViewChild(MatSort) sort1: MatSort;
  columnConfigInwards: ColumnConfig[] = [
    {
      columnDef: 'partName',
      header: 'Part Name',
      cell: (element: any) => `${element.partName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'inwardDate',
      header: 'Inward Date',
      cell: (element: any) => `${element.inwardDate}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'qtyReceived',
      header: 'Qty Received',
      cell: (element: any) => `${element.qtyReceived}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'receivedBy',
      header: 'Received By',
      cell: (element: any) => `${element.receivedBy}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'totalValue',
      header: 'Total Value',
      cell: (element: any) => `${element.totalValue}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'supplierName',
      header: 'Supplier Name',
      cell: (element: any) => `${element.supplierName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'warehouse',
      header: 'Warehouse Name',
      cell: (element: any) => `${element.warehouse}`,
      sortable: true,
      filterable: true,
      width: '100px',
    }
  ]

  recentOutwardStockSummary: any = [];
  displayedColumnOutward: string[] = ['partName', 'issuedQty', 'issuedBy', 'vehicle', 'outwardDate', 'warehouse'];
  dataSourceOutward = new MatTableDataSource<any>();
  // @ViewChild(MatPaginator) paginator2: MatPaginator;
  // @ViewChild(MatSort) sort2: MatSort;
  columnConfigOutward: ColumnConfig[] = [
    {
      columnDef: 'partName',
      header: 'Part Name',
      cell: (element: any) => `${element.partName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'issuedQty',
      header: 'Issued Qty',
      cell: (element: any) => `${element.issuedQty}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'issuedBy',
      header: 'Issued By',
      cell: (element: any) => `${element.issuedBy}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'vehicle',
      header: 'Vehicle Name',
      cell: (element: any) => `${element.vehicle}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'outwardDate',
      header: 'Outward Date',
      cell: (element: any) => `${element.outwardDate}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'warehouse',
      header: 'Warehouse Name',
      cell: (element: any) => `${element.warehouse}`,
      sortable: true,
      filterable: true,
      width: '100px',
    }
  ]

  displayedColumntopFiverInward: string[] = ['partName', 'totalQty', 'totalValue'];
  dataSourcetopFiverInward = new MatTableDataSource<any>();
  // @ViewChild(MatPaginator) paginator3: MatPaginator;
  @ViewChild(MatSort) sort3: MatSort;
  columnConfigtopFiverInward: ColumnConfig[] = [
    {
      columnDef: 'partName',
      header: 'Part Name',
      cell: (element: any) => `${element.partName}`,
      sortable: true,
      filterable: true,
      width: '120px',
    },
    {
      columnDef: 'totalQty',
      header: 'Total Qty',
      cell: (element: any) => `${element.totalQty}`,

      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'totalValue',
      header: 'Total Value',
      cell: (element: any) => `${element.totalValue}`,
      sortable: true,
      filterable: true,
      width: '100px',
    }
  ]

  displayedColumntopFiveroutward: string[] = ['partName', 'totalQty', 'totalValue'];
  dataSourcetopFiverOutward = new MatTableDataSource<any>();
  // @ViewChild(MatPaginator) paginator4: MatPaginator;
  // @ViewChild(MatSort) sort4: MatSort;
  columnConfigtopFiverOutward: ColumnConfig[] = [
    {
      columnDef: 'partName',
      header: 'Part Name',
      cell: (element: any) => `${element.partName}`,
      sortable: true,
      filterable: true,
      width: '120px',
    },
    {
      columnDef: 'totalQty',
      header: 'Total Qty',
      cell: (element: any) => `${element.totalQty}`,

      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'totalValue',
      header: 'Total Value',
      cell: (element: any) => `${element.totalValue}`,
      sortable: true,
      filterable: true,
      width: '100px',
    }
  ]
  dataSourcetopFiveValuedOutward = new MatTableDataSource<any>();
  dataSourcetopFiveValuedInward = new MatTableDataSource<any>();
  // ===== PAGINATORS =====
  @ViewChild('paginatorMinQty') paginatorMinQty!: MatPaginator;
  @ViewChild('paginatorInward') paginatorInward!: MatPaginator;
  @ViewChild('paginatorOutward') paginatorOutward!: MatPaginator;
  @ViewChild('paginatorTopInwardQty') paginatorTopInwardQty!: MatPaginator;
  @ViewChild('paginatorTopOutwardQty') paginatorTopOutwardQty!: MatPaginator;
  @ViewChild('paginatorTopInwardValue') paginatorTopInwardValue!: MatPaginator;
  @ViewChild('paginatorTopOutwardValue') paginatorTopOutwardValue!: MatPaginator;

  constructor(private outWardDashboardService: OutWardDashboardService) {

    const today = new Date();
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(today.getDate() - 90);

    this.startDate = ninetyDaysAgo.toISOString().split('T')[0];
    this.endDate = today.toISOString().split('T')[0];
  }

  async ngOnInit() {
    // this.dataSource.paginator = this.paginator;
    // this.dataSource.sort = this.sort;
    await this.setUpOfData()

  }
  ngAfterViewInit() {
    this.dataSource.paginator = this.paginatorMinQty;

    this.dataSourceInwards.paginator = this.paginatorInward;
    this.dataSourceOutward.paginator = this.paginatorOutward;

    this.dataSourcetopFiverInward.paginator = this.paginatorTopInwardQty;
    this.dataSourcetopFiverOutward.paginator = this.paginatorTopOutwardQty;

    this.dataSourcetopFiveValuedInward.paginator = this.paginatorTopInwardValue;
    this.dataSourcetopFiveValuedOutward.paginator = this.paginatorTopOutwardValue;
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }


  async setUpOfData() {
    this.availableStockData = [];
    this.locationData = await firstValueFrom(this.outWardDashboardService.getAllLocationData());

    let locationIds = this.locationData.map((data: any) => data.id);
    console.log("locationIds", locationIds);

    for (const warehouseId of locationIds) {
      // console.log('Doc ID:', warehouseId);

      const availableStockData = await firstValueFrom(this.outWardDashboardService.getAvailableStockData(warehouseId));
      // console.log("availableStockData", availableStockData);

      if (availableStockData.length > 0) {
        this.availableStockData.push(...availableStockData);
      }
    }

    this.stockOutwardData = await firstValueFrom(this.outWardDashboardService.getAllStockOutwardEntry());
    this.stockInwardData = await firstValueFrom(this.outWardDashboardService.getAllStockInwardToSid());
    this.partData = await firstValueFrom(this.outWardDashboardService.getAllPartMaterialData());
    this.supplierData = await firstValueFrom(this.outWardDashboardService.getAllSupplierData());
    this.employeeData = await firstValueFrom(this.outWardDashboardService.getAllEmployeeData());
    this.vehicleData = await firstValueFrom(this.outWardDashboardService.getAllVehicleData());
    this.vtmData = await firstValueFrom(this.outWardDashboardService.getAllVehicleTypeMaster());
    this.vehicleCategorieData = await firstValueFrom(this.outWardDashboardService.getAllVehicleCategories());
    await this.getAllStatus();
  }


  async onDateChange() {
    await this.getAllStatus();
  }


  async getAllStatus() {

    console.log("PART MASTER SAMPLE:", this.partData[0]);

    // 🔥 SAMPLE MODE NORMALIZATION FIX (ADD THIS BLOCK)
    const currentMode = this.outWardDashboardService['backendService'].isSampleMode.value.isSampleMode;

    const normalizeSample = (item: any) => {
      if (item.isSampleMode) return item.isSampleMode;
      if (item.isSample === true) return 'On';
      if (item.isSample === false) return 'Off';
      return 'Off';
    };

    this.stockInwardData = this.stockInwardData.filter(
      (item: any) => ['both', currentMode].includes(normalizeSample(item))
    );

    this.stockOutwardData = this.stockOutwardData.filter(
      (item: any) => ['both', currentMode].includes(normalizeSample(item))
    );

    // Build part name map
    this.partMap = new Map(
      this.partData.map((item: any) => [
        String(item.id),
        String(item.partName)
      ])
    );

    // Build latest unit price map from inward data
    this.unitPriceMap = new Map();

    this.stockInwardData.forEach((entry: any) => {
      entry.parts?.forEach((part: any) => {
        this.unitPriceMap.set(
          String(part.sid),
          Number(part.unitPrice) || 0
        );
      });
    });

    this.categoriesYear = this.getMonthDifference(this.startDate, this.endDate);
    this.yearCount = new Array(this.categoriesYear.length).fill(0);

    let filterOutwardData = this.stockOutwardData.filter((x: any) => {

      const outwardDateDate = x?.outwardDate instanceof Timestamp
        ? x.outwardDate.toDate()
        : new Date(x?.outwardDate);

      let outwardDateOnly = outwardDateDate ? new Date(outwardDateDate) : null;
      if (outwardDateOnly) outwardDateOnly.setHours(0, 0, 0, 0);

      let startDateOnly = this.startDate
        ? new Date(this.startDate)
        : null;

      let endDateOnly = this.endDate
        ? new Date(this.endDate)
        : null;

      if (startDateOnly) startDateOnly.setHours(0, 0, 0, 0);
      if (endDateOnly) {
        endDateOnly.setHours(23, 59, 59, 999); // include full end day
      }

      return (
        outwardDateOnly &&
        (!startDateOnly || outwardDateOnly >= startDateOnly) &&
        (!endDateOnly || outwardDateOnly <= endDateOnly)
      );
    });
    let filterInwardData = this.stockInwardData
      // .filter((x: any) => x.inwardType === 'supplierInward') // 👈 ADD THIS LINE
      .filter((x: any) => {

        const inwardDateDate = x?.inwardDate instanceof Timestamp
          ? x.inwardDate.toDate()
          : new Date(x?.inwardDate);

        let inwardDateOnly = inwardDateDate ? new Date(inwardDateDate) : null;
        if (inwardDateOnly) inwardDateOnly.setHours(0, 0, 0, 0);
        let startDateOnly = this.startDate
          ? new Date(this.startDate)
          : null;

        let endDateOnly = this.endDate
          ? new Date(this.endDate)
          : null;

        if (startDateOnly) startDateOnly.setHours(0, 0, 0, 0);
        if (endDateOnly) endDateOnly.setHours(23, 59, 59, 999);

        return (
          inwardDateOnly &&
          (!startDateOnly || inwardDateOnly >= startDateOnly) &&
          (!endDateOnly || inwardDateOnly <= endDateOnly)
        );

      });
    console.log("Start Date:", this.startDate);
    console.log("End Date:", this.endDate);
    console.log("Filtered Inward Count:", filterInwardData.length);
    console.log("Filtered Outward Count:", filterOutwardData.length);
    console.log("Outward Count:", filterOutwardData.length);
    console.log("Inward Count:", filterInwardData.length);
    console.log("filterOutwardData", filterOutwardData);
    console.log("filterInwardData", filterInwardData);
    console.log("this.availableStockData", this.availableStockData);

    // await this.getTotalStockValue()
    this.totalAvailableParts = this.availableStockData
      .reduce((sum: number, item: any) => sum + (item.availableQty || 0), 0);

    await this.getTotalInwardStockValue(filterInwardData)
    await this.getLowStockItemCount()
    await this.getNearLowStockItemCount()
    // await this.damageStockCountAndValuation() // (not ready to use)
    await this.getTotalOutwardStockValue(filterOutwardData)
    await this.getMinQtythreshold();
    await this.getRecentInwardStockSummary(filterInwardData);
    await this.getRecentOutwardStockSummary(filterOutwardData);
    await this.getvehicleConsumption(filterOutwardData);
    await this.getPartIssuedLocations(filterOutwardData);
    await this.getTopFiveInwardsItems(filterInwardData);
    await this.getTopFiveOutwardsItems(filterOutwardData);

  }
  // total of avalibale sotck data
  // async getTotalStockValue() {
  //   // Calulating Total Stock Value
  //   let totalVariable = 0;
  //   this.availableStockData.forEach((item: any) => {
  //     let latestUnitPrice = 0;
  //     for (const data of this.stockInwardData || []) {
  //       const matchedPart = data.parts?.find((part: any) => part.sid === item.id);
  //       if (matchedPart) {
  //         // console.log(`matchedPart`, matchedPart);

  //         latestUnitPrice = matchedPart.unitPrice;
  //         break;
  //       }
  //     }
  //     const itemTotal = item.availableQty * latestUnitPrice;
  //     totalVariable += itemTotal;
  //   });
  //   this.totalStockValue = totalVariable;
  //   console.log('Grand Total Price:', totalVariable);
  // }

  // getTotalInwardStockValue(inwardData: any) {
  //   let totalInwardStockValue = 0;

  //   inwardData.forEach((item: any) => {
  //     item.parts.forEach((part: any) => {
  //       totalInwardStockValue += part.totalValue;
  //     });
  //   });

  //   this.totalStockValue = totalInwardStockValue;
  //   console.log('Grand Total Price:', this.totalStockValue);
  //   console.log(typeof this.totalStockValue, this.totalStockValue);
  // }
  getTotalInwardStockValue(inwardData: any) {
    let totalInwardStockValue = 0;

    console.log("------- VERIFY TOTAL STOCK VALUE -------");

    // Log each part
    inwardData.forEach((item: any) => {
      item.parts.forEach((part: any) => {
        console.log(
          "Part:", part.sid,
          "Qty:", part.qtyReceived,
          "Unit Price:", part.unitPrice,
          "TotalValue:", part.totalValue
        );
      });
    });

    // Calculate the total
    inwardData.forEach((item: any) => {
      item.parts.forEach((part: any) => {
        totalInwardStockValue += Number(part.totalValue) || 0;
      });
    });

    console.log("Computed Total:", totalInwardStockValue);
    console.log("---------------------------------------");

    this.totalStockValue = Number(totalInwardStockValue.toFixed(2));
    console.log("Final Total:", this.totalStockValue);
  }


  getLowStockItemCount() {
    this.lowStockCount = 0;

    const partMinStockMap = new Map<string, number>(
      this.partData.map((p: any) => [
        String(p.id),
        Number(p.minStock ?? 0)
      ])
    );


    this.availableStockData.forEach((item: any) => {
      const minStockRaw = partMinStockMap.get(String(item.part));

      const minStock = Number(minStockRaw ?? 0);

      if (minStock > 0 && item.availableQty <= minStock) {
        this.lowStockCount++;
      }

    });
  }





  getNearLowStockItemCount() {
    this.nearLowStockCount = 0;
    console.log("---- VERIFY NEARING LOW STOCK ITEMS ----");
    //on part master have feild (Minimum Stock Quantatity) if stock is less then then its fall here
    this.availableStockData.forEach((item: any) => {
      this.partData.forEach((part: any) => {
        if (part.id == item.part) {

          const minStockValue: number = Number(part.minStock ?? 0);

          if (minStockValue > 0 && item.availableQty > minStockValue) {

            const threshold = minStockValue * 1.2;

            if (item.availableQty < threshold) {
              this.nearLowStockCount++;
            }

          }
        }

      })
    })
  }

  // damageStockCountAndValuation(){

  // }

  getTotalOutwardStockValue(outwardData: any) {

    let totalOutwardStockValue = 0;

    outwardData.forEach((item: any) => {
      item.parts.forEach((part: any) => {

        const issuedQty =
          part.usedIussedQty > 0
            ? part.usedIussedQty
            : part.issuedQty > 0
              ? part.issuedQty
              : 0;

        const unitPrice = this.unitPriceMap.get(String(part.sid)) || 0;

        const itemTotal = issuedQty * unitPrice;

        totalOutwardStockValue += itemTotal;

      });
    });

    this.outwardStockValue = Number(totalOutwardStockValue.toFixed(2));
  }



  // displayedColumns: string[] = ['partName', 'availableQty', 'nearLowStockCount',];
  getMinQtythreshold() {
    let stockCount = 0;;
    this.minQtythresholdData = [];
    this.availableStockData.forEach((item: any) => {
      this.partData.forEach((part: any) => {
        if (part.id == item.part) {

          const minStockValue: number = Number(part.minStock ?? 0);

          if (minStockValue > 0 && item.availableQty > minStockValue) {

            const threshold = minStockValue * 1.2;

            if (item.availableQty < threshold) {

              let data = {
                partName: part.partName,
                availableQty: item.availableQty,
                minQtythreshold: minStockValue
              };

              this.minQtythresholdData.push(data);
            }
          }
        }

      })
    })
    this.dataSource.data = this.minQtythresholdData;
    console.log("minQtythresholdData", this.minQtythresholdData);
  }

  getRecentInwardStockSummary(inwardData: any) {
    // displayedColumnInwards: string[] = ['partName', 'qtyReceived', 'ftotalValue','supplierName','warehouse'];
    this.recentInwardStockSummary = [];

    const partMap = this.partMap;


    const locationMap = new Map(this.locationData?.map((item: any) => [item.id, item.locationName]));
    const supplierMap = new Map(this.supplierData?.map((item: any) => [item.id, item.vendorName]));
    const employeeMap = new Map(this.employeeData?.map((item: any) => [item.id, item.name]));

    let recentData = inwardData;

    console.log("this.partData -->", partMap)
    console.log("Recent 1 Week Inward Stock Data:", recentData);
    console.log("availableStockData", this.availableStockData?.length);

    recentData.forEach((item: any) => {

      let totalQty = 0;
      let totalValue = 0;
      let validPartFound = false;

      item.parts?.forEach((part: any) => {

        const stockRecord = this.availableStockData.find(
          (stock: any) => stock.id === part.sid
        );

        const masterPartId = stockRecord?.part;
        const partName = partMap.get(String(masterPartId));

        // 🚫 If part name missing → skip
        if (!partName) return;

        validPartFound = true;

        totalQty += Number(part.qtyReceived) || 0;
        totalValue += Number(part.totalValue) || 0;
      });

      // 🚫 If no valid part → do not push row
      if (!validPartFound) return;

      let data = {
        partName: item.parts
          ?.map((part: any) => {
            const stockRecord = this.availableStockData.find(
              (stock: any) => stock.id === part.sid
            );
            const masterPartId = stockRecord?.part;
            return partMap.get(String(masterPartId));
          })
          .filter((name: any) => !!name)
          .join(', '),
        qtyReceived: totalQty,
        totalValue: Number(totalValue.toFixed(2)),
        inwardDate: item?.inwardDate instanceof Timestamp
          ? item.inwardDate.toDate()
          : item?.inwardDate,
        supplierName:
          supplierMap.get(item.supplierName)
          || item.supplierName
          || '-',
        receivedBy:
          employeeMap.get(item.receivedBy)
          || item.receivedBy
          || '-',
        warehouse: locationMap.get(item.warehouse) || null,
      };

      this.recentInwardStockSummary.push(data);

    });
    this.dataSourceInwards.data = this.recentInwardStockSummary;
    // console.log("recentInwardStockSummary", this.recentInwardStockSummary);
  }

  getRecentOutwardStockSummary(outwardData: any) {
    // displayedColumnInwards: string[] = ['partName', 'qtyReceived', 'ftotalValue','supplierName','warehouse'];
    this.recentOutwardStockSummary = [];
    // Go back 7 days

    const partMap = this.partMap;

    const locationMap = new Map(this.locationData?.map((item: any) => [item.id, item.locationName]));
    const supplierMap = new Map(this.supplierData?.map((item: any) => [item.id, item.vendorName]));
    const employeeMap = new Map(this.employeeData?.map((item: any) => [item.id, item.name]));
    const vehicleMap = new Map(this.vehicleData?.map((item: any) => [item.id, item.numberPlate]));

    let recentData = outwardData;


    console.log("Recent 1 Week outward Stock Data:", recentData);
    recentData.forEach((item: any) => {

      let totalIssuedQty = 0;
      let validPartFound = false;

      item.parts?.forEach((part: any) => {

        const stockRecord = this.availableStockData.find(
          (stock: any) => stock.id === part.sid
        );

        const masterPartId = stockRecord?.part;
        const partName = partMap.get(String(masterPartId));

        // 🚫 Skip if part missing
        if (!partName) return;

        validPartFound = true;

        const issuedQty =
          part.usedIussedQty > 0
            ? part.usedIussedQty
            : part.issuedQty > 0
              ? part.issuedQty
              : 0;

        totalIssuedQty += issuedQty;
      });

      // 🚫 If no valid part → skip row
      if (!validPartFound) return;

      let data = {
        partName: item.parts
          ?.map((part: any) => {
            const stockRecord = this.availableStockData.find(
              (stock: any) => stock.id === part.sid
            );
            const masterPartId = stockRecord?.part;
            return partMap.get(String(masterPartId));
          })
          .filter((name: any) => !!name)
          .join(', '),
        issuedQty: totalIssuedQty,
        outwardDate: item?.outwardDate instanceof Timestamp
          ? item.outwardDate.toDate()
          : item?.outwardDate,
        vehicle: vehicleMap.get(item.vehicle) || null,
        issuedBy: employeeMap.get(item?.issuedBy) || '-',
        warehouse: locationMap.get(item.warehouse) || null,
      };

      this.recentOutwardStockSummary.push(data);

    });
    this.dataSourceOutward.data = this.recentOutwardStockSummary;
    console.log("recentOutwardStockSummary", this.recentOutwardStockSummary);
  }

  getvehicleConsumption(outwardData: any) {
    this.vehicleConsumptionData = [];

    const vehicleMap = new Map<string, string>(
      this.vehicleData?.filter((item: any) => item.vehicleTypeMaster != null) // excludes null and undefined
        .map((item: any) => [item.id, item.vehicleTypeMaster])
    );


    const vtmMap = new Map<string, string>(
      this.vtmData?.map((item: any) => [item.id, item.categoryId])
    );

    const vehicleCategoriesMap = new Map<string, string>(
      this.vehicleCategorieData?.map((item: any) => [item.id, item.value])
    );

    console.log("vehicleMap", vehicleMap);

    const consumptionMap = new Map<string, number>();

    outwardData.forEach((entry: any) => {
      const vehicleId = entry.vehicle;
      const vtmId = vehicleMap.get(vehicleId);
      const vehicleCategroyId = vtmMap.get(vtmId ?? '');
      const vehicleCategoryName = vehicleCategoriesMap.get(vehicleCategroyId ?? '');

      // Ensure vehicleName is a string
      if (typeof vehicleCategoryName === 'string') {
        entry.parts?.forEach((part: any) => {
          const issuedQty =
            part.usedIussedQty > 0
              ? part.usedIussedQty
              : part.issuedQty > 0
                ? part.issuedQty
                : 0;

          const existingQty = consumptionMap.get(vehicleCategoryName) || 0;
          consumptionMap.set(vehicleCategoryName, existingQty + issuedQty);

        });
      }
    });

    console.log("consumptionMap", consumptionMap);

    this.vehicleConsumptionData = Array.from(consumptionMap.entries()).map(
      ([vehicleName, qty]) => ({ [vehicleName]: qty })
    );

    console.log("Vehicle Consumption Data:", this.vehicleConsumptionData);
  }
  //   consumptionMap.entries()
  //   If your Map is:
  //     Map {
  //   "MH04AA1234" => 5,
  //     "MH04BB5678" => 3
  // }
  //    Then consumptionMap.entries() yields:
  // [
  //   ["MH04AA1234", 5],
  //   ["MH04BB5678", 3]
  // ]
  //     after this
  //   .map(([vehicleName, qty]) => ({ [vehicleName]: qty }))
  //   .map() processes each[key, value] pair.

  // The function takes the vehicleName and qty, and returns a new object using computed property name syntax.
  //   to { [vehicleName]: qty }

  //     This allows the key of the object to be dynamic.

  //     ["MH04AA1234", 5] → { MH04AA1234: 5 }
  // ["MH04BB5678", 3] → { MH04BB5678: 3 }
  // Final Output:

  // [
  //   { MH04AA1234: 5 },
  //   { MH04BB5678: 3 }
  // ]

  // getPartIssuedLocations(outwardData: any) {

  //   const filteredOutwardData = outwardData.filter((item: any) => item?.stockIssueId || item?.stockIssueId == null);
  //   console.log("filteredOutwardData", filteredOutwardData)

  //   let totalAvailableQty = this.availableStockData.reduce((total: any, item: any) => total + item.availableQty, 0);
  //   console.log("totalAvailableQty", totalAvailableQty)
  //   const partMap = new Map(this.partData?.map((item: any) => [item.id, item.partName]));

  //   const issuedPartMap = new Map<string, { partId: string; partName: string; partCount: number }>();

  //   filteredOutwardData.forEach((outwarditem: any) => {
  //     outwarditem.parts.forEach((part: any) => {
  //       let partId = this.availableStockData.find((item: any) => item?.id == part.sid)?.part;
  //       const partName: any = partMap.get(partId) ?? "Unknown";
  //       const existing = issuedPartMap.get(partName);

  //       if (existing) {
  //         existing.partCount += part.issuedQty;
  //       } else {
  //         issuedPartMap.set(partId, {
  //           partId,
  //           partName,
  //           partCount: part.issuedQty
  //         });
  //       }
  //     });
  //   });

  //   this.issuedPartsOfEachLocation = Array.from(issuedPartMap.values());
  //   console.log("issuedPartsOfEachLocation", this.issuedPartsOfEachLocation);
  // }

  getPartIssuedLocations(outwardData: any) {
    console.log("getPartIssuedLocations() CALLED");
    console.log("Incoming outwardData:", outwardData);

    const filteredOutwardData = outwardData.filter((item: any) => item?.stockIssueId || item?.stockIssueId == null);
    console.log("Filtered Outward Data:", filteredOutwardData);

    if (!filteredOutwardData.length) {
      console.log("⚠️ No outward data found after filter");
      return;
    }

    const partMap = this.partMap;


    const issuedPartMap = new Map();

    filteredOutwardData.forEach((outwardItem: any, i: number) => {
      console.log(`➡️ Processing outward item #${i}:`, outwardItem);

      outwardItem.parts?.forEach((part: any, j: number) => {
        console.log(`Part #${j}:`, part);
        // Step 1: Find stock record using sid
        const stockRecord = this.availableStockData.find(
          (stock: any) => stock.id === part.sid
        );
        // Step 2: Get master part id
        const masterPartId = stockRecord?.part;
        // Step 3: Resolve name
        const partName =
          this.partMap.get(String(masterPartId)) || 'Unknown Part';
        const issuedQty =
          part.usedIussedQty > 0
            ? part.usedIussedQty
            : part.issuedQty > 0
              ? part.issuedQty
              : 0;

        let existing = issuedPartMap.get(partName);

        if (existing) {
          existing.partCount += issuedQty;
        } else {
          issuedPartMap.set(partName, {
            part,
            partName,
            partCount: issuedQty
          });
        }

      });
    });

    this.issuedPartsOfEachLocation = Array.from(issuedPartMap.values());
    console.log("✅ Final issuedPartsOfEachLocation:", this.issuedPartsOfEachLocation);
  }


  // getTopFiveInwardsItems(inwardData:any){
  //   inwardData.forEach((item:any) => {
  //     item.parts.forEach((part:any) => {
  //       let partId = this.availableStockData.find((item:any) => item?.sid == part?.sid)?.part;
  //       let data = {
  //         partName: this.partData.find((item:any) => item?.id == partId)?.partName,
  //         qtyReceived: part.qtyReceived,
  //         totalValue: part.totalValue,
  //         inwardDate: item?.inwardDate instanceof Timestamp ? item.inwardDate.toDate() : item?.inwardDate,
  //       }
  //       this.topFiveInwards.push(data);
  //     })
  //   })
  //   console.log("topFiveInwards",this.topFiveInwards);

  // }

  getTopFiveInwardsItems(inwardData: any) {

    const partMap = this.partMap;


    const topFiveInwards = new Map<string, { partName: string; totalQty: number; totalValue: number }>();

    inwardData.forEach((item: any) => {

      item.parts.forEach((part: any) => {
        const stockRecord = this.availableStockData.find(
          (stock: any) => stock.id === part.sid
        );

        const masterPartId = stockRecord?.part;

        let partName =
          partMap.get(String(masterPartId)) || 'Unknown Part';


        // const existing = topFiveInwards.get(partName);

        // if (existing) {
        //   existing.totalQty += part.qtyReceived;
        //   existing.totalValue += part.totalValue;
        // } else {
        //   topFiveInwards.set(partName, {
        //     partName,
        //     totalValue: part.totalValue,
        //     totalQty: part.qtyReceived
        //   });
        // }
        const existing = topFiveInwards.get(partName);

        if (existing) {
          existing.totalQty += Number(part.qtyReceived) || 0;
          existing.totalValue += Number(part.totalValue) || 0;
        } else {
          topFiveInwards.set(partName, {
            partName,
            totalQty: part.qtyReceived,
            totalValue: Number((Number(part.totalValue) || 0).toFixed(2))
          });
        }

      });
    });

    let topFiveInwardsArray = Array.from(topFiveInwards.values());

    // ✅ ROUND HERE (VERY IMPORTANT)
    topFiveInwardsArray.forEach((item) => {
      item.totalValue = Number(item.totalValue.toFixed(2));
    });

    let sortByQty = [...topFiveInwardsArray]
      .sort((a: any, b: any) => b.totalQty - a.totalQty)
      .slice(0, 5);

    let sortByValue = [...topFiveInwardsArray]
      .sort((a: any, b: any) => b.totalValue - a.totalValue)
      .slice(0, 5);
    this.topFiveInwards = sortByQty;
    console.log("topFiveInwards", this.topFiveInwards);
    this.dataSourcetopFiverInward.data = this.topFiveInwards;
    this.dataSourcetopFiveValuedInward.data = sortByValue;
  }


  getTopFiveOutwardsItems(outwardData: any) {
    const partMap = this.partMap;


    const topFiveoutWard = new Map<string, { partName: string; totalQty: number; totalValue: number }>();
    let totalOutwardStockValue = 0;

    outwardData.forEach((item: any) => {
      item.parts.forEach((part: any) => {
        // Get latest unit price from inward data
        let latestUnitPrice = 0;
        const unitPrice = this.unitPriceMap.get(String(part.sid)) || 0;

        const issuedQty =
          part.usedIussedQty > 0
            ? part.usedIussedQty
            : part.issuedQty > 0
              ? part.issuedQty
              : 0;

        const itemTotal = issuedQty * unitPrice;



        totalOutwardStockValue += itemTotal;
        const stockRecord = this.availableStockData.find(
          (stock: any) => stock.id === part.sid
        );

        const masterPartId = stockRecord?.part;

        const partName =
          partMap.get(String(masterPartId)) || 'Unknown Part';

        const existing = topFiveoutWard.get(partName);

        if (existing) {
          existing.totalQty += issuedQty;
          existing.totalValue += itemTotal;
        } else {
          topFiveoutWard.set(partName, {
            partName,
            totalQty: issuedQty,
            totalValue: Number(itemTotal.toFixed(2))
          });

        }
      });
    });

    // Sort and assign
    const topFiveOutwardArray = Array.from(topFiveoutWard.values());

    // ✅ ROUND HERE
    topFiveOutwardArray.forEach((item) => {
      item.totalValue = Number(item.totalValue.toFixed(2));
    });

    this.topFiveoutWard = [...topFiveOutwardArray]
      .sort((a, b) => b.totalQty - a.totalQty)
      .slice(0, 5);

    let sortByValue = [...topFiveOutwardArray]
      .sort((a, b) => b.totalValue - a.totalValue)
      .slice(0, 5);

    console.log("topFiveoutWard", this.topFiveoutWard);
    this.dataSourcetopFiverOutward.data = this.topFiveoutWard;
    this.dataSourcetopFiveValuedOutward.data = sortByValue;
  }

  getNameById(id: any, type: string) {
    if (type == 'part') {
      let part = this.partData.find((item: any) => item.id == id);
      return part?.partName || '-';

    }
  }

  getMonthDifference(startDate: string, endDate: string): string[] {
    const start = new Date(startDate);
    const end = new Date(endDate);

    const months: string[] = [];
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    while (start <= end) {
      months.push(monthNames[start.getMonth()]); // Add month name to array
      start.setMonth(start.getMonth() + 1);      // Move to next month
    }

    return months;
  }
}
