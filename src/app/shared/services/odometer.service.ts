import { Injectable } from '@angular/core';
import { BackendService } from './backend.service';
import { documentId, DocumentReference, getDoc, orderBy, Timestamp, where } from '@angular/fire/firestore';
import { ToasterService } from './toaster.service';
import { VehicleRegisterService } from 'src/app/modules/vehicle-register/vehicle-register.service';
import { firstValueFrom, take, takeUntil } from 'rxjs';
// import { TyreMountUnmountService } from 'src/app/modules/tyre/tyre-mount-unmount/tyre-mount-unmount.service';

@Injectable({
  providedIn: 'root'
})
export class OdometerService {

  constructor(private backendService: BackendService, public toasterService: ToasterService, private vehicleService: VehicleRegisterService) { }



  // checkOdoMeterValue(odometerValue: any, date: any, vehicleId: string, lastOdometerReading: any) {
  //   console.log("odometerValue", odometerValue);
  //   console.log("date", date);
  //   console.log("vehicleId", vehicleId);
  //   console.log("lastOdometerReading", lastOdometerReading);

  //   const queries = [where("vehicle", "==", vehicleId)];
  //   this.backendService.getCollection('vehicleOdometerTracking', queries).subscribe((data) => {
  //     const activityOdometerData = data[0]?.['activity'] || [];
  //     const sortedaAtivityOdometerData = activityOdometerData.sort((a: any, b: any) => {
  //       return b.date.toDate() - a.date.toDate();
  //     })
  //     console.log("activityOdometerData sorted data", sortedaAtivityOdometerData);
  //     if (sortedaAtivityOdometerData.length === 0) {
  //       // No data available
  //       return true;
  //     }

  //     if (sortedaAtivityOdometerData.length == 1) {
  //       let activityOdometerData = sortedaAtivityOdometerData[0];
  //       console.log("activityOdometerData", activityOdometerData);
  //       if (date > activityOdometerData.date.toDate()) {
  //         if (odometerValue <= activityOdometerData.odometerReading) {
  //           this.toasterService.showToasterWithAction(
  //             `Odometer reading should be greater than ${activityOdometerData.odometerReading} the odometer reading for a past date`,
  //             'Ok'
  //           );
  //           return false;
  //         }
  //       }
  //       else if(date < activityOdometerData.date.toDate()) {
  //         if (odometerValue >= activityOdometerData.odometerReading) {
  //           this.toasterService.showToasterWithAction(
  //             `Odometer reading should be less than ${activityOdometerData.odometerReading} the odometer reading for a future date`,
  //             'Ok'
  //           );
  //           return false;
  //         }
  //       }
  //       else{
  //         return true;
  //       }
  //     }
  //     else if (sortedaAtivityOdometerData.length > 1) {
  //       let lastSecondData = sortedaAtivityOdometerData.length - 1;
  //       let lastSecondOdometerData = sortedaAtivityOdometerData[lastSecondData];
  //       console.log("length - 1 data", sortedaAtivityOdometerData[lastSecondData]);
  //       const hasGreaterDate = sortedaAtivityOdometerData.find((item: { date: any }) => date > item?.date.toDate());
  //       if (hasGreaterDate) {
  //         console.log("hasGreaterDate", hasGreaterDate);
  //         console.log("odometerReading", hasGreaterDate.odometerReading);
  //         if (odometerValue <= hasGreaterDate.odometerReading) {
  //           this.toasterService.showToasterWithAction(
  //             `Odometer reading should be Greater than ${hasGreaterDate.odometerReading} for a past date`,
  //             'Ok'
  //           );
  //           return false;
  //         }
  //       } else {
  //         const hasLowerDate = sortedaAtivityOdometerData.find((item: { date: any }) => date < item?.date.toDate());
  //         if (hasLowerDate) {
  //           console.log("hasLowerDate", hasLowerDate);
  //           console.log("odometerReading", hasLowerDate.odometerReading);
  //           if (odometerValue >= hasLowerDate.odometerReading && odometerValue > lastSecondOdometerData.odometerReading) {
  //             this.toasterService.showToasterWithAction(
  //               `Odometer reading should be less than the ${hasLowerDate.odometerReading} odometer reading or greater than ${lastSecondOdometerData.odometerReading} past date`,
  //               'Ok'
  //             );
  //             return false;
  //           }
  //         }
  //       }

  //     }
  //     else {
  //       return true;
  //     }
  //     return true;
  //   });
  // }



  getLastOdmeterDate(lastOdometerreading: any, id: string): Promise<any> {
    let query = [where('vehicle', '==', id)];

    return new Promise((resolve, reject) => {
      this.backendService.getCollection('vehicleOdometerTracking', query).subscribe(
        (data) => {
          let odometerActivity = data[0]?.['activity'];
          let filterOdometerData = odometerActivity.filter((data: { odometerReading: any; }) => data.odometerReading == lastOdometerreading);
          if (filterOdometerData.length > 0) {
            resolve(filterOdometerData[0].date); // Return the date of the first matched item
          } else {
            resolve(null); // No matching data found
          }
        },
        (error) => {
          reject(error); // Handle any errors
        }
      );
    });
  }

  checkOdoMeterValue(odometerValue: any, date: Date, vehicleId: string, lastOdometerReading: any, isOdometerMatch: boolean): Promise<any> {
    console.log("odometerValue", odometerValue);
    console.log("date", date);
    console.log("vehicleId", vehicleId);
    console.log("lastOdometerReading", lastOdometerReading);

    // Create a new Promise
    return new Promise((resolve, reject) => {
      const queries = [where("vehicle", "==", vehicleId)];
      this.backendService.getCollection('vehicleOdometerTracking', queries).subscribe((data) => {
        const activityOdometerData = data[0]?.['activity'] || [];

        // Reset sorted data
        // const sortedActivityOdometerData = [...activityOdometerData].sort((a: any, b: any) => {
        //   return b.date.toDate() - a.date.toDate(); // Sort descending by date
        // });

        // update  Reset sorted data
        const sortedActivityOdometerData = [...activityOdometerData].sort((a: any, b: any) => {
          return b.odometerReading - a.odometerReading; // Sort descending by odometerReading
        });

        console.log("activityOdometerData sorted data", sortedActivityOdometerData);

        if (sortedActivityOdometerData.length === 0) {
          resolve(true);
          return;
        }

        if (sortedActivityOdometerData.length === 1) {
          const activityOdometerData = sortedActivityOdometerData[0];
          const activityDate = activityOdometerData.date.toDate();
          console.log("activityOdometerData", activityOdometerData);
          activityDate.setHours(0, 0, 0, 0); // Set time to 00:00:00.000
          date.setHours(0, 0, 0, 0); // Set time to 00:00:00.000
          console.log("activityDate", activityDate);
          console.log("activityOdometerData date", date);
          if (date > activityDate) {
            console.log("inside if", date > activityDate);
            if (odometerValue <= activityOdometerData.odometerReading) {
              resolve(`Odometer reading should be greater than ${activityOdometerData.odometerReading}`);
              return;
            } else {
              resolve(true);
              return;
            }
          } else if (date < activityDate) {
            console.log("inside else if", date < activityDate);
            if (odometerValue >= activityOdometerData.odometerReading) {
              resolve(`Odometer reading should be less than ${activityOdometerData.odometerReading}`);
              return;
            }
          } else {
            resolve(true);
            return;
          }
        }

        else if (sortedActivityOdometerData.length > 1) {
          // Create a fresh filtered array
          const filteredDataForLowest = sortedActivityOdometerData.filter((item: { date: any }) => {
            const activityDate = item.date.toDate()
            activityDate.setHours(0, 0, 0, 0); // Set time to 00:00:00.000
            date.setHours(0, 0, 0, 0); // Set time to 00:00:00.000
            return date > activityDate;
          });

          console.log("filteredDataForLowest", filteredDataForLowest);
          const sortedFilteredDataLowest = [...filteredDataForLowest].sort((a: any, b: any) => b.date.toDate() - a.date.toDate());
          console.log("sortedFilteredDataLowest", sortedFilteredDataLowest);
          const hasGreatestDateData = sortedFilteredDataLowest[0];

          const filterSameDateWithGreaterOdometerReading = sortedFilteredDataLowest
            .filter((data: { date: { toDate: () => any; }; }) => {
              const dataDate = data.date.toDate();
              const targetDate = hasGreatestDateData.date.toDate();

              dataDate.setHours(0, 0, 0, 0);
              targetDate.setHours(0, 0, 0, 0);

              return (
                dataDate.getFullYear() == targetDate.getFullYear() &&
                dataDate.getMonth() == targetDate.getMonth() &&
                dataDate.getDate() == targetDate.getDate()
              );
            }).sort((a: any, b: any) => b.odometerReading - a.odometerReading);

          console.log("filterSameDateWithGreaterOdometerReading", filterSameDateWithGreaterOdometerReading);
          const lowerDateOdometer = filterSameDateWithGreaterOdometerReading[0];

          const filteredData = sortedActivityOdometerData.filter((item: { date: any }) => {
            const activityDate = item.date.toDate();
            activityDate.setHours(0, 0, 0, 0); // Set time to 00:00:00.000
            date.setHours(0, 0, 0, 0); // Set time to 00:00:00.000

            return date < activityDate;
          });

          console.log("filterData", filteredData);
          // const sortedFilteredData = [...filteredData].sort((a: any, b: any) => a.date.toDate() - b.date.toDate());
          const sortedFilteredData = [...filteredData].sort((a: any, b: any) => a.odometerReading - b.odometerReading);
          console.log("sortedFilteredData", sortedFilteredData);
          const hasGreaterDate = sortedFilteredData[0];

          const filterSameDateWithLowerOdometerReading = sortedFilteredData
            .filter((data: { date: { toDate: () => any; }; }) => {
              const dataDate = data.date.toDate();
              const targetDate = hasGreaterDate.date.toDate();

              dataDate.setHours(0, 0, 0, 0);
              targetDate.setHours(0, 0, 0, 0);

              return (
                dataDate.getFullYear() === targetDate.getFullYear() &&
                dataDate.getMonth() === targetDate.getMonth() &&
                dataDate.getDate() === targetDate.getDate()
              );
            }).sort((a: any, b: any) => a.odometerReading - b.odometerReading); // Sort by odometerReading (ascending)

          console.log("filterSameDateWithLowerOdometerReading", filterSameDateWithLowerOdometerReading);
          const greaterDateOdometer = filterSameDateWithLowerOdometerReading[0];

          const hasGreaterDates = sortedActivityOdometerData.find((item: { date: any }) => {
            const itemDate = item.date.toDate();

            // Create a date object that only contains the year, month, and day
            const normalizedItemDate = new Date(itemDate.getFullYear(), itemDate.getMonth(), itemDate.getDate());
            const normalizedInputDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

            return normalizedItemDate > normalizedInputDate;
          });

          console.log("hasGreaterDates", hasGreaterDates);

          if (hasGreaterDates) {
            const lowerDateOdometerValue = lowerDateOdometer?.odometerReading ?? 0
            console.log("odometerReading greaterDateOdometer", greaterDateOdometer.odometerReading);
            console.log("odometerReading lowerDateOdometer", lowerDateOdometerValue);
            if (odometerValue <= lowerDateOdometerValue || odometerValue >= greaterDateOdometer.odometerReading) {
              resolve(`Odometer reading should be between  ${lowerDateOdometer?.odometerReading ? lowerDateOdometer?.odometerReading : 0} to ${greaterDateOdometer.odometerReading}`);
              return;
            } else {
              resolve(true);
              return;
            }
          } else {
            console.log("else part");
            const hasLowerDate = sortedActivityOdometerData.find((item: { date: any }) => date > item?.date.toDate());
            if (hasLowerDate) {
              console.log("hasLowerDate", hasLowerDate);
              console.log("odometerReading", hasLowerDate.odometerReading);
              if (odometerValue <= lowerDateOdometer.odometerReading) {
                resolve(`Odometer reading should be greater than ${lowerDateOdometer.odometerReading}`);
                return;
              } else {
                resolve(true);
                return;
              }
            } else {
              resolve(true);
              return;
            }
          }
        } else {
          resolve(true);
        }
      }, error => {
        reject(error);
      });
    });
  }


  // check OdoMeterValue while update 
  // checkOdoMeterWhileUpdate(odometerValue: any, date: Date, vehicleId: string, lastOdometerReading: any, isOdometerMatch: boolean,): Promise<any> {
  //   console.log("odometerValue", odometerValue);
  //   console.log("date", date);
  //   console.log("vehicleId", vehicleId);
  //   console.log("lastOdometerReading", lastOdometerReading);
  //   console.log("isOdometerMatch", isOdometerMatch);

  //   // Create a new Promise
  //   return new Promise((resolve, reject) => {
  //     const queries = [where("vehicle", "==", vehicleId)];
  //     this.backendService.getCollection('vehicleOdometerTracking', queries).subscribe((data) => {
  //       const activityOdometerData = data[0]?.['activity'] || [];

  //       // Reset sorted data
  //       const sortedActivityOdometerData = [...activityOdometerData].sort((a: any, b: any) => {
  //         return b.date.toDate() - a.date.toDate(); // Sort descending by date
  //       });

  //       console.log("activityOdometerData sorted data", sortedActivityOdometerData);

  //       if (sortedActivityOdometerData.length === 0) {
  //         resolve(true);
  //         return;
  //       }

  //       if (sortedActivityOdometerData.length === 1) {
  //         const activityOdometerData = sortedActivityOdometerData[0];
  //         console.log("activityOdometerData", activityOdometerData);

  //         if (date > activityOdometerData.date.toDate()) {
  //           if (odometerValue <= activityOdometerData.odometerReading) {
  //             resolve(`Odometer reading should be greater than ${activityOdometerData.odometerReading}`);
  //             return;
  //           } else {
  //             resolve(true);
  //             return;
  //           }
  //         } else if (date < activityOdometerData.date.toDate()) {
  //           if (odometerValue >= activityOdometerData.odometerReading) {
  //             resolve(`Odometer reading should be less than ${activityOdometerData.odometerReading}`);
  //             return;
  //           }
  //         } else {
  //           resolve(true);
  //           return;
  //         }
  //       } 
  //       else if (sortedActivityOdometerData.length > 1 && isOdometerMatch) {
  //         const sameDayData = sortedActivityOdometerData.filter((item: any) => {
  //           const itemDate = item?.date?.toDate();

  //           // Normalize both dates to exclude time
  //           return (
  //             itemDate.getFullYear() === date.getFullYear() &&
  //             itemDate.getMonth() === date.getMonth() &&
  //             itemDate.getDate() === date.getDate()
  //           );
  //         });

  //         console.log("sameDayData", sameDayData);


  //         if (sameDayData) {
  //           console.log("sameDayData", sameDayData);

  //           if (sameDayData.length > 1) {
  //             const sortedSameDayData = sameDayData.sort((a: any, b: any) => b.date.toDate() - a.date.toDate());
  //             console.log("sortedSameDayData", sortedSameDayData);
  //             const secondLatestEntry = sortedSameDayData[1]; // Get the second latest entry
  //             console.log("secondLatestEntry", secondLatestEntry);

  //             if (odometerValue <= secondLatestEntry.odometerReading) {
  //               resolve(`Odometer reading should be greater than the latest entry of ${secondLatestEntry.odometerReading}`);
  //               return;
  //             }
  //           }
  //         }


  //         const lastSecondDataIndex = sortedActivityOdometerData.length - 1;
  //         const lastSecondOdometerData = sortedActivityOdometerData[lastSecondDataIndex];
  //         console.log("length - 1 data", lastSecondOdometerData);

  //         // Create a fresh filtered array
  //         const filteredDataForLowest = sortedActivityOdometerData.filter((item:any) => {
  //           console.log("date > item.date.toDate()",date === item.date.toDate())
  //           return date > item.date.toDate();
  //         });

  //         console.log("filteredDataForLowest", filteredDataForLowest);
  //         const sortedFilteredDataLowest = [...filteredDataForLowest].sort((a: any, b: any) => b.date.toDate() - a.date.toDate());
  //         console.log("sortedFilteredDataLowest", sortedFilteredDataLowest);
  //         const hasGreatestDateData = sortedFilteredDataLowest[0];

  //         const filterSameDateWithGreaterOdometerReading = sortedFilteredDataLowest
  //           .filter((data: { date: { toDate: () => any; }; }) => {
  //             const dataDate = data.date.toDate();
  //             const targetDate = hasGreatestDateData.date.toDate();

  //             return (
  //               dataDate.getFullYear() == targetDate.getFullYear() &&
  //               dataDate.getMonth() == targetDate.getMonth() &&
  //               dataDate.getDate() == targetDate.getDate()
  //             );
  //           }).sort((a: any, b: any) => b.odometerReading - a.odometerReading);

  //         console.log("filterSameDateWithGreaterOdometerReading", filterSameDateWithGreaterOdometerReading);
  //         const lowerDateOdometer = filterSameDateWithGreaterOdometerReading[0];

  //         const filteredData = sortedActivityOdometerData.filter((item: { date: any }) => {
  //           return date < item.date.toDate();
  //         });

  //         console.log("filterData", filteredData);
  //         const sortedFilteredData = [...filteredData].sort((a: any, b: any) => a.date.toDate() - b.date.toDate());
  //         console.log("sortedFilteredData", sortedFilteredData);
  //         const hasGreaterDate = sortedFilteredData[0];

  //         const filterSameDateWithLowerOdometerReading = sortedFilteredData
  //           .filter((data: { date: { toDate: () => any; }; }) => {
  //             const dataDate = data.date.toDate();
  //             const targetDate = hasGreaterDate.date.toDate();

  //             return (
  //               dataDate.getFullYear() === targetDate.getFullYear() &&
  //               dataDate.getMonth() === targetDate.getMonth() &&
  //               dataDate.getDate() === targetDate.getDate()
  //             );
  //           }).sort((a: any, b: any) => a.odometerReading - b.odometerReading); // Sort by odometerReading (ascending)

  //         console.log("filterSameDateWithLowerOdometerReading", filterSameDateWithLowerOdometerReading);
  //         const greaterDateOdometer = filterSameDateWithLowerOdometerReading[0];

  //         const hasGreaterDates = sortedActivityOdometerData.find((item: { date: any }) => {
  //           const itemDate = item.date.toDate();

  //           // Create a date object that only contains the year, month, and day
  //           const normalizedItemDate = new Date(itemDate.getFullYear(), itemDate.getMonth(), itemDate.getDate());
  //           const normalizedInputDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  //           return normalizedItemDate > normalizedInputDate;
  //         });

  //         console.log("hasGreaterDates", hasGreaterDates);

  //         if (hasGreaterDates) {
  //           console.log("odometerReading", greaterDateOdometer.odometerReading);
  //           if (odometerValue <= lowerDateOdometer?.odometerReading || odometerValue >= greaterDateOdometer.odometerReading) {
  //             resolve(`Odometer reading should be between  ${lowerDateOdometer?.odometerReading ? lowerDateOdometer?.odometerReading : 0} to ${greaterDateOdometer.odometerReading}`);
  //             return;
  //           } else {
  //             resolve(true);
  //             return;
  //           }
  //         } else {
  //           console.log("else part");

  //           const hasLowerDate = sortedActivityOdometerData.find((item: { date: any }) => date > item?.date.toDate());
  //           if (hasLowerDate) {
  //             console.log("hasLowerDate", hasLowerDate);
  //             console.log("odometerReading", hasLowerDate.odometerReading);
  //             if (odometerValue <= lowerDateOdometer.odometerReading) {
  //               resolve(`Odometer reading should be greater than the ${lowerDateOdometer.odometerReading}`);
  //               return;
  //             } else {
  //               resolve(true); 
  //               return;
  //             }
  //           } else {
  //             resolve(true);
  //             return;
  //           }
  //         }
  //       }
  //       else if (sortedActivityOdometerData.length > 1) {
  //         const lastSecondDataIndex = sortedActivityOdometerData.length - 1;
  //         const lastSecondOdometerData = sortedActivityOdometerData[lastSecondDataIndex];
  //         console.log("length - 1 data", lastSecondOdometerData);

  //         // Create a fresh filtered array
  //         const filteredDataForLowest = sortedActivityOdometerData.filter((item:any) => {
  //           console.log("date > item.date.toDate()",date === item.date.toDate())
  //           return date > item.date.toDate();
  //         });

  //         console.log("filteredDataForLowest", filteredDataForLowest);
  //         const sortedFilteredDataLowest = [...filteredDataForLowest].sort((a: any, b: any) => b.date.toDate() - a.date.toDate());
  //         console.log("sortedFilteredDataLowest", sortedFilteredDataLowest);
  //         const hasGreatestDateData = sortedFilteredDataLowest[0];

  //         const filterSameDateWithGreaterOdometerReading = sortedFilteredDataLowest
  //           .filter((data: { date: { toDate: () => any; }; }) => {
  //             const dataDate = data.date.toDate();
  //             const targetDate = hasGreatestDateData.date.toDate();

  //             return (
  //               dataDate.getFullYear() == targetDate.getFullYear() &&
  //               dataDate.getMonth() == targetDate.getMonth() &&
  //               dataDate.getDate() == targetDate.getDate()
  //             );
  //           }).sort((a: any, b: any) => b.odometerReading - a.odometerReading);

  //         console.log("filterSameDateWithGreaterOdometerReading", filterSameDateWithGreaterOdometerReading);
  //         const lowerDateOdometer = filterSameDateWithGreaterOdometerReading[0];

  //         const filteredData = sortedActivityOdometerData.filter((item: { date: any }) => {
  //           return date < item.date.toDate();
  //         });

  //         console.log("filterData", filteredData);
  //         const sortedFilteredData = [...filteredData].sort((a: any, b: any) => a.date.toDate() - b.date.toDate());
  //         console.log("sortedFilteredData", sortedFilteredData);
  //         const hasGreaterDate = sortedFilteredData[0];

  //         const filterSameDateWithLowerOdometerReading = sortedFilteredData
  //           .filter((data: { date: { toDate: () => any; }; }) => {
  //             const dataDate = data.date.toDate();
  //             const targetDate = hasGreaterDate.date.toDate();

  //             return (
  //               dataDate.getFullYear() === targetDate.getFullYear() &&
  //               dataDate.getMonth() === targetDate.getMonth() &&
  //               dataDate.getDate() === targetDate.getDate()
  //             );
  //           }).sort((a: any, b: any) => a.odometerReading - b.odometerReading); // Sort by odometerReading (ascending)

  //         console.log("filterSameDateWithLowerOdometerReading", filterSameDateWithLowerOdometerReading);
  //         const greaterDateOdometer = filterSameDateWithLowerOdometerReading[0];

  //         const hasGreaterDates = sortedActivityOdometerData.find((item: { date: any }) => {
  //           const itemDate = item.date.toDate();

  //           // Create a date object that only contains the year, month, and day
  //           const normalizedItemDate = new Date(itemDate.getFullYear(), itemDate.getMonth(), itemDate.getDate());
  //           const normalizedInputDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  //           return normalizedItemDate > normalizedInputDate;
  //         });

  //         console.log("hasGreaterDates", hasGreaterDates);

  //         if (hasGreaterDates) {
  //           console.log("odometerReading", greaterDateOdometer.odometerReading);
  //           if (odometerValue <= lowerDateOdometer?.odometerReading || odometerValue >= greaterDateOdometer.odometerReading) {
  //             resolve(`Odometer reading should be between  ${lowerDateOdometer?.odometerReading ? lowerDateOdometer?.odometerReading : 0} to ${greaterDateOdometer.odometerReading}`);
  //             return;
  //           } else {
  //             resolve(true);
  //             return;
  //           }
  //         } else {
  //           console.log("else part");

  //           const hasLowerDate = sortedActivityOdometerData.find((item: { date: any }) => date > item?.date.toDate());
  //           if (hasLowerDate) {
  //             console.log("hasLowerDate", hasLowerDate);
  //             console.log("odometerReading", hasLowerDate.odometerReading);
  //             if (odometerValue <= lowerDateOdometer.odometerReading) {
  //               resolve(`Odometer reading should be greater than the ${lowerDateOdometer.odometerReading}`);
  //               return;
  //             } else {
  //               resolve(true);
  //               return;
  //             }
  //           } else {
  //             resolve(true);
  //             return;
  //           }
  //         }
  //       } else {
  //         resolve(true);
  //       }
  //     }, error => {
  //       reject(error);
  //     });
  //   });
  // }

  //call every page 
  async updateVehicleMaster(data: any, action: string, activityObjData: any) {
    const { formType, vehicleValue, itemList, id } = data;
    console.log("data", data);
    console.log("formType", formType);
    console.log("vehicleValue", vehicleValue);
    console.log("itemList", itemList);
    console.log("id", id);

    const handleOdometerUpdate = async (vehicle: any, record: any) => {
      console.log("handleOdometerUpdate function", vehicle, record);

      const activityObj = {
        module: activityObjData.module,
        page: activityObjData.page,
        action: action ?? 'update',
        title: 'odometer reading',
        documentId: vehicle,
      };

      const obj = {
        vehicle,
        activity: {
          odometerReading: record?.odometerReading,
          module: activityObjData.module,
          page: activityObjData.page,
          collection: activityObjData.collection,
          action: action,
          // date : new Date(((record?.fuelDate instanceof Timestamp ? record.fuelDate.toDate() : record?.fuelDate) ?? (record?.serviceDate instanceof Timestamp ? record.serviceDate.toDate() : record?.serviceDate) ?? (record?.date instanceof Timestamp ? record.date.toDate() : record?.date) ?? new Date()).setHours(0, 0, 0, 0)),
          date: new Date(((record?.fuelDate instanceof Timestamp ? record.fuelDate.toDate() : record?.fuelDate) ?? (record?.serviceDate instanceof Timestamp ? record.serviceDate.toDate() : record?.serviceDate) ?? (record?.date instanceof Timestamp ? record.date.toDate() : record?.date) ?? new Date()).setHours(new Date().getHours(), new Date().getMinutes(), new Date().getSeconds(), new Date().getMilliseconds())),
          ...(id && { documentId: id }),
        },
      };
      console.log("obj for updateSpecificKeyDocument", obj);
      console.log("odometerReading", record?.odometerReading);

      // && odometerReading != record?.odometerReading
      if (action == 'create') {
        await this.vehicleService.manageVehicleOdometerTracking(obj);
      }
      else if (action == 'update') {
        await this.vehicleService.manageVehicleOdometerTracking(obj, record?.id);
      }

      let query = [where(documentId(), '==', vehicle)]
      this.backendService.getCollection('vehicleMaster', query).pipe(take(1)).subscribe(async (res: any) => {
        console.log("response data", res);
        let dataWithId = res[0];
        let odometerReading = dataWithId?.odometerReading ?? 0;
        let estAverage = dataWithId?.estAverage ?? 0;
        console.log("datawithId odometerReading", odometerReading)
        console.log("record?.odometerReading", record?.odometerReading)
        if (odometerReading < record?.odometerReading) {
          try {
            let dataObj: any = {
              odometerReading: record?.odometerReading,
               currentOdometer: record?.odometerReading
            }
            if (activityObjData.page == 'fuelEntry') {
              let prevFuelEntry = await firstValueFrom(this.backendService.getCollection('fuelEntryMaster'));
              console.log("prevFuelEntry inside activityObjData.page", prevFuelEntry);
              if (prevFuelEntry?.length > 1) {
                let sortedFuelEntries = prevFuelEntry.sort((a: any, b: any) => {
                  return b?.['itemList']?.[0].odometerReading - a?.['itemList']?.[0].odometerReading;
                });

                console.log("Sorted Fuel Entries:", sortedFuelEntries);

                let secondLatestEntry = sortedFuelEntries[1];
                if (secondLatestEntry) {
                  console.log("Second Latest Fuel Entry:", secondLatestEntry);
                  let fuelQuantatiy = secondLatestEntry?.['itemList']?.[0].fuelQty ?? 0;
                  let fuelAvg = (record?.odometerReading - odometerReading) / fuelQuantatiy;
                  console.log("Fuel of fuelAvg:", fuelAvg);
                  if (estAverage == 0) {
                    dataObj['estAverage'] = fuelAvg;
                  }
                  else {
                    dataObj['estAverage'] = (estAverage + fuelAvg) / 2;
                  }
                }
              } else {
                console.log("Not enough entries to determine the second latest entry.");
              }
            }// working here 

            let data = await this.backendService
              .updateSpecificKeyDocument(
                'vehicleMaster',
                vehicle,
                dataObj,
                activityObj
              )
            console.log("before call calculateTotalTyreRunningCalculation", data);

            this.calculateTotalTyreRunningCalculation(vehicle, obj, dataWithId.odometerReading ?? 0, record?.odometerReading ?? 0);
          } catch (error) {
            console.error('updateVehicleMaster error', error);
          }


        }
        else if (odometerReading == record?.odometerReading && action == 'delete') {
          console.log("inside the", action);
          let sortedActivityOdometerData: any = await this.geOdmeterHistoryData(vehicle);
          console.log("sortedActivityOdometerData", sortedActivityOdometerData)
          let secondLastODMData = sortedActivityOdometerData?.[1];
          let secondLastODM = secondLastODMData?.odometerReading ?? 0;
          console.log("secondLastODM", secondLastODM)
          let dataObj: any = {
            odometerReading: secondLastODM,
            currentOdometer: secondLastODM 
          }
          await this.backendService.updateSpecificKeyDocument('vehicleMaster', vehicle, dataObj, activityObj)

        }

        this.toasterService.closeLoader();
        return true;

      })


    };

    if (formType === 'vehicle') {
      const selectedVehicle = vehicleValue;
      console.log("selectedVehicle", selectedVehicle);
      // const maxOdometerRecord = itemList.reduce((maxRecord: any, item: any) =>
      //   item.odometerReading > maxRecord.odometerReading ? item : maxRecord
      // );
      // console.log("maxOdometerRecord", maxOdometerRecord);
      // await handleOdometerUpdate(selectedVehicle, maxOdometerRecord);

      for (const item of itemList) {
        await handleOdometerUpdate(selectedVehicle, item);  // Ensure sequential execution
      }

    }

    // itemList.forEach(async(item:any)=>{
    //   console.log("item", item);
    //   await handleOdometerUpdate(item.vehicleNo, item.odometerReading);
    // })

    else if (formType === 'fuelStation') {
      // const vehicleSet = new Set(itemList.map((item: any) => item.vehicleNo));
      // console.log("vehicleSet", vehicleSet);
      // const vehicleList = Array.from(vehicleSet);
      // vehicleList.forEach(async (vehicle: any) => {
      //   const maxOdometerRecord = itemList.reduce((maxRecord: any, item: any) =>
      //     item.vehicleNo === vehicle &&
      //       item?.odometerReading > maxRecord?.odometerReading
      //       ? item
      //       : maxRecord
      //   );
      //   console.log("maxOdometerRecord", maxOdometerRecord);
      //   await handleOdometerUpdate(vehicle, maxOdometerRecord);
      // });

      for (const item of itemList) {
        await handleOdometerUpdate(item.vehicleNo, item);  // Ensure sequential execution
      }


    }
    else if (formType === 'chargingStation') {
      for (const item of itemList) {
        await handleOdometerUpdate(item.vehicleNo, item);  // Ensure sequential execution
      }
    }
    else {
      console.log("else vehicleValue", vehicleValue);
      console.log("else data", data);

      await handleOdometerUpdate(vehicleValue, data);
    }
  }

  async geOdmeterHistoryData(vehicleId: string) {
    const queries = [where("vehicle", "==", vehicleId)];
    let data = await firstValueFrom(this.backendService.getCollection('vehicleOdometerTracking', queries))
    console.log("geOdmeterHistoryData", data);

    const activityOdometerData = data[0]?.['activity'] || [];
    console.log("activityOdometerData", activityOdometerData);

    let sortedActivityOdometerData = [...activityOdometerData].sort((a: any, b: any) => {
      return b.odometerReading - a.odometerReading; // Sort descending by odometerReading
    });
    return sortedActivityOdometerData;
  }


  async calculateTotalTyreRunningCalculation(vehicleId: string, activityObjData: any, lastOdometerReading: any, newodometerReading: any) {
    const data = {
      vehicle: activityObjData.vehicle,
      activity: {
        module: activityObjData.activity.module ?? null,
        page: activityObjData.activity.page ?? null,
        action: 'update',
        date: activityObjData.activity.date ?? new Date(),
        odometerReading: activityObjData.activity.odometerReading ?? 0,
        timestamp: new Date(), // Add a timestamp in ISO format
      },
    };

    console.log("calculateTotalTyreRunningCalculation Called..........................", data);
    console.log("lastOdometerReading", lastOdometerReading);
    console.log("getVehicleAxleConfiguration vehicleId", vehicleId);

    const vehicleMaster = await firstValueFrom(this.vehicleService.getVehicleMasterBYId(vehicleId));
    console.log("vehicleMaster", vehicleMaster);

    const checkDriveAxle = await firstValueFrom(this.vehicleService.getVehicleTypeMaster(vehicleMaster[0]?.['vehicleTypeMaster']));
    console.log("checkDriveAxle", checkDriveAxle);

    const tyreData = await firstValueFrom(this.vehicleService.getVehicleAxleConfiguration(vehicleId));
    // const tyreData = await firstValueFrom(this.tyreMountUnmountservice.getVehicleAxleConfiguration(vehicleId));
    console.log("tyreData", tyreData);

    const groupedTyres: any = {};
    tyreData.forEach((tyre) => {
      const key = `${tyre['axle']}_${tyre['treadPosition']}`;
      if (!groupedTyres[key]) {
        groupedTyres[key] = [];
      }
      groupedTyres[key].push(tyre);
    });


    console.log("groupedTyres", groupedTyres);


    const latestMountedTyres = Object.values(groupedTyres)
      .map((tyres: any) => {
        const mountedTyres = tyres.filter((tyre: any) => tyre.status === "mount");

        if (mountedTyres.length === 0) return null;

        const latest = mountedTyres.reduce((prev: any, current: any) => {
          const prevTime = prev.currentTime.seconds * 1e9 + prev.currentTime.nanoseconds;
          const currTime = current.currentTime.seconds * 1e9 + current.currentTime.nanoseconds;
          return currTime > prevTime ? current : prev;
        });

        console.log("latest mountedTyre", latest);
        return latest;
      })
      .filter(Boolean);

    console.log("Latest Mounted Tyres:", latestMountedTyres);

    for (const tyre of latestMountedTyres) {
      if (tyre['treadPosition']?.toLowerCase().startsWith('s')) {
        console.log(`Skipping all operations for spare tyre: ${tyre['tyreId']}`);
        continue;
      }

      let query = [where(documentId(), '==', tyre['tyreId'])];
      const latestDataOfTyre = await firstValueFrom(this.backendService.getCollection('tyreEntry', query));
      console.log("latestDataOfTyre", latestDataOfTyre);

      let latestActivity: any = { TotalRunning: 0, DriveAxleKMs: 0, DeadAxleKMs: 0, driveAxleKMs: 0, deadAxleKMs: 0 };
      if (latestDataOfTyre?.length > 0) {
        latestActivity = latestDataOfTyre?.[0];
        console.log("latestActivity", latestDataOfTyre, latestActivity);
      }

      const isDriveAxle = checkDriveAxle?.[0]?.['driverAxle']?.includes(tyre['axle']);
      const distanceTravelled = newodometerReading - lastOdometerReading;


      latestActivity['TotalRunning'] = (latestActivity['totalRunning'] || 0) + distanceTravelled;
      if (isDriveAxle) {
        latestActivity['DriveAxleKMs'] = (latestActivity['DriveAxleKMs'] || 0) + distanceTravelled;
        latestActivity['driveAxleKMs'] = newodometerReading - lastOdometerReading;
      } else {
        latestActivity['DeadAxleKMs'] = (latestActivity['DeadAxleKMs'] || 0) + distanceTravelled;
        latestActivity['deadAxleKMs'] = newodometerReading - lastOdometerReading;
      }

      // Prepare history record
      const tyreHistory = {
        activity: {
          moduleName: activityObjData.activity.module ?? null,
          pageName: activityObjData.activity.page ?? null,
          action: 'update',
          date: activityObjData.activity.date ?? new Date(),
          AxlePosition: tyre['axle'] ?? null,
          treadPosition: tyre['treadPosition'] ?? null,
          deadAxleKMs: latestActivity['deadAxleKMs'] ?? 0,
          driveAxleKMs: latestActivity['driveAxleKMs'] ?? 0,
          timestamp: new Date(),
        },
        vehicleId: vehicleId ?? null,
        tyreId: tyre['tyreId'] ?? null,
      };

      console.log("Tyre History Data (Regular Tyre):", tyreHistory);

      await this.manageVehicleTyreRunning(tyreHistory);
      await this.updateTyreEntry(tyre['tyreId'], latestActivity['TotalRunning'], latestActivity['DeadAxleKMs'], latestActivity['DriveAxleKMs'], data);
    }

  }




  async manageVehicleTyreRunning(data: any, type: any = null): Promise<boolean | void> {
    console.log('vehicleOdometerTracking', data);
    console.log('vehicleOdometerTracking data.tyreId', data.tyreId);
    // if vehicle already exists
    let query = [where('tyreId', '==', data.tyreId)];
    const nameExists: any = await this.backendService.checkUniqueKeyWhileCreate(
      'vehicleTyreRunningHistory', 'numberPlate', '', query, 'data'
    );
    console.log("nameExist", nameExists);

    if (nameExists.length > 0 && type === null) {
      const firstRecord = nameExists[0];
      if (!Array.isArray(firstRecord.activity)) {
        firstRecord.activity = [];
      }
      firstRecord.activity.push(data.activity);

      await this.backendService.updateDocument(
        'vehicleTyreRunningHistory',
        firstRecord.id,
        firstRecord
      );
    }
    else if (nameExists.length > 0 && type === 'MountRecord') {
      console.log("type === MountRecord");
      return false;
    }
    else {
      console.log("else part MountRecord");
      data.activity = [data.activity];
      await this.backendService
        .addDocument('vehicleTyreRunningHistory', data)
        .then((documentReference: DocumentReference) => {
          console.log('vehicleTyreRunningHistory success', documentReference);
          return true;
        })
        .catch(error => {
          console.error('vehicleTyreRunningHistory error', error);
        });
    }
  }

  async updateTyreEntry(tyreId: string, totalRunning: any, DeadAxleKMs: any, DriveAxleKMs: any, activityObjData: any): Promise<void> {
    console.log("updateTyreEntry", tyreId, totalRunning, DeadAxleKMs, DriveAxleKMs, activityObjData);
    const activityObj = {
      module: activityObjData.activity.module ?? null,
      page: activityObjData.activity.page ?? null,
      action: 'Update',
      title: 'Total Tyre Running',
      documentId: tyreId,
    };

    try {
      await this.backendService.updateSpecificKeyDocument(
        'tyreEntry',
        tyreId,
        {
          totalRunning: totalRunning ?? 0,
          DeadAxleKMs: DeadAxleKMs ?? 0,
          DriveAxleKMs: DriveAxleKMs ?? 0,
        },
        activityObj
      ).then((documentReference: any) => {
        console.log('vehicleTyreRunningHistory success', documentReference);
        return true;
      }).catch(error => {
        console.error('vehicleTyreRunningHistory error', error);
      });
    } catch (error) {
      console.error('Update tyreEntry error', error);
    }
  }












  // same updated code but manage history differ logic 
  // async calculateTotalTyreRunningCalculation(vehicleId: string, activityObjData: any, lastOdometerReading: any, newodometerReading: any) {
  //   const data = {
  //     vehicle: activityObjData.vehicle,
  //     activity: {
  //       module: activityObjData.activity.module ?? null,
  //       page: activityObjData.activity.page ?? null,
  //       action: 'update',
  //       date: activityObjData.activity.date ?? new Date(),
  //       odometerReading: activityObjData.activity.odometerReading ?? 0,
  //       timestamp: new Date(), // Add a timestamp in ISO format
  //     },
  //   };

  //   console.log("calculateTotalTyreRunningCalculation Called..........................", data);
  //   console.log("lastOdometerReading", lastOdometerReading);
  //   console.log("getVehicleAxleConfiguration vehicleId", vehicleId);

  //   // Fetch vehicle master data
  //   const vehicleMaster = await firstValueFrom(this.vehicleService.getVehicleMasterBYId(vehicleId));
  //   console.log("vehicleMaster", vehicleMaster);

  //   // Find the drive axle
  //   const checkDriveAxle = await firstValueFrom(this.vehicleService.getVehicleTypeMaster(vehicleMaster[0]?.['vehicleTypeMaster']));
  //   console.log("checkDriveAxle", checkDriveAxle);

  //   // Get tyre configuration
  //   const tyreData = await firstValueFrom(this.tyreMountUnmountservice.getVehicleAxleConfiguration(vehicleId));
  //   console.log("tyreData", tyreData);

  //   const groupedTyres: any = {};
  //   tyreData.forEach((tyre) => {
  //     const key = `${tyre['axle']}_${tyre['treadPosition']}`;
  //     if (!groupedTyres[key]) {
  //       groupedTyres[key] = [];
  //     }
  //     groupedTyres[key].push(tyre);
  //   });


  //   console.log("groupedTyres", groupedTyres);

  //   // Find the latest mounted tyre for each group
  //   // const latestMountedTyres = Object.values(groupedTyres).map((tyres: any) => {
  //   //   const mountedTyres = tyres.filter((tyre:any) => tyre.status === "mount");
  //   //   mountedTyres.sort((a:any, b:any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  //   //   console.log("mountedTyres",mountedTyres);
  //   //   // Return the latest mount, or null if no mounted tyre exists
  //   //   return mountedTyres.length > 0 ? mountedTyres[0] : null;
  //   // }).filter(Boolean); // Remove any null entries (groups with no mounted tyres)

  //   // console.log("Latest Mounted Tyres:", latestMountedTyres);


  //   const latestMountedTyres = Object.values(groupedTyres)
  //     .map((tyres: any) => {
  //       // Filter for tyres with status "mount"
  //       const mountedTyres = tyres.filter((tyre: any) => tyre.status === "mount");

  //       // Check if there are any mounted tyres
  //       if (mountedTyres.length === 0) return null;

  //       // Find the latest mounted tyre
  //       const latest = mountedTyres.reduce((prev: any, current: any) => {
  //         const prevTime = prev.currentTime.seconds * 1e9 + prev.currentTime.nanoseconds;
  //         const currTime = current.currentTime.seconds * 1e9 + current.currentTime.nanoseconds;
  //         return currTime > prevTime ? current : prev;
  //       });

  //       console.log("latest mountedTyre", latest);
  //       return latest; // Return the latest mounted tyre
  //     })
  //     .filter(Boolean); // Remove any null entries (groups with no mounted tyres)

  //   console.log("Latest Mounted Tyres:", latestMountedTyres);

  //   // let dtiveAxleKms = 0;
  //   // let deadAxleKms = 0;
  //   for (const tyre of latestMountedTyres) {
  //     // Skip processing for tyres where treadPosition starts with 'S' or 's'
  //     if (tyre['treadPosition']?.toLowerCase().startsWith('s')) {
  //       console.log(`Skipping all operations for spare tyre: ${tyre['tyreId']}`);
  //       continue; // Skip to the next tyre
  //     }
  //     // let query = [where('tyreId', '==', tyre['tyreId'])];
  //     // const latestDataOfTyre = await firstValueFrom(this.backendService.getCollection('vehicleTyreRunningHistory', query));
  //     // console.log("latestDataOfTyre", latestDataOfTyre);

  //     // // Handle cases where latestDataOfTyre might be empty
  //     // let latestActivity: any = { TotalRunning: 0, DriveAxleKMs: 0, DeadAxleKMs: 0, driveAxleKMs: 0, deadAxleKMs: 0 };
  //     // if (latestDataOfTyre?.length > 0) {
  //     //   // Sort the 'activity' array within each document
  //     //   const sortedActivities = latestDataOfTyre?.[0]?.['activity'].sort((a: any, b: any) => {
  //     //     const dateA = a.timestamp;
  //     //     const dateB = b.timestamp;
  //     //     return dateB - dateA;
  //     //   });

  //     //   // Get the latest activity from the sorted array
  //     //   latestActivity = sortedActivities[0];
  //     //   console.log("latestActivity", latestDataOfTyre, latestActivity);
  //     // }

  //     let query = [where(documentId(), '==', tyre['tyreId'])];
  //     const latestDataOfTyre = await firstValueFrom(this.backendService.getCollection('tyreEntry', query));
  //     console.log("latestDataOfTyre", latestDataOfTyre);

  //     // Handle cases where latestDataOfTyre might be empty
  //     let latestActivity: any = { TotalRunning: 0, DriveAxleKMs: 0, DeadAxleKMs: 0, driveAxleKMs: 0, deadAxleKMs: 0 };
  //     if (latestDataOfTyre?.length > 0) {
  //       latestActivity = latestDataOfTyre?.[0];
  //       console.log("latestActivity", latestDataOfTyre, latestActivity);
  //     }

  //     const isDriveAxle = checkDriveAxle?.[0]?.['driverAxle']?.includes(tyre['axle']);
  //     const distanceTravelled = newodometerReading - lastOdometerReading;


  //     latestActivity['TotalRunning'] = (latestActivity['totalRunning'] || 0) + distanceTravelled;
  //     if (isDriveAxle) {
  //       latestActivity['DriveAxleKMs'] = (latestActivity['DriveAxleKMs'] || 0) + distanceTravelled;
  //       latestActivity['driveAxleKMs'] = newodometerReading - lastOdometerReading;
  //       // dtiveAxleKms = newodometerReading - lastOdometerReading
  //     } else {
  //       latestActivity['DeadAxleKMs'] = (latestActivity['DeadAxleKMs'] || 0) + distanceTravelled;
  //       latestActivity['deadAxleKMs'] = newodometerReading - lastOdometerReading;
  //       // deadAxleKms = newodometerReading - lastOdometerReading
  //     }

  //     // Prepare history record
  //     const tyreHistory = {
  //       activity: {
  //         moduleName: activityObjData.activity.module ?? null,
  //         pageName: activityObjData.activity.page ?? null,
  //         action: 'update',
  //         date: activityObjData.activity.date ?? new Date(),
  //         // TotalRunning: latestActivity['TotalRunning'],
  //         AxlePosition: tyre['axle'] ?? null,
  //         treadPosition: tyre['treadPosition'] ?? null,
  //         deadAxleKMs: latestActivity['deadAxleKMs'] ?? 0,
  //         driveAxleKMs: latestActivity['driveAxleKMs'] ?? 0,
  //         timestamp: new Date(),
  //       },
  //       vehicleId: vehicleId ?? null,
  //       tyreId: tyre['tyreId'] ?? null,
  //     };

  //     console.log("Tyre History Data (Regular Tyre):", tyreHistory);

  //     // Save history and update total running for non-spare tyres
  //     await this.manageVehicleTyreRunning(tyreHistory);
  //     // // //update the TotalRunning Field From tyreEntry Collction
  //     await this.updateTyreEntry(tyre['tyreId'], latestActivity['TotalRunning'], latestActivity['DeadAxleKMs'], latestActivity['DriveAxleKMs'], data);
  //   }

  // }




  // async calculateTotalTyreRunningCalculation(vehicleId: string, activityObjData: any, lastOdometerReading: any) {
  //   const data = {
  //     vehicle: activityObjData.vehicle,
  //     activity: {
  //       module: activityObjData.activity.module,
  //       page: activityObjData.activity.page,
  //       action: 'update',
  //       date: activityObjData.activity.date,
  //       odometerReading: activityObjData.activity.odometerReading,
  //       timestamp: new Date(), // Add a timestamp in ISO format
  //     },
  //   };


  //   console.log("calculateTotalTyreRunningCalculation Called..........................", data)
  //   console.log("lastOdometerReading", lastOdometerReading)
  //   console.log("getVehicleAxleConfiguration vehicleId", vehicleId)
  //   const vehicleMaster = await firstValueFrom(this.vehicleService.getVehicleMasterBYId(vehicleId));
  //   console.log("vehicleMaster", vehicleMaster);
  //   //find the drive axle
  //   const checkDriveAxle = await firstValueFrom(this.vehicleService.getVehicleTypeMaster(vehicleMaster[0]?.['vehicleTypeMaster']));
  //   console.log("checkDriveAxle", checkDriveAxle);

  //   const tyre =  await firstValueFrom(this.tyreMountUnmountservice.getVehicleAxleConfiguration(vehicleId));
  //   console.log("tyre",tyre);

  //   let totalRunning = tyreData?.totalRunning || 0;
  //   let deadAxleKMs = tyreData?.deadAxleKMs || 0;
  //   let driveAxleKMs = tyreData?.driveAxleKMs || 0;

  //   tyre.forEach((item: any) => {
  //       item.totalRunning = item.totalRunning + activityObjData.activity.odometerReading - lastOdometerReading;
  //       item.deadAxleKMs = item.deadAxleKMs + activityObjData.activity.odometerReading - lastOdometerReading;
  //       item.driveAxleKMs = item.driveAxleKMs + activityObjData.activity.odometerReading - lastOdometerReading;
  //   })


  //   this.manageVehicleTyreRunning(data)// manage history of tyres running


  // }





  // checkOdoMeterValue(odometerValue: any, date: any, vehicleId: string, lastOdometerReading: any): Promise<any> {
  //   console.log("odometerValue", odometerValue);
  //   console.log("date", date);
  //   console.log("vehicleId", vehicleId);
  //   console.log("lastOdometerReading", lastOdometerReading);

  //   // Create a new Promise
  //   return new Promise((resolve, reject) => {
  //     const queries = [where("vehicle", "==", vehicleId)];
  //     this.backendService.getCollection('vehicleOdometerTracking', queries).subscribe((data) => {
  //       const activityOdometerData = data[0]?.['activity'] || [];
  //       const sortedActivityOdometerData = activityOdometerData.sort((a: any, b: any) => {
  //         return b.date.toDate() - a.date.toDate(); // Ensure date is properly converted
  //       });

  //       console.log("activityOdometerData sorted data", sortedActivityOdometerData);

  //       if (sortedActivityOdometerData.length === 0) {
  //         // No data available
  //         resolve(true);
  //         return;
  //       }

  //       if (sortedActivityOdometerData.length == 1) {
  //         let activityOdometerData = sortedActivityOdometerData[0];
  //         console.log("activityOdometerData", activityOdometerData);
  //         if (date > activityOdometerData.date.toDate()) {
  //           if (odometerValue <= activityOdometerData.odometerReading) {
  //             resolve(`Odometer reading should be greater than ${activityOdometerData.odometerReading}`);
  //             return;
  //           }
  //           else {
  //             resolve(true)
  //             return;
  //           }
  //         } else if (date < activityOdometerData.date.toDate()) {
  //           if (odometerValue >= activityOdometerData.odometerReading) {
  //             resolve(`Odometer reading should be less than ${activityOdometerData.odometerReading}`);
  //             return;
  //           }
  //         } else {
  //           resolve(true);
  //           return;
  //         }
  //       } else if (sortedActivityOdometerData.length > 1) {
  //         let lastSecondDataIndex = sortedActivityOdometerData.length - 1;
  //         let lastSecondOdometerData = sortedActivityOdometerData[lastSecondDataIndex];
  //         console.log("length - 1 data", lastSecondOdometerData);
  //         // const hasGreaterDate = sortedActivityOdometerData.find((item: { date: any }) => item?.date.toDate() > date);
  //         const filteredDatafForLowest = sortedActivityOdometerData.filter((item: { date: any }) => {
  //           return date > item.date.toDate();
  //         });
  //         console.log("filteredDatafForLowest", filteredDatafForLowest);
  //         const sortedFilteredDataLowest = filteredDatafForLowest.sort((a: any, b: any) => b.date.toDate() - a.date.toDate());
  //         console.log("sortedFilteredDataLowest", sortedFilteredDataLowest);
  //         const hasGreatesttDateData = sortedFilteredDataLowest[0];
  //         const filterSameDateWithGreaterOdometerReading = sortedFilteredDataLowest
  //         .filter((data: { date: { toDate: () => any; }; }) => {
  //           const dataDate = data.date.toDate();
  //           const targetDate = hasGreatesttDateData.date.toDate();

  //           return (
  //             dataDate.getFullYear() === targetDate.getFullYear() &&
  //             dataDate.getMonth() === targetDate.getMonth() &&
  //             dataDate.getDate() === targetDate.getDate()
  //           );
  //         }).sort((a: any, b: any) => b.odometerReading - a.odometerReading)
  //         console.log("filterSameDateWithGreaterOdometerReading",filterSameDateWithGreaterOdometerReading);
  //         const lowerDateOdometer = filterSameDateWithGreaterOdometerReading[0];
  //         console.log("lowerDateOdometer",lowerDateOdometer);

  //         const filteredData = sortedActivityOdometerData.filter((item: { date: any }) => {
  //           return date < item.date.toDate();
  //         });
  //         console.log("filterData", filteredData);
  //         const sortedFilteredData = filteredData.sort((a: any, b: any) => a.date.toDate() - b.date.toDate());
  //         console.log("sortedFilteredData", sortedFilteredData);
  //         const hasGreaterDate = sortedFilteredData[0];
  //         console.log("result Date", hasGreaterDate, hasGreaterDate.date.toDate());

  //         const filterSameDateWithLowerOdometerReading = sortedFilteredData
  //           .filter((data: { date: { toDate: () => any; }; }) => {
  //             const dataDate = data.date.toDate();
  //             const targetDate = hasGreaterDate.date.toDate();

  //             return (
  //               dataDate.getFullYear() === targetDate.getFullYear() &&
  //               dataDate.getMonth() === targetDate.getMonth() &&
  //               dataDate.getDate() === targetDate.getDate()
  //             );
  //           }).sort((a: any, b: any) => a.odometerReading - b.odometerReading); // Sort by odometerReading (ascending)

  //           console.log("filterSameDateWithLowerOdometerReading", filterSameDateWithLowerOdometerReading);
  //             const greaterDateOdometer = filterSameDateWithLowerOdometerReading[0];


  //         const hasGreaterDates = sortedActivityOdometerData.find((item: { date: any }) => {
  //           const itemDate = item.date.toDate();

  //           // Create a date object that only contains the year, month, and day
  //           const normalizedItemDate = new Date(itemDate.getFullYear(), itemDate.getMonth(), itemDate.getDate());
  //           const normalizedInputDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  //           return normalizedItemDate > normalizedInputDate;
  //         });

  //         console.log("hasGreaterDates", hasGreaterDates);



  //         if (hasGreaterDates) {
  //           console.log("odometerReading", greaterDateOdometer.odometerReading);
  //           if (odometerValue <= lowerDateOdometer?.odometerReading || odometerValue >= greaterDateOdometer.odometerReading) {
  //             resolve(`Odometer reading should be between  ${lowerDateOdometer?.odometerReading ? lowerDateOdometer?.odometerReading : 0} to ${greaterDateOdometer.odometerReading}`);
  //             return;
  //           }
  //           else {
  //             resolve(true)
  //             return;
  //           }
  //         } else {
  //           console.log("else part");

  //           const hasLowerDate = sortedActivityOdometerData.find((item: { date: any }) => date > item?.date.toDate());
  //           if (hasLowerDate) {
  //             console.log("hasLowerDate", hasLowerDate);
  //             console.log("odometerReading", hasLowerDate.odometerReading);
  //             if (odometerValue <= lowerDateOdometer.odometerReading) {
  //               resolve(`Odometer reading should be greater than the ${lowerDateOdometer.odometerReading}`);
  //               return;
  //             }
  //             else {
  //               resolve(true)
  //               return;
  //             }
  //           }
  //           else {
  //             resolve(true)
  //             return;
  //           }
  //         }
  //       } else {
  //         resolve(true);
  //       }
  //     }, error => {
  //       reject(error);
  //     });
  //   });
  // }








  findFirstGreaterDate(sortedActivityOdometerData: any, inputDate: Date) {
    // const inputTimestamp = Math.floor(inputDate.getTime() / 1000); // Convert inputDate to seconds
    let checkStatus = sortedActivityOdometerData.some((data: any) => {
      return inputDate > data.date.toDate();
    });

    console.log("checkStatus", checkStatus);
    return checkStatus
    // for (const item of sortedActivityOdometerData) {
    //   const itemTimestamp = item.date.seconds;
    //   if (itemTimestamp > inputTimestamp) {
    //     return item;
    //   }
    // }
    // return null; // No date greater than the input date
  }



























  // checkOdoMeterValue(odometerValue: any, date: any, vehicleId: string, lastOdometerreading: any) {
  //   console.log("lastOdometerreading",lastOdometerreading);

  //   const queries = [where("vehicle", "==", vehicleId)];
  //   this.backendService.getCollection('vehicleOdometerTracking',queries).subscribe((data)=>{
  //     let actvityOdometerData = data[0]['activity'];
  //     console.log("actvityOdometerData",actvityOdometerData);
  //     let hasGreaterDate = actvityOdometerData.find((data: { date: any})=>data?.date.toDate() > date)
  //     if(hasGreaterDate)
  //       {
  //       console.log("hasGreaterDate",hasGreaterDate);
  //       console.log("odometerReading",hasGreaterDate.odometerReading);
  //       if(odometerValue >= hasGreaterDate.odometerReading)
  //       {
  //       this.toasterService.showToasterWithAction(
  //       'Odometer reading should be less than last odometer reading',
  //       'Ok'
  //     );
  //       return false;
  //       }
  //     }
  //     else{
  //       let hasLowerDate = actvityOdometerData.find((data: { date: any})=>data?.date.toDate() < date)
  //       if(hasLowerDate)
  //         {
  //           console.log("hasLowerDate",hasLowerDate);
  //           console.log("odometerReading",hasLowerDate.odometerReading);
  //           if(odometerValue <= hasLowerDate.odometerReading)
  //           {
  //           this.toasterService.showToasterWithAction(
  //           'Odometer reading should be Greater than last odometer reading',
  //           'Ok'
  //         );
  //           return false;
  //           }

  //         }
  //     }



  //   })
  // }

  // console.log("actvityOdmeterData",actvityOdometerData);
  //      // Sort the array in descending order based on odometerReading
  //      const mostRecentOdometerData = actvityOdometerData[actvityOdometerData.length - 1];
  //      console.log("mostRecentOdometerData", mostRecentOdometerData);



  // if (formType === 'vehicle') {
  //   const selectedVehicle = vehicleValue;
  //   const maxOdometerRecord = itemList.reduce((maxRecord: any, item: any) =>
  //     item.odometerReading > maxRecord.odometerReading ? item : maxRecord
  //   );

  //   await handleOdometerUpdate(selectedVehicle, maxOdometerRecord);
  // } else {
  //   const vehicleSet = new Set(itemList.map((item: any) => item.vehicleNo));
  //   const vehicleList = Array.from(vehicleSet);
  //   vehicleList.forEach(async (vehicle: any) => {
  //     const maxOdometerRecord = itemList.reduce((maxRecord: any, item: any) =>
  //       item.vehicleNo === vehicle &&
  //         item?.odometerReading > maxRecord?.odometerReading
  //         ? item
  //         : maxRecord
  //     );
  //     await handleOdometerUpdate(vehicle, maxOdometerRecord);
  //   });
  // }



}
