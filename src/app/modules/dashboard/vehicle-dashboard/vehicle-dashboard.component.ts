import { Component, OnInit } from '@angular/core';
import { VehicleDashboardService } from './vehicle-dashboard.service';
import { MY_FORMATS } from '../../employee-master/employee-master.component';
import {
  MomentDateAdapter,
  MAT_MOMENT_DATE_ADAPTER_OPTIONS,
} from '@angular/material-moment-adapter';
import {
  MAT_DATE_LOCALE,
  MAT_DATE_FORMATS,
  DateAdapter,
} from '@angular/material/core';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { LocationMasterService } from '../../location-master/location-master.service';
import { TripScheduleService } from '../../trip/trip-schedule/trip-schedule.service';
import { firstValueFrom, forkJoin, from, map, take } from 'rxjs';
import { BackendService } from 'src/app/shared/services/backend.service';

@Component({
  selector: 'app-vehicle-dashboard',
  templateUrl: './vehicle-dashboard.component.html',
  styleUrls: ['./vehicle-dashboard.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class VehicleDashboardComponent {
  totalVehicles: number = 0;
  idleVehicle: number = 0;
  onTripVehicle: number = 0;
  vehicleCategories: any;
  vehicleFuelTypes: any;
  fuelTypeData: any = [];
  inMaintenanceVehicles: number = 0
  // vehicleMaster: any = [];
  // copyFuelTypeData: any;
  locationData: any = [];
  tripData: any = [];
  totalVehiclesOfEachLocation: any = [];
  categoryTypeData: any = [];
  currentDate = new Date();
  endDate: any = this.currentDate.toISOString().split('T')[0];
  startDate: any = new Date(this.currentDate);
  totaldometerReading: Number = 0;
  totalAgeOfFleet: Number = 0;
  vehicleUpTime: Number = 0;
  fleetUtilisation: Number = 0;

  constructor(private vehicleDashboardService: VehicleDashboardService,
    private vtmService: VehicleTypeMasterService,
    private backendService: BackendService,
    private locationMasterService: LocationMasterService, private tripScheduleService: TripScheduleService) {
    const endDate = new Date(
      this.currentDate.getTime() - 90 * 24 * 60 * 60 * 1000
    );
    this.startDate = endDate.toISOString().split('T')[0];
    // this.vtmService.getFuelTypes();
    // this.vtmService.getVehicleCategories();

    // this.locationMasterService.getAllLocationMaster('Active').subscribe(async data => {
    //   this.locationData = await data;
    // })
    // this.tripScheduleService.getTripInformation().subscribe(async data => {
    //   this.tripData = await data;
    //   // console.log("tripData", this.tripData);
    // })

    // // this.vtmService.fuelTypes$.subscribe(data => {
    // this.vtmService.getFuelTypes().subscribe(data => {
    //   this.fuelTypeData = data;
    //   // console.log("fuelTypeData", this.fuelTypeData);
    // })

    // this.vtmService.vehicleCategories$.subscribe(data => {
    //   this.categoryTypeData = data;
    //   // console.log("categoryTypeData", this.categoryTypeData);
    // })

    // this.vehicleDashboardService.getvehicleMaster().subscribe(data=>{
    //   console.log("vehicleMaster", this.vehicleMaster);
    // })
    // this.vehicleMaster = data;


    // this.vehicleDashboardService.getFuelTypes().pipe(take(1)).subscribe(async data => {
    //   console.log('Fuel Types:', data);
    //   sessionStorage.setItem('fuelTypeData',JSON.stringify(data))
    //   // this.copyFuelTypeData = await data;
    // });


    // this.vtmService.vehicleCategories$.pipe(take(1)).subscribe(async data => {
    //   // this.categoryTypeData = await data;
    //   // console.log("categoryTypeData", this.categoryTypeData);
    //   sessionStorage.setItem('categoryTypeData',JSON.stringify(data))
    // })

  }

  onDateChange() {
    console.log('Start Date:', this.formatDate(this.startDate));
    console.log('End Date:', this.formatDate(this.endDate));
    this.getVehicleByDate();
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

  async ngAfterViewInit() {
    // this.vtmService.fuelTypes$.subscribe(data => {
    //   this.fuelTypeData = data;
    // })

    // this.vtmService.vehicleCategories$.subscribe(data => {
    //   this.categoryTypeData = data;
    //   console.log("categoryTypeData", this.categoryTypeData);
    // })
    // this.vehicleDashboardService.getVehicleList().pipe(take(1)).subscribe(

    this.locationData = await firstValueFrom(this.locationMasterService.getAllLocationMaster('Active'));
    this.tripData = await firstValueFrom(this.tripScheduleService.getTripInformation())
    this.fuelTypeData = await firstValueFrom(this.vtmService.getFuelTypes());
    this.categoryTypeData = await firstValueFrom(this.vtmService.getVehicleCategories());
    await this.getVehicleByDate()
  }

  // getVehicleByDate() {
  //   this.backendService.getAllVehicleMasterOfLoggedInUser('Active').pipe(take(1)).subscribe(
  //     async data => {
  //       this.totalVehicles = await data.length;
  //       let vehicleList = data.map(vehicle => {
  //         // console.log('Fetching vehicle type for:', vehicle.vehicleTypeMaster);
  //         return from(
  //           this.vtmService.getVehicleTypeMaster(vehicle.vehicleTypeMaster)
  //         ).pipe(
  //           tap(vehicleType => {
  //             // console.log(
  //             //   'Vehicle type fetched for:',
  //             //   vehicle.vehicleTypeMaster,
  //             //   ' => ',
  //             //   vehicleType
  //             // );
  //           }),
  //           map(vehicleType => ({
  //             ...vehicle,
  //             vehicleTypeMaster: vehicleType || null,
  //           }))
  //         );
  //       });
  //       console.log("vehicleList",vehicleList);

  //     },
  //     error => {
  //       console.error('Error fetching vehicle list:', error);
  //     }
  //   );
  // }


  getVehicleByDate() {
    this.backendService.getAllVehicleMasterOfLoggedInUser('Active').pipe(take(1)).subscribe(
      async data => {

        //  FILTER ONLY OWNED VEHICLES
        const ownedVehicles = data?.filter(v => {
          const type = v?.['ownershipType'];
          return type && type.toLowerCase().trim() === 'owned';
        });

        console.log(
          "All ownership types:",
          [...new Set(data.map(v => v?.['ownershipType']))]
        );

        console.log(
          "Owned vehicles after filter:",
          ownedVehicles.map(v => v['ownershipType'])
        );

        this.totalVehicles = ownedVehicles.length;



        const vehicleList$ = ownedVehicles.map(vehicle =>
          from(this.vtmService.getVehicleTypeMaster(vehicle?.['vehicleTypeMaster'])).pipe(
            map(vehicleType => ({
              ...vehicle,
              vehicleTypeMaster: vehicleType || null,
            }))
          )
        );

        forkJoin(vehicleList$).subscribe(
          vehicleList => {
            this.getVehicleCategories(vehicleList);
          },
          error => {
            console.error('Error fetching vehicle types:', error);
          }
        );
        console.log("totalVehicles", this.totalVehicles)
      },
      error => {
        console.error('Error fetching vehicle list:', error);
      }
    );
  }




  async getVehicleCategories(vehicles: any[]) {
    console.log("getVehicleCategories", vehicles);
    // this.vehicleDashboardService.getVehicleFuelType().subscribe(async data => {
    // console.log("copyFuelTypeData",this.copyFuelTypeData);
    // let fuelData = JSON.parse(sessionStorage.getItem('fuelTypeData') as string);
    this.vehicleUpTime = 0;
    let data = this.fuelTypeData.map((item: any) => item.value);
    console.log("getVehicleFuelType", data);
    console.log("categoryTypeData", this.categoryTypeData);
    // console.log('Vehicle list:', vehicles);
    const fuelTypes = data;
    const fuelTypesCount = new Map();
    fuelTypes.forEach((type: any) => {
      fuelTypesCount.set(type, 0);
    });
    // console.log("fuelTypes count",fuelTypes);

    // console.log("fuel argument",this.fuelTypeData);
    // let fuelDataForFilter = JSON.parse(sessionStorage.getItem('fuelTypeData') as string);
    // console.log("fuelDataForFilter",fuelDataForFilter);
    vehicles.forEach(vehicle => {
      const type = this.getNameById(vehicle.vehicleTypeMaster?.fuelTypeId, 'fuel');
      if (fuelTypesCount.has(type)) {
        fuelTypesCount.set(type, fuelTypesCount.get(type) + 1);
      }
      console.log("fuelTypesCount", type);

    });


    const vehicleFuelTypes = await Array.from(fuelTypesCount.entries()).map(
      ([type, count]) => ({ [type]: count })
    );

    this.vehicleFuelTypes = vehicleFuelTypes.filter((fuelType) => {
      const value = Object.values(fuelType)[0]; // Extract the first value of the object
      return value !== 0; // Keep objects where the value is not 0
    });

    // console.log("vehicleFuelTypes",this.vehicleFuelTypes);


    // });

    // this.vehicleDashboardService
    //   .getVehicleCategories()
    //   .subscribe(async data => {

    // let categoriesData = JSON.parse(sessionStorage.getItem('categoryTypeData') as string);
    let categoryData = this.categoryTypeData.map((item: any) => item.value);
    console.log("getVehicleCategories 96", categoryData);

    const categories = categoryData;
    const categoriesCount = new Map();
    categories.forEach((category: any) => {
      const normalizedCategory = category.toString().trim();
      categoriesCount.set(normalizedCategory, 0);
    });
    console.log("categoriesCount", categoriesCount);

    // console.log("categoryTypeData",this.categoryTypeData);  
    // let categoriesForFilter = JSON.parse(sessionStorage.getItem('categoryTypeData') as string);
    console.log("vehicles", vehicles);

    vehicles.forEach(vehicle => {
      const category = this.getNameById(vehicle?.vehicleTypeMaster?.categoryId, 'category');
      console.log("category>>", category);

      if (categoriesCount.has(category)) {
        categoriesCount.set(category, categoriesCount.get(category) + 1);
      }
    });
    // Check if vehicles array is not empty to avoid division by zero
    console.log("categoriesCount", categoriesCount);

    const vehicleCategories = await Array.from(
      categoriesCount.entries()
    )?.map(([category, count]) => ({ [category]: count }));

    this.vehicleCategories = vehicleCategories.filter((category) => {
      const value = Object.values(category)[0]; // Extract the first value of the object
      return value !== 0; // Keep objects where the value is not 0
    });


    console.log("this.vehicleCategories", this.vehicleCategories);
    // });


    // for totaldometerReading
    if (vehicles && vehicles.length > 0) {
      // Calculate total vehicles for each location
      const totalVehiclesOfEachLocation = this.locationData.map((location: any) => {
        const count = vehicles.filter(vehicle => vehicle.locationId === location.id).length;

        return {
          locationName: location.locationName,
          locationId: location.id,
          vehicleCount: count
        };
      }).filter((location: any) => location.vehicleCount !== 0);;


      // console.log("Total Vehicles of Each Location:", totalVehiclesOfEachLocation);
      // Store the result if needed
      this.totalVehiclesOfEachLocation = totalVehiclesOfEachLocation;
    }

    console.log("this.totalVehiclesOfEachLocation", this.totalVehiclesOfEachLocation);

    if (vehicles && vehicles.length > 0) {
      // Calculate total odometer reading
      const totalOdometer = vehicles.reduce((total, vehicle) => {
        return total + (vehicle?.odometerReading || 0); // Add reading or default to 0
      }, 0);
      // console.log("Total Odometer:", totalOdometer);
      // Calculate the average and store it in totalOdometerReading
      this.totaldometerReading = totalOdometer / vehicles.length;

      // console.log("Total Odometer Reading (Average):", this.totaldometerReading);
    } else {
      // Handle case when there are no vehicles
      this.totaldometerReading = 0;
      // console.log("No vehicles available to calculate average.");
    }

    if (vehicles && vehicles.length > 0) {
      // Calculate total odometer reading
      const totalAgeOfFleet = vehicles.reduce((total, vehicle) => {
        let currentYear = new Date().getFullYear();
        return total + Number(currentYear - Number(vehicle?.yearOfManufacture || currentYear)); // Add reading or default to 0
      }, 0);
      // Calculate the average and store it in totalOdometerReading
      this.totalAgeOfFleet = totalAgeOfFleet / vehicles.length;

      // console.log("total Age Of Fleet (Average):", this.totalAgeOfFleet);
    } else {
      // Handle case when there are no vehicles
      this.totalAgeOfFleet = 0;
      // console.log("No vehicles available to calculate average.");
    }

    // count of Idle Vehicles and On Trip Vehicles
    if (vehicles && vehicles.length > 0) {
      // Calculate total vehicles for On Going Trips
      // this.onTripVehicle = this.tripData.reduce((total: number, trip: any) => {
      //   return total + vehicles.filter(vehicle => vehicle.id === trip.vehicleId && trip.tripType === 'tripActual').length;
      // }, 0);
      // console.log("vehicles",vehicles)
      this.onTripVehicle = vehicles
        ?.filter((x) =>
          x?.vehicleStatus?.toLowerCase()?.trim() === 'ontrip'
        )?.length;

      this.inMaintenanceVehicles = vehicles
        ?.filter((x) =>
          x?.vehicleStatus?.toLowerCase()?.trim() === 'in-service'
        )?.length;

      // ✅ NEW IDLE LOGIC
      this.idleVehicle = vehicles
        ?.filter((x) => {
          const status = x?.vehicleStatus?.toLowerCase()?.trim();
          return status !== 'ontrip' && status !== 'in-service';
        })?.length;

      this.vehicleUpTime = ((this.idleVehicle + this.inMaintenanceVehicles) / this.totalVehicles);
      this.fleetUtilisation = (this.onTripVehicle / this.totalVehicles);
      console.log("this.idleVehicle", this.idleVehicle);
      console.log("this.inMaintenanceVehicles", this.inMaintenanceVehicles);
      console.log("this.vehicleUpTime", this.vehicleUpTime);

    }


    // this.idleVehicle = Number(this.totalVehicles - this.onTripVehicle);

    // console.log("idleVehicle:", this.idleVehicle);
  }

  /** Share of fleet not in workshop (dispatch availability proxy) */
  get availabilityDispatchPct(): number {
    if (!this.totalVehicles) return 0;
    return (
      Math.round(
        ((this.totalVehicles - this.inMaintenanceVehicles) /
          this.totalVehicles) *
          1000
      ) / 10
    );
  }

  /** On-trip vehicles ÷ fleet × 100 */
  get utilizationPct(): number {
    if (!this.totalVehicles) return 0;
    return (
      Math.round((this.onTripVehicle / this.totalVehicles) * 1000) / 10
    );
  }

  get idleSharePct(): number {
    if (!this.totalVehicles) return 0;
    return (
      Math.round((this.idleVehicle / this.totalVehicles) * 1000) / 10
    );
  }

  get onTripSharePct(): number {
    if (!this.totalVehicles) return 0;
    return (
      Math.round((this.onTripVehicle / this.totalVehicles) * 1000) / 10
    );
  }

  get inMaintenanceSharePct(): number {
    if (!this.totalVehicles) return 0;
    return (
      Math.round(
        (this.inMaintenanceVehicles / this.totalVehicles) * 1000
      ) / 10
    );
  }

  getNameById(id: any, type: string) {
    if (type == 'fuel') {
      let filterDataFuelType = this.fuelTypeData?.find((item: any) => item.id === id)
      // console.log("filterDataFuelType",filterDataFuelType)
      return filterDataFuelType?.value;
    }
    else {
      let filtercategoryType = this.categoryTypeData?.find((item: any) => item.id === id)
      // console.log("filtercategoryType",filtercategoryType)
      return filtercategoryType?.value;

    }
  }

}
