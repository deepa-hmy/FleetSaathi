import { Injectable, inject } from '@angular/core';
import {
  collection,
  DocumentData,
  documentId,
  DocumentReference,
  Firestore,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from '@angular/fire/firestore';
import { Functions } from '@angular/fire/functions';
import { firstValueFrom, lastValueFrom, map, Observable } from 'rxjs';
import { FuelEntryMaster } from 'src/app/shared/interfaces/fuel-entry';
import { BackendService } from 'src/app/shared/services/backend.service';
import { DocAllocationService } from 'src/app/shared/services/doc-allocation.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { VehicleRegisterService } from '../vehicle-register/vehicle-register.service';
import { OdometerService } from 'src/app/shared/services/odometer.service';
import { TripScheduleService } from '../trip/trip-schedule/trip-schedule.service';
import { forEach } from 'lodash';

@Injectable({
  providedIn: 'root',
})
export class FuelEntryService {
  fuelEntry$: Observable<DocumentData[]>;
  db: Firestore = inject(Firestore); // inject Cloud Firestore
  functions: Functions = inject(Functions);

  constructor(
    private toasterService: ToasterService,
    private docService: DocAllocationService,
    private backendService: BackendService,
    private vehicleService: VehicleRegisterService,
    private odometerService: OdometerService,
    private tripSchedule: TripScheduleService
  ) {
    this.getAllFuelEntry();
  }

  async createfuelEntry(formData: FuelEntryMaster) {
    let fuelEntryId: any = "";
    console.log('formData', formData);
    this.toasterService.showLoader('Creating...');


    // check if duplicate card number exists
    // const numberExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'fuelEntryMaster',
    //   'referenceNumber',
    //   formData.referenceNumber
    // );
    // if (numberExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Invalid Reference Number Failed: Duplicate Reference Number',
    //     'Ok'
    //   );
    //   return false;
    // }

    try {
      console.log('data', formData.referenceDate);
      const data = await this.docService.docAllocation(
        'fuelEntry',
        formData.referenceDate
      );
      console.log('data', data);
      if (data) {
        formData.referenceNumber = data;
        const AID = localStorage.getItem('AID');
        let collectionPath = 'accounts/' + AID + '/' + 'fuelEntryMaster';
        const q = query(
          collection(this.db, collectionPath),
          orderBy('referenceDate', 'desc'),
          limit(1)
        );
        const querySnapshot = await getDocs(q);
        const lastRecord: any =
          querySnapshot && querySnapshot.docs && querySnapshot.docs.length > 0
            ? querySnapshot.docs[0].data()
            : null;

        console.log("lastRecord", lastRecord);
        const activityObj = {
          module: 'fuel',
          page: 'fuelEntry',
          action: 'create',
          title: data,
        };
        return this.backendService
          .addDocumentNew('fuelEntryMaster', formData, activityObj)
          .then((documentReference: DocumentReference) => {
            // the documentReference provides access to the newly created document
            console.log('fuelEntryMaster success', documentReference);
            // this.toasterService.success('Fuel Entry Master Created');
            this.toasterService.success(
              `Fuel Entry Created against ref. no.: ${data}`
            );
            getDoc(documentReference).then(docSnapshot => {
              if (docSnapshot.exists()) {
                const dataWithId: any = {
                  id: docSnapshot.id,
                  ...docSnapshot.data(),
                };
                //set the fuelEntryId              
                fuelEntryId = dataWithId.id;
                console.log("docId", documentReference.id)
                console.log("documentReference dataWithId", dataWithId);
                let activityObj = {
                  module: 'fuel',
                  page: 'fuelEntry',
                  collection: 'fuelEntryMaster',
                  action: 'create',
                };
                dataWithId['date'] = dataWithId.itemList[0].fuelDate;

                console.log("dataWithId", dataWithId);
                console.log("activityObj", activityObj);

                this.odometerService.updateVehicleMaster(dataWithId, 'create', activityObj);
              }
            });
            this.toasterService.closeLoader();
            return documentReference.id;
          })
          .catch(error => {
            console.error('Fuel Entry Master error', error);
            this.toasterService.showToasterWithAction(
              'Fuel Entry Master Failed',
              'Ok'
            );
            return false;
          });
      } else {
        this.toasterService.showToasterWithAction(
          'No documents found for the specified page',
          'Ok'
        );
        return false;
      }
    } catch (error) {
      console.error('Error getting last inserted record:', error);
      return false;
    }
  }


  // updateVehicleMaster(data: any) {
  //   let selectedVehicle: any;
  //   if (data.formType === 'vehicle') {
  //     selectedVehicle = data.vehicleValue;
  //     const activityObj = {
  //       module: 'fuel',
  //       page: 'fuelEntry',
  //       action: 'update',
  //       title: 'odometer reading',
  //       documentId: selectedVehicle,
  //     };

  //     let maxOdometerReading = data.itemList[0].odometerReading;
  //     let maxOdometerRecord: any = data.itemList[0];

  //     data.itemList.forEach((item: any) => {
  //       if (item.odometerReading > maxOdometerReading) {
  //         maxOdometerReading = item.odometerReading;
  //         maxOdometerRecord = item;
  //       }
  //     });
  //     const obj: any = {
  //       vehicle: selectedVehicle,
  //       activity: {
  //         odometerReading: maxOdometerRecord?.odometerReading,
  //         module: 'fuel',
  //         page: 'fuelEntry',
  //         collection: 'fuelEntryMaster',
  //         action: data?.id ? 'update' : 'create',
  //         ...(data?.id && { documentId: data?.id }),
  //       },
  //     };
  //     this.vehicleService.manageVehicleOdometerTracking(obj);
  //     this.backendService
  //       .updateSpecificKeyDocument(
  //         'vehicleMaster',
  //         selectedVehicle,
  //         {
  //           odometerReading: maxOdometerRecord?.odometerReading,
  //         },
  //         activityObj
  //       )
  //       .then(result => {
  //         console.log('updateVehicleMaster success', result);
  //       })
  //       .catch(error => {
  //         console.error('updateVehicleMaster error', error);
  //       });
  //   } else {
  //     data.itemList.forEach((item: any) => {
  //       selectedVehicle = item.vehicleNo;
  //       const activityObj = {
  //         module: 'fuel',
  //         page: 'fuelEntry',
  //         action: 'update',
  //         title: 'odometer reading',
  //         documentId: selectedVehicle,
  //       };
  //       const obj: any = {
  //         vehicle: selectedVehicle,
  //         activity: {
  //           odometerReading: item?.odometerReading,
  //           module: 'fuel',
  //           page: 'fuelEntry',
  //           collection: 'fuelEntryMaster',
  //           action: data?.id ? 'update' : 'create',
  //           ...(data?.id && { documentId: data?.id }),
  //         },
  //       };
  //       this.vehicleService.manageVehicleOdometerTracking(obj);
  //       this.backendService
  //         .updateSpecificKeyDocument(
  //           'vehicleMaster',
  //           selectedVehicle,
  //           {
  //             odometerReading: item?.odometerReading,
  //           },
  //           activityObj
  //         )
  //         .then(result => {
  //           console.log('updateVehicleMaster success', result);
  //         })
  //         .catch(error => {
  //           console.error('updateVehicleMaster error', error);
  //         });
  //     });
  //   }
  // }

  // get getAllFuelEntry
  /**
   * Gets the data fuel entries
   * @returns Observable of fuel entry
   * */
  // getAllFuelEntry() {
  //   this.fuelEntry$ = this.backendService.getCollection('fuelEntryMaster');
  //   return this.fuelEntry$;
  // }

  getAllFuelEntry(type?: string) {
    try {
      const queries = [where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode,'both'])];

      if (type === "Active") {
        queries.push(where("status", "==", "Active"));
      } else if (type === "both") {
        queries.push(where("status", "in", ["Active", "Inactive"]));
      }

      this.fuelEntry$ = this.backendService.getCollection(
        "fuelEntryMaster",
        queries.length ? queries : undefined
      );

      return this.fuelEntry$;
    } catch (error) {
      throw error;
    }
  }


  // get fuelEntryMaster
  /**
   * Gets the data for a fuel entry master
   * @param id - The id of the fuel entry master
   * @returns Observable of fuel entry master
   * */
  getFuelEntry(id: string) {
    return this.backendService.getDocument('fuelEntryMaster', id);
  }

  // update fuel entry master
  /**
   * Updates an existing fuel entry master
   * @param id - The id of fuel entry master to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updateFuelEntry(id: string, formData: FuelEntryMaster, newactivityObjData?: any,
    currentactivityObjData?: any) {
    console.log('updateFuelEntry', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'fuel',
      page: 'fuelEntry',
      action: 'update',
      title: formData.referenceNumber,
      documentId: id,
    };
    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData

    }
    //check if duplicate fuel entry reference number exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'fuelEntryMaster',
    //   'referenceNumber',
    //   formData.referenceNumber,
    //   id
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Fuel Entry Updation Failed: Duplicate Reference Number',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .updateDocumentNew('fuelEntryMaster', id, formData, activityObj, activityCompareData)
      .then((documentReference: any) => {
        console.log('fuelEntryMaster success', documentReference);
        this.toasterService.closeLoader();

        getDoc(documentReference).then((docSnapshot: any) => {
          if (docSnapshot.exists()) {
            const dataWithId = {
              id: docSnapshot.id,
              ...docSnapshot.data(),
            };

            let activityObj = {
              module: 'fuel',
              page: 'fuelEntry',
              collection: 'fuelEntryMaster',
              action: 'update',
            };
            //dataWithId['date'] = dataWithId.fuelDate;
            dataWithId['date'] = dataWithId.itemList[0].fuelDate;

            this.odometerService.updateVehicleMaster(dataWithId, 'update', activityObj);
            this.updateTripSchedule(id, "update", formData);
          }
        });
        this.toasterService.success('Fuel Entry Updated');
        this.toasterService.closeLoader();
        return true;
      })
      .catch(error => {
        console.error('Fuel Entry error', error);
        this.toasterService.showToasterWithAction(
          'Fuel Entry Update Failed',
          'Ok'
        );
        return false;
      });
  }

  //delete fuelEntryMaster
  /**
   * Deletes an existing Fuel Entry Master
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  async deleteFuelEntry(id: string, name: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'fuel',
      page: 'fuelEntryMaster',
      action: 'delete',
      title: name,
      documentId: id,
    };
    await this.updateTripSchedule(id, "delete", "");
    return this.backendService
      .deleteDocumentNew('fuelEntryMaster', id, activityObj)
      .then(() => {
        console.log('deleteFuelEntryMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Fuel Entry Deleted');
        return true;
      })
      .catch(error => {
        console.error('deleteFuelEntryMaster error', error);
        this.toasterService.showToasterWithAction(
          error || 'Fuel Entry Delete Failed',
          'Ok'
        );
        return false;
      });
  }

  async deleteFuelEntryWithFlag(id: string, formData: any) {
    formData['status'] = 'Delete';
    console.log('Fuel Entry Master', formData, id);
    this.toasterService.showLoader('Deleting...');
    // const activityObj = {
    //   module: 'fuel',
    //   page: 'petroCard',
    //   action: 'delete',
    //   title: formData.cardName,
    //   documentId: id,
    // };
    const activityObj = {
      module: 'fuel',
      page: 'fuelEntryMaster',
      action: 'delete',
      title: formData?.referenceNumber,
      documentId: id,
    };
    await this.updateTripSchedule(id, "delete", "");
    try {
      await this.backendService
        .updateDocumentNew('fuelEntryMaster', id, formData, activityObj)
        .then(() => {
          console.log('Fuel Entry Master success');
          this.toasterService.closeLoader();
          this.toasterService.success('Fuel Entry Master Deleted');
          return true;
        })

    } catch (error) {
      console.error('Fuel Entry Master error', error);
      this.toasterService.showToasterWithAction('Fuel Entry Master Failed', 'Ok');
      this.toasterService.closeLoader();
      return false;
    }
    return
    // return 
    //   .catch (error => {
    //   console.error('Petro Card Master error', error);
    //   this.toasterService.showToasterWithAction(
    //     'Petro Card Master Deleted Failed',
    //     'Ok'
    //   );
    //   return false;
    // });
  }

  getRecentRate(station: any, fuelType: any): Promise<any> {
    console.log("station", station, "fuelType", fuelType);

    return new Promise((resolve, reject) => {
      try {
        const filteredDocs: any[] = [];

        // Subscribe to the observable to process data once received
        this.backendService.getCollection('fuelEntryMaster').subscribe(
          (originalArray: DocumentData[]) => {
            if (!originalArray || originalArray.length === 0) {
              console.error('No data found in the collection');
              resolve(null); // Resolve with null if no data
              return;
            }

            originalArray.forEach((originalData: any) => {
              originalData.itemList.forEach((item: any) => {
                const temp = {
                  ...item,
                  fuelType:
                    originalData.formType === 'vehicle'
                      ? originalData.fuelType
                      : item.fuelType,
                  referenceDate: originalData.referenceDate,
                  referenceNumber: originalData.referenceNumber,
                  isSample: originalData.isSample,
                  vehicleValue:
                    originalData.formType === 'vehicle'
                      ? originalData.vehicleValue
                      : item.vehicleNo,
                  fuelDate: item.fuelDate,
                  fuelTime: item.fuelTime,
                  formType: originalData.formType,
                  driverValue:
                    originalData.formType === 'vehicle'
                      ? originalData.driverValue
                      : item.driverName,
                  fuelValue:
                    originalData.formType === 'vehicle'
                      ? item.fuelStation
                      : originalData.fuelValue,
                  id: originalData.id,
                };

                // Ensure fuelDate is a Date object before comparing
                const fuelDate = temp.fuelDate.toDate
                  ? temp.fuelDate.toDate()
                  : new Date(temp.fuelDate);



                if (temp.fuelType === fuelType && temp.fuelValue === station) {
                  filteredDocs.push({ ...temp, fuelDate });
                }
              });
            });

            if (filteredDocs.length === 0) {
              console.warn('No matching documents found');
              resolve(null); // Resolve with null if no matching data
              return;
            }

            // Sort the documents by the fuelDate
            const sortedDocs = filteredDocs.sort(
              (a: any, b: any) => b.fuelDate - a.fuelDate
            );


            console.log("temp", sortedDocs[0]?.fuelRate);
            resolve(sortedDocs[0]?.fuelRate); // Resolve with the most recent document
            // return sortedDocs[0]?.fuelRate;
          },
          error => {
            console.error('An error occurred:', error);
            reject(error); // Reject the promise in case of an error
          }
        );
      } catch (error) {
        console.error('An unexpected error occurred:', error);
        reject(error); // Reject the promise in case of an unexpected error
      }
    });
  }



  async getFuelEntryLinkedTrip(fuelEntryId: string) {
    const queries = [where("fuelEntryId", "==", fuelEntryId)];
    const tripData = await firstValueFrom(this.backendService.getCollection('tripSchedule', queries));

    // Check if the response is an array and if it contains any results
    if (Array.isArray(tripData) && tripData.length > 0) {
      return tripData[0]; // Assuming the array has at least one element
    }

    // If no data is found or the structure is unexpected, return null or handle as needed
    return null;
  }



  async updateTripSchedule(fuelEntryId: string, action: string, fuelEntryFormData: any) {
    try {
      if (!fuelEntryId) {
        console.log('Fuel entry ID is missing');
        return;
      }
      let totalFuelAmount = 0;

      const tripData = await this.getFuelEntryLinkedTrip(fuelEntryId);
      const fuelData = await this.getFuelEntry(fuelEntryId);

      if (tripData) {
        console.log("FuelEntry linked with trip");

        let updatedTripData = { ...tripData };  // Clone trip data to avoid mutation

        // Update based on action
        if (action === 'delete') {
          totalFuelAmount = this.calculateTotalFuelAmount(fuelData?.['itemList'])
          updatedTripData['fuelEntryId'] = null;
          updatedTripData['fixedExpense'].fuelCost = 0;
          updatedTripData['totalTripExpense'] = 0;
        } else if (action === 'update') {
          totalFuelAmount = this.calculateTotalFuelAmount(fuelEntryFormData.itemList)
          updatedTripData['fixedExpense'].fuelCost = totalFuelAmount;
          updatedTripData['totalTripExpense'] = totalFuelAmount;
        }

        // Update the trip schedule in the backend
        await this.backendService.updateSpecificKey('tripSchedule', updatedTripData['id'], updatedTripData);
        console.log("Document update done");
      }
    } catch (error) {
      console.log("Error occurred", error);
    }
  }

  // Helper function to calculate total fuel amount
  calculateTotalFuelAmount(itemList: any[]) {
    return itemList.reduce((total, item) => total + item.fuelAmount, 0);
  }
}
