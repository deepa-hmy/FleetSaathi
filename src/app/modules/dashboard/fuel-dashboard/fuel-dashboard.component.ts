import { Component, OnInit } from '@angular/core';
import { FuelDashboardService } from './fuel-dashboard.service';
import { VehicleDashboardService } from '../vehicle-dashboard/vehicle-dashboard.service';
import { PetroCardService } from '../../petro-card/petro-card.service';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MAT_MOMENT_DATE_ADAPTER_OPTIONS, MomentDateAdapter } from '@angular/material-moment-adapter';
import { MY_FORMATS } from '../../employee-master/employee-master.component';
import { Timestamp } from '@angular/fire/firestore';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-fuel-dashboard',
  templateUrl: './fuel-dashboard.component.html',
  styleUrls: ['./fuel-dashboard.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class FuelDashboardComponent implements OnInit {
  vehicleFuelTypes: any[];
  petroCardData: any[];
  fuelTypesAmountArray: any[];
  consumptionPrice: any[];
  fuelStation: any[];
  totalFuelQuantity: number = 0;
  totalAvailableBalance: number = 0;
  vehicleCategories: any[];
  fuelTypeData: any = [];
  categoryTypeData: any = [];
  currentDate = new Date();
  endDate: any = this.currentDate.toISOString().split('T')[0];
  startDate: any = new Date(this.currentDate);
  categoriesYear: string[];
  constructor(
    public fuelDashboardService: FuelDashboardService,
    public vehicleDashboardService: VehicleDashboardService,
    public petroCardService: PetroCardService,
    private vtmService: VehicleTypeMasterService
  ) {
    const endDate = new Date(
      this.currentDate.getTime() - 90 * 24 * 60 * 60 * 1000
    );
    this.startDate = endDate.toISOString().split('T')[0];
    this.vtmService.getFuelTypes();
    this.vtmService.getVehicleCategories();
  }

  async ngOnInit() {
    this.fuelTypeData = await firstValueFrom(this.vtmService.getFuelTypes());
    this.categoryTypeData = await firstValueFrom(this.vtmService.getVehicleCategories());
    await this.getFuelRecords();
    // this.vtmService.fuelTypes$.subscribe(data => {
    //   this.fuelTypeData = data;
    //   console.log("fuelTypeData", this.fuelTypeData);
    // })
    // this.vtmService.vehicleCategories$.subscribe(data => {
    //   this.categoryTypeData = data;
    //   console.log("categoryTypeData", this.categoryTypeData);
    // })
  }

  async getFuelRecords() {
    let data = await firstValueFrom(this.fuelDashboardService.getFuelRecords());
    this.getVehicleCategories(data);
  }

  // getVehicleCategories(vehicles: any[]) {
  //   this.categoriesYear = this.getMonthDifference(this.startDate, this.endDate);
  //   this.vehicleDashboardService.getVehicleFuelType().subscribe(async data => {
  //     const fuelTypes = data;
  //     console.log("getVehicleFuelType",data);

  //     const fuelTypesAmountCount = new Map<string, any>();
  //     console.log("fuelTypesAmountCount",fuelTypesAmountCount);
  //     fuelTypes.forEach(type => {
  //       fuelTypesAmountCount.set(type, {
  //         yearCount: new Array(12).fill(0),
  //         monthCount: new Array(5).fill(0),
  //         weekCount: new Array(7).fill(0),
  //       });
  //     });
  //     const currentDate = new Date();
  //     const currentYear = currentDate.getFullYear();
  //     const currentMonth = currentDate.getMonth();
  //     // const currentWeekDay = currentDate.getDay();
  //     vehicles.forEach((vehicle: any) => {
  //       const type = this.getNameById(vehicle?.vehicleValue?.vehicleTypeMaster?.fuelTypeId,'fuel');
  //       console.log("getNameById",type);
  //       console.log("fuelTypesAmountCount.has(type)",fuelTypesAmountCount.has(type));

  //       const fuelDateSeconds = vehicle?.fuelDate;

  //       if (fuelTypesAmountCount.has(type) && fuelDateSeconds) {
  //         const fuelDate = new Date(
  //           fuelDateSeconds.seconds * 1000 +
  //             fuelDateSeconds.nanoseconds / 1000000
  //         );
  //         const fuelAmount = vehicle.fuelAmount || 0;
  //         const fuelYear = fuelDate.getFullYear();
  //         const fuelMonth = fuelDate.getMonth();
  //         if (fuelYear === currentYear) {
  //           fuelTypesAmountCount.get(type).yearCount[fuelMonth] += fuelAmount;
  //         }
  //         if (fuelMonth === currentMonth) {
  //           fuelTypesAmountCount.get(type).monthCount[0] += fuelAmount;
  //         } else if (fuelMonth === currentMonth - 1) {
  //           fuelTypesAmountCount.get(type).monthCount[1] += fuelAmount;
  //         } else if (fuelMonth === currentMonth - 2) {
  //           fuelTypesAmountCount.get(type).monthCount[2] += fuelAmount;
  //         } else if (fuelMonth === currentMonth - 3) {
  //           fuelTypesAmountCount.get(type).monthCount[3] += fuelAmount;
  //         } else if (fuelMonth === currentMonth - 4) {
  //           fuelTypesAmountCount.get(type).monthCount[4] += fuelAmount;
  //         }
  //         const fuelWeekDay = fuelDate.getDay();
  //         const daysDifference =
  //           (currentDate.getTime() - fuelDate.getTime()) /
  //           (1000 * 60 * 60 * 24);
  //         if (daysDifference < 7) {
  //           fuelTypesAmountCount.get(type).weekCount[fuelWeekDay] += fuelAmount;
  //         }
  //       }
  //     });
  //     this.consumptionPrice = Array?.from(fuelTypesAmountCount?.entries()).map(
  //       ([type, amount]) => ({          
  //         [type]: amount,
  //       })
  //     );

  //     console.log("consumptionPrice",this?.consumptionPrice);

  //     // -----------------------------------
  //     // working below code
  //     const fuelTypesCount = new Map();
  //     const fuelTypesAmountCount2 = new Map();
  //     const fuelStation = new Map();

  //     fuelTypes.forEach(type => {
  //       fuelTypesCount.set(type, 0);
  //       fuelTypesAmountCount2.set(type, { qty: 0, rate: 0 });
  //     });
  //     vehicles.forEach(vehicle => {
  //       const type = this.getNameById(vehicle?.vehicleValue?.vehicleTypeMaster?.fuelTypeId,'fuel');
  //       const station = vehicle?.fuelValue?.vendorName;
  //       if (fuelTypesCount.has(type)) {
  //         fuelTypesCount.set(type, fuelTypesCount.get(type) + 1);
  //       }
  //       if (fuelTypesAmountCount2.has(type)) {
  //         fuelTypesAmountCount2.set(type, {
  //           qty: fuelTypesAmountCount2.get(type).qty + (vehicle?.fuelQty || 0),
  //           rate:
  //             fuelTypesAmountCount2.get(type).rate + (vehicle?.fuelAmount || 0),
  //         });
  //       }
  //       if (fuelStation.has(station)) {
  //         fuelStation.set(station, {
  //           qty: fuelStation.get(station).qty + (vehicle?.fuelQty || 0),
  //           rate: fuelStation.get(station).rate + (vehicle?.fuelAmount || 0),
  //         });
  //       } else {
  //         fuelStation.set(station, {
  //           qty: vehicle?.fuelQty || 0,
  //           rate: vehicle?.fuelAmount || 0,
  //         });
  //       }
  //     });
  //     this.vehicleFuelTypes = await Array.from(fuelTypesCount.entries()).map(
  //       ([type, count]) => ({ [type]: count })
  //     );
  //     this.fuelTypesAmountArray = await Array.from(
  //       fuelTypesAmountCount2.entries()
  //     ).map(([type, amount]) => ({
  //       [type]: amount,
  //     }));
  //     this.fuelStation = await Array.from(fuelStation.entries()).map(
  //       ([type, amount]) => ({
  //         [type]: amount,
  //       })
  //     );

  //     this.totalFuelQuantity = this.fuelStation.reduce((total, entry) => { 
  //       console.log('entry',entry);
  //       const values = Object.values(entry) as any; // Explicitly cast to FuelData[]
  //       console.log('values',values);
  //       const qty = values[0]?.qty || 0;
  //       return total + qty;
  //     }, 0);



  //     console.log('Total Fuel Quantity:', this.totalFuelQuantity);

  //     console.log("fuelStation",this.fuelStation);


  //     // working above code
  //     // -----------------------------------

  //     // -----------------------------------
  //     // let totalCombined = 0;
  //     // this.fuelStation.forEach(entry => {
  //     //   const key = Object.keys(entry)[0];
  //     //   const qty = entry[key].qty;
  //     //   const rate = entry[key].rate;
  //     //   const combinedValue = qty + rate;
  //     //   entry[key].combinedValue = combinedValue;

  //     //   totalCombined += combinedValue;
  //     // })
  //     // const percentages = this.fuelStation.map(entry => {
  //     //   const key = Object.keys(entry)[0];
  //     //   const combinedValue = entry[key].combinedValue;
  //     //   return {
  //     //     name: key,
  //     //     combinedPercentage: totalCombined > 0 ? ((combinedValue / totalCombined) * 100).toFixed(2) + '%' : '0%'
  //     //   };
  //     // });
  //     // -----------------------------------
  //     console.log(
  //       'this.vehicleFuelTypes',
  //       this.vehicleFuelTypes,
  //       this.fuelTypesAmountArray,
  //       this.fuelStation
  //     );
  //   });

  //   this.vehicleDashboardService
  //     .getVehicleCategories()
  //     .subscribe(async data => {
  //       console.log("getVehicleCategories",data);        
  //       const categories = data;
  //       const categoriesCount = new Map();
  //       categories.forEach(category => {
  //         categoriesCount.set(category, 0);
  //       });
  //       console.log("categoriesCount",categoriesCount);        
  //       vehicles.forEach(vehicle => {
  //         const category = this.getNameById(vehicle?.vehicleValue?.vehicleTypeMaster?.categoryId,'category');
  //         if (categoriesCount.has(category)) {
  //           categoriesCount.set(category, categoriesCount.get(category) + 1);
  //         }
  //       });
  //       let vehicleCategories = await Array.from(
  //         categoriesCount.entries()
  //       ).map(([category, count]) => ({ [category]: count }));

  //       this.vehicleCategories = vehicleCategories.filter((category) => {
  //         const value = Object.values(category)[0]; // Extract the first value of the object
  //         return value !== 0; // Keep objects where the value is not 0
  //       });

  //       console.log('this.vehicleCategories', this.vehicleCategories);
  //     });

  //   const petroCardData = new Map();
  //   this.petroCardService.getAllPetroCard().subscribe(async (data: any) => {
  //     console.log('petroCard', data);

  //     this.totalAvailableBalance = data.reduce(
  //       (total: any, record: any) => total + (record?.closingBalance || 0),
  //       0
  //     )

  //     console.log("totalAvailableBalance",this.totalAvailableBalance);


  //     const openingBalance = data
  //       ?.filter((record: any) => record?.status === 'active')
  //       .reduce(
  //         (total: any, record: any) => total + (record?.openingBalance || 0),
  //         0
  //       );
  //     console.log('openingBalance', openingBalance);
  //     data &&
  //       data.forEach((record: any) => {
  //         const status = record?.status;
  //         if (petroCardData.has(status)) {
  //           petroCardData.set(status, petroCardData.get(status) + 1);
  //         } else {
  //           petroCardData.set(status, 1);
  //         }
  //       });
  //     this.petroCardData = await Array.from(petroCardData.entries()).map(
  //       ([type, count]) => ({ [type]: count })
  //     );

  //     console.log("this.petroCardData",this.petroCardData);


  //   });
  // }



  getVehicleCategories(vehicles: any[]) {
    this.categoriesYear = this.getMonthDifference(this.startDate, this.endDate);
    console.log("this.categoriesYear", this.categoriesYear);

    // this.startDate = new Date(this.startDate);
    // this.endDate = new Date(this.endDate);

    const startDateOnly = this.startDate ? new Date(new Date(this.startDate).setHours(0, 0, 0, 0)) : new Date();
    const endDateOnly = this.endDate ? new Date(new Date(this.endDate).setHours(0, 0, 0, 0)) : new Date();

    this.vehicleDashboardService.getVehicleFuelType().subscribe(async data => {
      const fuelTypes = data;
      console.log("getVehicleFuelType", data);

      const fuelTypesAmountCount = new Map<string, any>();
      console.log("fuelTypesAmountCount", fuelTypesAmountCount);
      fuelTypes.forEach(type => {
        fuelTypesAmountCount.set(type, {
          yearCount: new Array(this.categoriesYear.length).fill(0),
        });
      });

      vehicles.forEach((vehicle: any) => {
        const type = this.getNameById(vehicle?.vehicleValue?.vehicleTypeMaster?.fuelTypeId, 'fuel');
        // console.log("getNameById", type);
        // console.log("fuelTypesAmountCount.has(type)", fuelTypesAmountCount.has(type));

        let fuelDate = vehicle?.fuelDate instanceof Timestamp ? vehicle?.fuelDate?.toDate() : vehicle?.fuelDate;
        fuelDate?.setHours(0, 0, 0, 0)

        if (fuelTypesAmountCount.has(type) && fuelDate) {
          const fuelAmount = vehicle.fuelAmount || 0;

          // console.log("startDate", this.startDate);
          // console.log("endDate", this.endDate);

          // if (fuelDate >= this.startDate && fuelDate <= this.endDate) {
          //   const fuelMonth = fuelDate.getMonth();
          //   fuelTypesAmountCount.get(type).yearCount[fuelMonth] += fuelAmount;
          // }


          if (fuelDate >= startDateOnly && fuelDate <= endDateOnly) {

            const startMonth = new Date(this.startDate).getMonth();
            const reportMonth = fuelDate.getMonth();

            const monthIndex = (reportMonth >= startMonth)
              ? reportMonth - startMonth
              : 12 - startMonth + reportMonth;

            if (monthIndex >= 0 && monthIndex < fuelTypesAmountCount.get(type).yearCount?.length) {
              fuelTypesAmountCount.get(type).yearCount[monthIndex] += fuelAmount;
            }

          }
        }
      });

      console.log("fuelTypesAmountCount",fuelTypesAmountCount);

      this.consumptionPrice = Array?.from(fuelTypesAmountCount?.entries()).map(
        ([type, amount]) => ({
          [type]: amount,
        })
      );

      console.log("consumptionPrice", this?.consumptionPrice);

      // -----------------------------------
      // working below code
      const fuelTypesCount = new Map();
      const fuelTypesAmountCount2 = new Map();
      const fuelStation = new Map();

      console.log("fuelTypes 374",fuelTypes);
      

      fuelTypes.forEach(type => {
        fuelTypesCount.set(type, 0);
        fuelTypesAmountCount2.set(type, { qty: 0, rate: 0 });
      });
      vehicles.forEach(vehicle => {
        let fuelDate = vehicle?.fuelDate instanceof Timestamp ? vehicle?.fuelDate?.toDate() : vehicle?.fuelDate;
        fuelDate?.setHours(0, 0, 0, 0)
        if (fuelDate && fuelDate >= startDateOnly && fuelDate <= endDateOnly) {
          const type = this.getNameById(vehicle?.vehicleValue?.vehicleTypeMaster?.fuelTypeId, 'fuel');
          console.log("type",type);
          const station = vehicle?.fuelValue?.vendorName;
          console.log("station",station);
          if (fuelTypesCount.has(type)) {
            fuelTypesCount.set(type, fuelTypesCount.get(type) + 1);
          }
          if (fuelTypesAmountCount2.has(type)) {
            fuelTypesAmountCount2.set(type, {
              qty: fuelTypesAmountCount2.get(type).qty + (vehicle?.fuelQty || 0),
              rate:
                fuelTypesAmountCount2.get(type).rate + (vehicle?.fuelAmount || 0),
            });
          }
          if (fuelStation.has(station)) {
            fuelStation.set(station, {
              qty: fuelStation.get(station).qty + (vehicle?.fuelQty || 0),
              rate: fuelStation.get(station).rate + (vehicle?.fuelAmount || 0),
            });
          } else {
            fuelStation.set(station, {
              qty: vehicle?.fuelQty || 0,
              rate: vehicle?.fuelAmount || 0,
            });
          }
        }
      });

      this.vehicleFuelTypes = await Array.from(fuelTypesCount.entries()).map(
        ([type, count]) => ({ [type]: count })
      );

      console.log("this.vehicleFuelTypes",this.vehicleFuelTypes);
      console.log("this.fuelTypesCount",fuelTypesCount);
      console.log("fuelTypesAmountCount2",fuelTypesAmountCount2);
      

      this.fuelTypesAmountArray = await Array.from(
        fuelTypesAmountCount2.entries()
      ).map(([type, amount]) => ({
        [type]: amount,
      }));

      this.fuelStation = await Array.from(fuelStation.entries()).map(
        ([type, amount]) => ({
          [type]: amount,
        })
      );

      this.totalFuelQuantity = this.fuelStation.reduce((total, entry) => {
        console.log('entry', entry);
        const values = Object.values(entry) as any; // Explicitly cast to FuelData[]
        console.log('values', values);
        const qty = values[0]?.qty || 0;
        return total + qty;
      }, 0);



      console.log('Total Fuel Quantity:', this.totalFuelQuantity);

      console.log("fuelStation", this.fuelStation);

      console.log(
        'this.vehicleFuelTypes',
        this.vehicleFuelTypes,
        this.fuelTypesAmountArray,
        this.fuelStation
      );
    });

    // this.vehicleDashboardService
    //   .getVehicleCategories()
    //   .subscribe(async data => {
    //     console.log("getVehicleCategories", data);
    //     const categories = data;
    //     const categoriesCount = new Map();
    //     categories.forEach(category => {
    //       categoriesCount.set(category, 0);
    //     });
    //     console.log("categoriesCount", categoriesCount);
    //     vehicles.forEach(vehicle => {
    //       let fuelDate = vehicle?.fuelDate instanceof Timestamp ? vehicle?.fuelDate?.toDate() : vehicle?.fuelDate;
    //       fuelDate?.setHours(0, 0, 0, 0)
    //       if (fuelDate && fuelDate >= this.startDate && fuelDate <= this.endDate) {
    //         const category = this.getNameById(vehicle?.vehicleValue?.vehicleTypeMaster?.categoryId, 'category');
    //         if (categoriesCount.has(category)) {
    //           categoriesCount.set(category, categoriesCount.get(category) + 1);
    //         }
    //       }
    //     });
    //     let vehicleCategories = await Array.from(
    //       categoriesCount.entries()
    //     ).map(([category, count]) => ({ [category]: count }));

    //     this.vehicleCategories = vehicleCategories.filter((category) => {
    //       const value = Object.values(category)[0]; // Extract the first value of the object
    //       return value !== 0; // Keep objects where the value is not 0
    //     });

    //     console.log('this.vehicleCategories', this.vehicleCategories);
    //   });


    this.vehicleDashboardService.getVehicleCategories().subscribe(async data => {
      console.log("getVehicleCategories", data);

      const categories = data;
      const categoriesData = new Map();

      // Initialize categories with default structure
      categories.forEach(category => {
        categoriesData.set(category, { fuelAmount: 0, units: 0 });
      });


      vehicles.forEach(vehicle => {
        const fuelDate = vehicle?.fuelDate instanceof Timestamp
          ? vehicle?.fuelDate?.toDate()
          : vehicle?.fuelDate;

        fuelDate?.setHours(0, 0, 0, 0);

        if (fuelDate && fuelDate >= startDateOnly && fuelDate <= endDateOnly) {
          const category: any = this.getNameById(
            vehicle?.vehicleValue?.vehicleTypeMaster?.categoryId,
            'category'
          );

          if (categoriesData.has(category)) {
            const currentData = categoriesData.get(category);
            categoriesData.set(category, {
              fuelAmount: Math.round(currentData.fuelAmount + (vehicle.fuelAmount || 0)),
              units: Math.round(currentData.units + (vehicle.fuelQty || 0))
            });
          }
        }
      });

      // Convert Map to array format
      this.vehicleCategories = Array.from(categoriesData, ([label, data]) => ({
        label,
        ...data
      })).filter(category => category.fuelAmount !== 0 || category.units !== 0);

      console.log('this.vehicleCategories', this.vehicleCategories);
    });




    const petroCardData = new Map();
    this.petroCardService.getAllPetroCard("Active").subscribe(async (data: any) => {
      console.log('petroCard', data);

      this.petroCardData = data;

      this.totalAvailableBalance = data.reduce(
        (total: any, record: any) => total + (record?.closingBalance || 0),
        0
      )

      console.log("totalAvailableBalance", this.totalAvailableBalance);


      const openingBalance = data
        ?.filter((record: any) => record?.status === 'active')
        .reduce(
          (total: any, record: any) => total + (record?.openingBalance || 0),
          0
        );
      console.log('openingBalance', openingBalance);
      data &&
        data.forEach((record: any) => {
          const status = record?.status;
          if (petroCardData.has(status)) {
            petroCardData.set(status, petroCardData.get(status) + 1);
          } else {
            petroCardData.set(status, 1);
          }
        });
      // this.petroCardData = await Array.from(petroCardData.entries()).map(
      //   ([type, count]) => ({ [type]: count })
      // );

      console.log("this.petroCardData", this.petroCardData);
    });
  }


  getNameById(id: any, type: string) {
    if (type == 'fuel') {
      let filterDataFuelType = this.fuelTypeData.find((item: any) => item.id === id)
      return filterDataFuelType?.value;
    }
    else {
      let filtercategoryType = this.categoryTypeData.find((item: any) => item.id === id)
      return filtercategoryType?.value;

    }
  }


  onDateChange() {
    console.log('Start Date:', this.formatDate(this.startDate));
    console.log('End Date:', this.formatDate(this.endDate));
    this.getFuelRecords();
  }

  formatDate(date: any) {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();
    if (month?.length < 2) month = '0' + month;
    if (day?.length < 2) day = '0' + day;
    return [day, month, year].join('/');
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
