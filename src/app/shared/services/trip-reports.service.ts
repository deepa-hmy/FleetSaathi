import { Injectable } from '@angular/core';
import { ReportsService } from 'src/app/modules/report/report.service';
import { ReportService } from './report.service';
import { ServiceItemMasterService } from 'src/app/modules/service-item-master/service-item-master.service';
import { ServiceCategoryMasterService } from 'src/app/modules/service-category-master/service-category-master.service';
import { VehicleTypeMasterService } from 'src/app/modules/vehicle-type-master/vehicle-type-master.service';
import { VehicleRegisterService } from 'src/app/modules/vehicle-register/vehicle-register.service';
import { result } from 'lodash';
import { Observable, firstValueFrom } from 'rxjs';
import { DocumentRenewal } from '../interfaces/document-renewal';
import { TripScheduleService } from 'src/app/modules/trip/trip-schedule/trip-schedule.service';
import { Timestamp } from '@angular/fire/firestore';

@Injectable({
  providedIn: 'root'
})
export class TripReportsService {
  currentDate = new Date();
  endDate: any = this.currentDate.toISOString().split('T')[0];
  startDate: any = new Date(this.currentDate);
  tripScheduleData:any=[];
  vehicleMasterData:any=[];
  vehicleTypeMasterData: any=[];
  vehicleList: any=[];
  constructor(
    public reportNewService: ReportsService,
    public reportService: ReportService, 
    private tripScheduleService:TripScheduleService,   
    public vtmService: VehicleTypeMasterService,
    public vehicleRegisterService: VehicleRegisterService,
  ) {
   
    this.initialize();
    const endDate = new Date(
      this.currentDate.getTime() - 180 * 24 * 60 * 60 * 1000
    );
    this.startDate = endDate.toISOString().split('T')[0];
  }


  async initialize() {
    try { 
      const [vehiclesMasterData] =
        await Promise.all([ 
        this.getAllTripsData() ,      
         this.getVehicles(),   
         ]);        
      
    } catch (error) {
      console.error('Error during initialization:', error);
    }
  }

  async getAllTripsData(){
   await this.tripScheduleService.getTripInformation().subscribe(res=>{
      this.tripScheduleData=res;
    });
  }


  async getVehicles() {
    await this.vtmService.getAllVehicleTypeMaster().subscribe((data1: any) => {
        this.vehicleRegisterService
          .getAllVehicleMaster()
          .subscribe((data2: any) => {
            this.vehicleTypeMasterData = data1;
            this.vehicleList = data2.filter((vehicle: any) => {
              return data1.some((vtm: any) => {
                return vtm.id === vehicle.vehicleTypeMaster;
              });
            });
          });
      });
    }
//apply filters for trip schedule start Date,endDate
  filterAsPerDateRangeTripData(tripScheduleData: any, startDate: any, endDate: any) {
    const currentDate = new Date();
    let data: any = [];
    data = tripScheduleData.filter((x: any) => {
      const tripStartDate = x?.startDate instanceof Timestamp ? x?.startDate?.toDate() : x?.startDate;    
      const tripStartDateOnly = new Date(tripStartDate?.setHours(0, 0, 0, 0));
      const startDateOnly = new Date(startDate?.setHours(0, 0, 0, 0));
      const endDateOnly = new Date(endDate?.setHours(0, 0, 0, 0));
      const currentDateOnly = new Date(currentDate.setHours(0, 0, 0, 0));     
      const inDateRange = tripStartDateOnly && tripStartDateOnly >= startDateOnly &&  tripStartDateOnly <= endDateOnly
      return  inDateRange;
    })
      .sort((a: any, b: any) => {
        const dateA = a.startDate instanceof String ? a?.startDate?.toDate() : a?.startDate;
        const dateB = b.startDate instanceof String ? b?.startDate?.toDate() : b?.startDate;
        // Sort by receiptDate in descending order
        if (dateA > dateB) {
          return -1;
        }
        if (dateA < dateB) {
          return 1;
        }
        return 0;
      });
    console.log("getDocAsPerDateRange", data);
    return data;

  }



  getFormatedAmount(amount:any){
     return amount%1===0? parseFloat(amount) :parseFloat(amount.toFixed(2));
  }

  async getTripCostAnalysisReport(startDate: any, endDate: any) {
    try {
      console.log('generate pdf', startDate, endDate);
      if (!this.tripScheduleData) {
        return [];
      } 
      let data = this.filterAsPerDateRangeTripData(this.tripScheduleData, startDate, endDate);
      console.log(data,data.length)
      if(!data || data.length===0){
        return [];
      }
      let totalTrips = 0;
      let totalTripExpense = 0;
      let totalDistance = 0;
      let fuelCostTotal = 0;
      let tollCostTotal = 0;
      let maintenanceCostTotal = 0;
      let otherExpensesTotal = 0;
      let otherExpenses=0;
      let distance = 0;
      let costperKm = 0;
      let fuelCostPercentage = 0;
      let tollsCostPercentage = 0;
      let otherexpenseCostPercentage = 0;
      let vehicleNo='';
      let totalTripsInGroup=0;

      const tripDetailsWithoutGroup = data.map((data: any) => {
        totalTrips++; // Increase totalTrips count

        // Add the expenses for each trip
        const totalCost = this.getFormatedAmount(data.totalTripExpense ?? 0);
        console.log(totalCost)
        totalTripExpense += this.getFormatedAmount(totalCost);      
        fuelCostTotal +=  this.getFormatedAmount(data.fixedExpense.fuelCost ?? 0);
        tollCostTotal +=  this.getFormatedAmount(data.fixedExpense.tollCharge ?? 0);
        otherExpenses=data.expenseFieldDetails.reduce((sum:any,entry:any)=>sum + this.getFormatedAmount(entry.fieldValue??0),0);      
        otherExpensesTotal+=data.expenseFieldDetails.reduce((sum:any,entry:any)=>sum + this.getFormatedAmount(entry.fieldValue??0),0);
        totalDistance += this.reportNewService.getTripTotalDistanceTravelled(data.tripStartOdometerReading,data.tripEndOdometerReading);
        distance=this.reportNewService.getTripTotalDistanceTravelled(data.tripStartOdometerReading,data.tripEndOdometerReading);
        costperKm=distance?totalCost / distance:0;
        vehicleNo=this.vehicleList.find((res:any)=>data.vehicleId===res.id)?.numberPlate??'';
     
        // console.log(costperKm.toFixed(2))
        // Return data for each trip in the required format
        return {          
          'tripID': data.tripId??'',
          'vehicleNo':vehicleNo??'',
          'vehicleId':data.vehicleId??'',
          'startLocation': data.routeDetails.origin.placeName? data.routeDetails.origin.placeName.split(',')[0]:'',
          'endLocation': data.routeDetails.destination.placeName? data.routeDetails.destination.placeName.split(',')[0]:'',
          'distance':this.getFormatedAmount( distance),
          'fuelCost': this.getFormatedAmount(data.fixedExpense?.fuelCost ?? 0),
          'fuelCostAmount':this.getFormatedAmount(data.fixedExpense?.fuelCost??0) ,
          'tollCost': this.getFormatedAmount(data.fixedExpense?.tollCharge ?? 0),
          // 'maintenanceCost': data.maintenanceCost ?? 0,//remaining to calculate
          'otherExpenses': this.getFormatedAmount(otherExpenses?? 0),
          'totalCost':this.getFormatedAmount( data?.totalTripExpense ??0),
           'totalCostAmount': this.getFormatedAmount(data?.totalTripExpense??0),
          'costperkm':this.getFormatedAmount(costperKm??0),
           tripDocumentId: data.id,
           title:data.title??''
        };
      });

      const groupedTripDetails = tripDetailsWithoutGroup.reduce((acc: any, currentTrip: any) => {
                // vehicleNo = this.vehicleList.find((res: any) => currentTrip.vehicleId === res.vehicleId)?.numberPlate ?? '';
                if ( currentTrip.vehicleId === '') {
                  return ;
                }                
                const vehicleId= currentTrip.vehicleId;
                const startLocation = currentTrip.startLocation;
                const endLocation = currentTrip.endLocation;
        
                const key = `${vehicleId}-${startLocation}-${endLocation}`;
        
                if (!acc[key]) {
                  acc[key] = {
                    vehicleId,
                    vehicleNo,
                    startLocation,
                    endLocation,
                    totalCost: 0,
                    fuelCost: 0,
                    tollCost: 0,
                    otherExpenses: 0,
                    distance: 0,
                    totalTripsInGroup: 0,
                    costperKm: 0,
                  };
                }
        
                // Aggregate the data for each trip group
                acc[key].totalTripsInGroup ++;
                acc[key].totalCost += this.getFormatedAmount(currentTrip.totalCost ?? 0);
                acc[key].fuelCost += this.getFormatedAmount(currentTrip.fuelCost ?? 0);
                acc[key].tollCost += this.getFormatedAmount(currentTrip.tollCost ?? 0);
                acc[key].otherExpenses += this.getFormatedAmount(currentTrip.otherExpenses??0);
                acc[key].distance += this.getFormatedAmount(currentTrip.distance??0);
                acc[key].vehicleNo=currentTrip.vehicleNo;
        
                return acc;
              }, {});
               console.log('Group Trip Details',groupedTripDetails)


               const tripDetails = Object.values(groupedTripDetails).map((group: any) => {
                        let costperkm= 0;
                        costperkm = group.distance ? (group.totalCost / group.distance) : 0;
                        console.log(costperkm.toFixed(2))
                        return {
                          tripID: group.vehicleNo,
                          vehicleNo:group.vehicleNo,
                          vehicleId:group.vehicleId,
                          startLocation: group.startLocation,
                          endLocation: group.endLocation,
                          totalTripsInGroup: group.totalTripsInGroup,
                          totalCost: this.getFormatedAmount(group.totalCost??0),
                          fuelCost: this.getFormatedAmount(group.fuelCost??0),
                          tollCost: this.getFormatedAmount(group.tollCost??0),
                          otherExpenses: this.getFormatedAmount(group.otherExpenses??0),
                          distance: this.getFormatedAmount(group.distance??0),
                          costperkm: this.getFormatedAmount( costperkm??0),
                          totalCostAmount:this.getFormatedAmount(group.totalCost??0),
                          fuelCostAmount:this.getFormatedAmount(group.fuelCost??0)
                        };
                      });
                
console.log(tripDetails);
      const averageCostPerTrip =totalTrips ? ((totalTripExpense / totalTrips)).toFixed(2):0;   
      const averageCostPerKm =totalDistance ? ((totalTripExpense / totalDistance)).toFixed(2):0;

      // Prepare Section 1: Overview
      const tripOverview = {
        totalTrips,
        totalCost: totalTripExpense,
        averageCostPerTrip,
        totalDistanceCovered: totalDistance,
        averageCostPerKm
      };

      // Section 2: Trip Details (sorted by trip ID)
      const sortedTripDetails = tripDetails.sort((a: any, b: any) => a.vehicleNo - b.vehicleNo);

      
      // Section 3: Expense Breakdown
       // Calculate the percentage for each category
       const totalExpense = (fuelCostTotal + tollCostTotal + maintenanceCostTotal + otherExpensesTotal)??0;
      
      fuelCostPercentage =totalTripExpense? ((fuelCostTotal / totalTripExpense) * 100):0;
      tollsCostPercentage = totalTripExpense?((tollCostTotal / totalTripExpense) * 100):0;
      otherexpenseCostPercentage =totalTripExpense? ((otherExpensesTotal / totalTripExpense) * 100):0;
      const tripExpenseBreakdown = [
        {
          category: "Fuel",
          amount: parseFloat( fuelCostTotal.toFixed(2))??0,
          percentage:parseFloat(  fuelCostPercentage.toFixed(2))
        },
        {
          category: "Tolls",
          amount: parseFloat( tollCostTotal.toFixed(2))??0,
          percentage:parseFloat( tollsCostPercentage.toFixed(2)),
        },
        // {
        //   category: "Maintenance",
        //   amount: maintenanceCostTotal??0,
        //   percentage: ((maintenanceCostTotal??0 / totalExpense) * 100).toFixed(2)??0,
        // },
        {
          category: "Other Expenses",
          amount: parseFloat( otherExpensesTotal.toFixed(2))??0,
          percentage:parseFloat(  otherexpenseCostPercentage.toFixed(2))
        }
      ];
  

      // Section 4: Insights and Observations
      //totalTripExpense 
      const mostExpensiveTripData = tripDetails.reduce((prev: any, current: any) => (prev.totalCostAmount > current.totalCostAmount ? prev : current));
      const leastExpensiveTripData = tripDetails.reduce((prev: any, current: any) => (prev.totalCostAmount < current.totalCostAmount ? prev : current));
      const highestFuelCostTripData = tripDetails.reduce((prev: any, current: any) => (prev.fuelCostAmount > current.fuelCostAmount ? prev : current));
     let mostExpensiveTrip=''
    let  leastExpensiveTrip=''
    let  highestFuelCostTrip=''
    if(mostExpensiveTripData){
      mostExpensiveTrip=mostExpensiveTripData?.vehicleNo  +' (' + mostExpensiveTripData.startLocation +'-'+ mostExpensiveTripData.endLocation +') with a cost of ' +this.numberWithCommas(mostExpensiveTripData.totalCost);
    }
    if(leastExpensiveTripData){
    leastExpensiveTrip=leastExpensiveTripData?.vehicleNo +' (' + leastExpensiveTripData.startLocation +'-'+ leastExpensiveTripData.endLocation +') with a cost of ' +  this.numberWithCommas(leastExpensiveTripData.totalCost);
    }
    if(highestFuelCostTripData){
      highestFuelCostTrip= this.numberWithCommas(highestFuelCostTripData.fuelCost) + ' for  ' + leastExpensiveTripData?.vehicleNo +'(' + leastExpensiveTripData.startLocation +'-'+ leastExpensiveTripData.endLocation +')';
    }
      const InsightsandObservations = {
        mostExpensiveTrip,
        leastExpensiveTrip,
        highestFuelCostTrip,
        averageCostPerKm
      };
      let totalCostPerKm:any;
      if(totalTripExpense !=0 && totalDistance!=0 ){
      totalCostPerKm=((totalTripExpense / totalDistance)).toFixed(4);
      }

      return {
        tripOverview,
        tripDetails: sortedTripDetails,
        tripExpenseBreakdown,
        InsightsandObservations,
        totalCostPerKm
      };

 
    } catch (error) {
      console.log('error', error);
      return null;
    }
  }



//   async getTripCostAnalysisReport(startDate: any, endDate: any) {
//     try {
//       console.log('generate pdf', startDate, endDate);
//       if (!this.tripScheduleData) {
//         return [];
//       }

//       let data = this.filterAsPerDateRangeTripData(this.tripScheduleData, startDate, endDate);
//       console.log(data, data.length);
//       if (!data || data.length === 0) {
//         return [];
//       }

//       let totalTrips = 0;
//       let totalTripExpense = 0;
//       let totalDistance = 0;
//       let fuelCostTotal = 0;
//       let tollCostTotal = 0;
//       let maintenanceCostTotal = 0;
//       let otherExpensesTotal = 0;
//       let otherExpenses = 0;
//       let distance = 0;
//       let costperKm = 0;
//       let fuelCostPercentage = 0;
//       let tollsCostPercentage = 0;
//       let otherexpenseCostPercentage = 0;
//       let vehicleNo = '';
// console.log(this.vehicleList)
//       // Group trips by vehicleNo, origin, and destination
//       const groupedTripDetails = data.reduce((acc: any, currentTrip: any) => {
//         // vehicleNo = this.vehicleList.find((res: any) => currentTrip.vehicleId === res.vehicleId)?.numberPlate ?? '';
//         if ( currentTrip.vehicleId === '') {
//           return ;
//         }
//         vehicleNo= currentTrip.vehicleId;

//         const origin = currentTrip.routeDetails.origin.placeName ? currentTrip.routeDetails.origin.placeName.split(',')[0] : '';
//         const destination = currentTrip.routeDetails.destination.placeName ? currentTrip.routeDetails.destination.placeName.split(',')[0] : '';

//         const key = `${vehicleNo}-${origin}-${destination}`;

//         if (!acc[key]) {
//           acc[key] = {
//             vehicleNo,
//             origin,
//             destination,
//             totalCost: 0,
//             fuelCost: 0,
//             tollCost: 0,
//             otherExpenses: 0,
//             distance: 0,
//             totalTrips: 0
//           };
//         }

//         // Aggregate the data for each trip group
//         acc[key].totalTrips++;
//         acc[key].totalCost += currentTrip.totalTripExpense ?? 0;
//         acc[key].fuelCost += currentTrip.fixedExpense?.fuelCost ?? 0;
//         acc[key].tollCost += currentTrip.fixedExpense?.tollCharge ?? 0;
//         acc[key].otherExpenses += currentTrip.expenseFieldDetails.reduce((sum: any, entry: any) => sum + entry.fieldValue, 0);
//         acc[key].distance += this.reportNewService.getTripTotalDistanceTravelled(currentTrip.tripStartOdometerReading, currentTrip.tripEndOdometerReading);

//         return acc;
//       }, {});
//        console.log('Group Trip Details',groupedTripDetails)
//       // Convert the grouped object back to an array
//       const tripDetails = Object.values(groupedTripDetails).map((group: any) => {
//         const costperKm = group.distance ? (group.totalCost / group.distance).toFixed(2) : 0;
//         return {
//           vehicleNo: group.vehicleNo,
//           origin: group.origin,
//           destination: group.destination,
//           totalTrips: group.totalTrips,
//           totalCost: group.totalCost,
//           fuelCost: group.fuelCost,
//           tollCost: group.tollCost,
//           otherExpenses: group.otherExpenses,
//           distance: group.distance,
//           costperKm: costperKm,
//         };
//       });

//       const totalCostPerKm = (totalTripExpense !== 0 && totalDistance !== 0) ? ((totalTripExpense / totalDistance)).toFixed(4) : 0;

//       // Prepare the Overview
//       const averageCostPerTrip = (totalTripExpense / totalTrips).toFixed(2);
//       const averageCostPerKm = (totalTripExpense / totalDistance).toFixed(2);

//       const tripOverview = {
//         totalTrips,
//         totalCost: totalTripExpense,
//         averageCostPerTrip,
//         totalDistanceCovered: totalDistance,
//         averageCostPerKm
//       };

//       // Section 2: Trip Details (sorted by trip ID)
//       const sortedTripDetails = tripDetails.sort((a: any, b: any) => a.vehicleNo.localeCompare(b.vehicleNo));

//       // Section 3: Expense Breakdown
//       const totalExpense = (fuelCostTotal + tollCostTotal + maintenanceCostTotal + otherExpensesTotal) ?? 0;
//       fuelCostPercentage = ((fuelCostTotal / totalTripExpense) * 100);
//       tollsCostPercentage = ((tollCostTotal / totalTripExpense) * 100);
//       otherexpenseCostPercentage = ((otherExpensesTotal / totalTripExpense) * 100);

//       const tripExpenseBreakdown = [
//         {
//           category: "Fuel",
//           amount: fuelCostTotal.toFixed(2) ?? 0,
//           percentage: fuelCostPercentage.toFixed(2)
//         },
//         {
//           category: "Tolls",
//           amount: tollCostTotal.toFixed(2) ?? 0,
//           percentage: tollsCostPercentage.toFixed(2),
//         },
//         {
//           category: "Other Expenses",
//           amount: otherExpensesTotal.toFixed(2) ?? 0,
//           percentage: otherexpenseCostPercentage.toFixed(2)
//         }
//       ];

//       // Section 4: Insights and Observations
//       const mostExpensiveTripData = tripDetails.reduce((prev: any, current: any) => (prev.totalCost > current.totalCost ? prev : current));
//       const leastExpensiveTripData = tripDetails.reduce((prev: any, current: any) => (prev.totalCost < current.totalCost ? prev : current));
//       const highestFuelCostTripData = tripDetails.reduce((prev: any, current: any) => (prev.fuelCost > current.fuelCost ? prev : current));

//       let mostExpensiveTrip = '';
//       let leastExpensiveTrip = '';
//       let highestFuelCostTrip = '';

//       if (mostExpensiveTripData) {
//         mostExpensiveTrip = mostExpensiveTripData.vehicleNo + ' (' + mostExpensiveTripData.origin + ' to ' + mostExpensiveTripData.destination + ') with a cost of ' + this.numberWithCommas(mostExpensiveTripData.totalCost);
//       }

//       if (leastExpensiveTripData) {
//         leastExpensiveTrip = leastExpensiveTripData.vehicleNo + ' (' + leastExpensiveTripData.origin + ' to ' + leastExpensiveTripData.destination + ') with a cost of ' + this.numberWithCommas(leastExpensiveTripData.totalCost);
//       }

//       if (highestFuelCostTripData) {
//         highestFuelCostTrip = this.numberWithCommas(highestFuelCostTripData.fuelCost) + ' for Trip ' + highestFuelCostTripData.vehicleNo;
//       }

//       const InsightsandObservations = {
//         mostExpensiveTrip,
//         leastExpensiveTrip,
//         highestFuelCostTrip,
//         averageCostPerKm
//       };

//       return {
//         tripOverview,
//         tripDetails: sortedTripDetails,
//         tripExpenseBreakdown,
//         InsightsandObservations,
//         totalCostPerKm
//       };
//     } catch (error) {
//       console.log('error', error);
//       return null;
//     }
//   }

  numberWithCommas(x: any) {
    const indianCurrencyFormatter = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const formattedValue = indianCurrencyFormatter.format(x);
    return formattedValue.replace('.00', '');
  }


  

}
