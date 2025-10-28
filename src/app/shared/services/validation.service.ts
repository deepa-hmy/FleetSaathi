import { Injectable } from '@angular/core';
import { BackendService } from './backend.service';
import { ToasterService } from './toaster.service';
import { documentId, where } from '@angular/fire/firestore';
import { catchError, first, firstValueFrom, isObservable, map, Observable, of } from 'rxjs';
import { AuthService } from './auth.service';
import { VehicleRegisterService } from 'src/app/modules/vehicle-register/vehicle-register.service';
import { TyreMountUnmountService } from 'src/app/modules/tyre/tyre-mount-unmount/tyre-mount-unmount.service';
import { MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { ConfirmationDialogComponent } from '../components/confirmation-dialog/confirmation-dialog.component';

@Injectable({
  providedIn: 'root'
})
export class ValidationService {

  vehicleList: any = []
  matchItemLastOdometer: any;
  showLoader: boolean = false

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService,
    private authService: AuthService,
    private vehicleRegisterService: VehicleRegisterService,
    private tyreMountUnmountservice: TyreMountUnmountService,
    public dialog: MatDialog
  ) {
    // this.vehicleRegisterService.getAllVehicleMaster().subscribe(data => {
    //   this.vehicleList = data;
    // });
  }

  allowNumericWithTwoDecimal(inputElement: any, inputValue: any) {
    let numericValue = inputValue.replace(/[^0-9.]/g, '');
    const parts = numericValue.split('.');

    if (parts.length > 1) {
      parts[1] = parts[1].substring(0, 2);
      numericValue = parts.join('.');
    }
    inputElement.value = numericValue;
  }


  allowNumbersAndCharacters(inputElement: any, inputValue: string) {
    // Allow only alphabetic characters and digits
    let filteredValue = inputValue.replace(/[^a-zA-Z0-9]/g, '');

    // Update the input element's value
    inputElement.value = filteredValue;
  }



  allowNumericAllow(inputElement: any, inputValue: any) {
    let numericValue = inputValue.replace(/[^0-9.]/g, '');
    inputElement.value = numericValue;
  }

  // checkInvalidData(formValue: any, data: any) {
  //   if (formValue) {
  //      let result = !data?.some((option: any) => option?.value ?? option?.city ?? option?.locationName ?? option?.categoryName ?? option?.sizeCode?.toLowerCase() ?? option?.numberPlate?.toLowerCase() === formValue);
  //      console.log("return result", result);
  //       return result;
  //     // return !data?.some((option:any) =>  option?.categoryName);
  //   }
  //   return false;
  // }

  checkInvalidData(formValue: any, data: any) {
    if (formValue && Array.isArray(data)) {
      // Check if there's an exact match with any of the option properties
      let result = !data?.some((option: any) =>
        // option?.value === formValue ||
        // option?.city === formValue ||
        // option?.locationName === formValue ||
        // option?.categoryName === formValue ||
        option?.value?.toLowerCase().trim() === formValue?.toLowerCase().trim() ||
        option?.city?.toLowerCase() === formValue?.toLowerCase() ||
        option?.state?.toLowerCase() === formValue?.toLowerCase() ||
        option?.locationName?.toLowerCase() === formValue?.toLowerCase() ||
        option?.categoryName?.toLowerCase() === formValue?.toLowerCase() ||
        option?.sizeCode?.toLowerCase() === formValue?.toLowerCase() ||
        option?.numberPlate?.toLowerCase() === formValue?.toLowerCase() ||
        option?.itemName?.toLowerCase() === formValue?.toLowerCase() ||
        option?.viewValue?.toLowerCase() === formValue?.toLowerCase() ||
        option?.templateName?.toLowerCase() === formValue?.toLowerCase() ||
        option?.vendorName?.toLowerCase() === formValue?.toLowerCase() ||
        option?.title?.toLowerCase() === formValue?.toLowerCase() ||
        option?.cardNumber?.toLowerCase() === formValue?.toLowerCase() ||
        option?.tyreId?.toLowerCase() === formValue?.toLowerCase() ||
        option?.bankName?.toLowerCase() === formValue?.toLowerCase() ||
        option?.name?.toLowerCase() === formValue?.toLowerCase() ||
        option?.bank?.toLowerCase() === formValue?.toLowerCase() ||
        option?.tollplazaName?.toLowerCase() === formValue?.toLowerCase() ||
        // option?.toLowerCase() === formValue?.toLowerCase() ||
        option?.issuingCompany?.toLowerCase() === formValue?.toLowerCase()
      );

      // console.log("return result", result);
      return result; // Returns true if no exact match, false if a match is found
    }
    return false;
  }


  async validateAndRecover(collection: string, query: any, statusField: string, formControl: any, formComponent: any, data: any, existingDialogRef?: MatDialogRef<any>) {
    try {
      console.log("validateAndRecover query", query, statusField)
      console.log("data.xyzz", data)
      const checkForDuplicate = await this.checkDuplication(
        collection,
        '',
        '',
        statusField,
        query
      );

      if (Array.isArray(checkForDuplicate) && checkForDuplicate.length > 0) {
        const documentId = checkForDuplicate[0]?.['id'];

        const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
          width: '350px',
          enterAnimationDuration: '225ms',
          exitAnimationDuration: '225ms',
          data: {
            // title: 'Are you sure?',
            message: `This record already exists in deleted records. Do you want to recover it?`,
            confirmButtonText: 'Yes',
            cancelButtonText: 'No',
          },
        });

        const dialogResult = await dialogRef.afterClosed().toPromise();

        if (dialogResult) {

          if (existingDialogRef) {
            existingDialogRef.close();
          }
          let updateDoc = await this.backendService.updateSpecificKeyDocument(
            // 'vehicleMaster', documentId,
            collection, documentId,
            { 'status': 'Active' },
          );
          const dialogConfig: MatDialogConfig = {
            width: '90vw',
            height: '85vh',
            maxWidth: '85vw',
            maxHeight: '90vh',
            enterAnimationDuration: '225ms',
            exitAnimationDuration: '225ms',
            disableClose: true,
            data: {
              ...data,
              action: 'edit',
              id: documentId,
              canDelete: data?.canDelete,
            }
          };

          this.dialog.open(formComponent, dialogConfig);
        } else {
          formControl.setValue(null);
        }
      }
    } catch (error) {
      console.error("Error during validation and recovery", error);
    }
  }


  async checkDuplication(collectionName: string, key: string, value: string, type: any = null, query: any = null) {
    console.log("checkDuplication query", query, type)
    let fieldExists;
    if (type == 'status') {
      console.log("inside if type == status");

      fieldExists = await this.backendService.checkUniqueKeyWhileCreate(collectionName, key, value, query, 'data');
      if (isObservable(fieldExists)) {
        fieldExists = await firstValueFrom(fieldExists);
        console.log("status fieldExists", fieldExists);
        return fieldExists;
      }
    }
    else {
      fieldExists = await this.backendService.checkUniqueKeyWhileCreate(
        collectionName,
        key,
        value
      );
    }
    console.log("fieldExists", fieldExists);
    if (fieldExists) {
      // this.toasterService.showToasterWithAction(
      //   collectionName + ' Creation Failed: Duplicate ' + key,
      //   'Ok'
      // );
      return fieldExists;
    }
    return []
  }

  // this function will the check the data is already exist or not 
  async checkDuplicationOnCreate(collectionName: string, key: string = '', formControl: any = null, query: any = null) {
    query.push(where('isSampleMode', 'in', [this.backendService.isSampleMode.value.isSampleMode, 'both']));
    console.log("checkDuplicationOnCreate query", query)
    let fieldExists;
    fieldExists = await this.backendService.checkUniqueKeyWhileCreate(collectionName, key, '', query);
    console.log("fieldExists", fieldExists);

    if (fieldExists) {
      this.toasterService.showToasterWithAction(
        collectionName + ': Duplicate ' + key,
        'Ok'
      );
      formControl.setValue(null);
      return fieldExists;
    }
    else {
      return false;
    }
  }

  // this function will check the data exists in the same document or not 
  async checkDuplicationWhileUpdate(collectionName: string, key: string = '', formControl: any = null, query: any = null) {
    query.push(where('isSampleMode', 'in', [this.backendService.isSampleMode.value.isSampleMode, 'both']));
    console.log("checkDuplicationWhileUpdate query", query)

    const fieldExists = await this.backendService.checkUniqueKeyWhileCreate(
      collectionName,
      key,
      '',
      query
    );
    console.log("fieldExists", fieldExists);

    if (fieldExists) {
      this.toasterService.showToasterWithAction(
        collectionName + ' Duplicate ' + key,
        'Ok'
      );
      formControl.setValue(null);
      return false;
    }
    return true
  }

  async checkDuplicationOnUpdate(collectionName: string, key: string, value: string, id: string) {
    console.log("collectionName,key,value,id",
      collectionName, key, value, id);


    const query = [where(documentId(), '!=', id), where(key, '==', value)]
    const fieldExists = await this.backendService.checkUniqueKeyWhileCreate(
      // 'locationMaster',
      // 'locationName',
      // formData.locationName
      collectionName,
      key,
      value,
      query
    );
    console.log("fieldExists", fieldExists);

    if (fieldExists) {

      this.toasterService.showToasterWithAction(
        collectionName + ' Creation Failed: Duplicate ' + key,
        'Ok'
      );

      return false;
    }
    return true
  }


  checkUserAccount() {
    const userId = this.authService.userSubject.getValue()?.uid;
    const accountId = localStorage.getItem('AccountuserID');
    console.log("Logged in user or accountId:", { userId, accountId });
    if (accountId === userId) {
      return true;
    } else {
      return false;
    }
  }


  // checkLastOdomeeterMatch(docOdometer:any,selectedVehicle:string){
  //   console.log("docOdometer",docOdometer);
  //   console.log("selectedVehicle",selectedVehicle);
  //   this.vehicleRegisterService.vehicleMaster$.subscribe(data => {
  //     console.log("this.vehicleList",data);
  //     const matchItemLastOdometer = data.find((item: any) =>
  //       item.id === selectedVehicle
  //     );
  //     return matchItemLastOdometer?.['lastOdometer'] === docOdometer
  //   })
  // }

  // checkLastOdometerMatch(docOdometer: any, selectedVehicle: string): Observable<boolean> {
  //   console.log("selectedVehicle",docOdometer,selectedVehicle);
  //   return this.vehicleRegisterService.vehicleMaster$.pipe(
  //     map((data: any[]) => {
  //       console.log("this.vehicleList", data);
  //       if (data?.length > 0) {
  //         console.log("this.vehicleList", data);
  //         this.matchItemLastOdometer = data.find((item: any) =>
  //           item.id === selectedVehicle
  //         );
  //         return this.matchItemLastOdometer?.['odometerReading'] === docOdometer;
  //       }
  //       return false
  //     })
  //   );
  // }


  checkLastOdometerMatch(docOdometer: any, selectedVehicle: string): Observable<boolean> {
    console.log("selectedVehicle", docOdometer, selectedVehicle);

    return this.vehicleRegisterService.vehicleMaster$.pipe(
      map((data: any[]) => {
        if (!Array.isArray(data) || data.length === 0) {
          console.warn("No vehicle data found or invalid data structure.");
          return false;
        }

        this.matchItemLastOdometer = data.find((item: any) => item.id === selectedVehicle);

        if (!this.matchItemLastOdometer) {
          console.warn("No matching vehicle found for the selected ID.");
          return false;
        }

        const odometerMatch = this.matchItemLastOdometer['odometerReading'] === docOdometer;
        console.log("Odometer match:", odometerMatch);
        return odometerMatch;
      }),
      catchError((error) => {
        console.error("Error processing vehicle data:", error);
        return of(false); // Return a default false value in case of an error
      })
    );
  }



  async deleteAndRecalculate(vehicleId: any, activityObj: any = null) {
    console.log("deleteAndRecalculate", vehicleId);
    // Perform operations in sequence if asynchronous
    await this.recalculateLastOdometer(vehicleId, activityObj); // first from vehicle master done created function
    await this.recalculateTotalTyreRunning(vehicleId, activityObj); // second from Tyre Entry done created function
    await this.updateTyreActivity(vehicleId); // third done created function
    await this.updateOdometerHistory(vehicleId); // fourth
  }

  async updateTyreActivity(vehicleId: any, type: any = null, updatedOdometer: any = null) {
    try {

      if (type == 'edit') {
        const vehicleMaster = await firstValueFrom(this.vehicleRegisterService.getVehicleMasterBYId(vehicleId));
        console.log("vehicleMaster", vehicleMaster);

        const checkDriveAxle = await firstValueFrom(this.vehicleRegisterService.getVehicleTypeMaster(vehicleMaster[0]?.['vehicleTypeMaster']));
        console.log("checkDriveAxle", checkDriveAxle);

        const latestMountedTyres = await this.getLatestMountedTyres(vehicleId);
        if (!latestMountedTyres.length) {
          console.log("No mounted tyres found.");
          return;
        }

        for (const tyre of latestMountedTyres) {
          if (tyre?.treadPosition?.toLowerCase().startsWith('s')) {
            console.log(`Skipping spare tyre: ${tyre.tyreId}`);
            continue;
          }

          const query = [where('tyreId', '==', tyre.tyreId)];
          const tyreHistory = await firstValueFrom(this.backendService.getCollection('vehicleTyreRunningHistory', query));

          if (tyreHistory?.length) {
            const document = tyreHistory[0];


            // Sort the 'activity' array within each document
            const sortedActivities = tyreHistory?.[0]?.['activity'].sort((a: any, b: any) => {
              const dateA = a.timestamp;
              const dateB = b.timestamp;
              return dateB - dateA;
            });

            // Get the latest activity from the sorted array
            let latestActivity = sortedActivities[0];
            console.log("sortedActivities", sortedActivities);
            console.log("latestActivity", latestActivity);


            if (latestActivity) {
              const isDriveAxle = checkDriveAxle?.[0]?.['driverAxle']?.includes(latestActivity['AxlePosition']);

              if (isDriveAxle) {
                latestActivity['driveAxleKMs'] = updatedOdometer;
              } else {
                latestActivity['deadAxleKMs'] = updatedOdometer;
              }
              console.log("document after update the latestActivity", document)
              let data = await this.backendService.updateDocument('vehicleTyreRunningHistory', document?.['id'], document);
              console.log("updateTyreActivity from each tyre from vehicleTyreRunningHistory", data);
            }
          }
        }

        console.log("Document deleted successfully.");

      }
      if (type == 'add') {
        const vehicleMaster = await firstValueFrom(this.vehicleRegisterService.getVehicleMasterBYId(vehicleId));
        console.log("vehicleMaster", vehicleMaster);

        const checkDriveAxle = await firstValueFrom(this.vehicleRegisterService.getVehicleTypeMaster(vehicleMaster[0]?.['vehicleTypeMaster']));
        console.log("checkDriveAxle", checkDriveAxle);

        const latestMountedTyres = await this.getLatestMountedTyres(vehicleId);
        if (!latestMountedTyres.length) {
          console.log("No mounted tyres found.");
          return;
        }

        for (const tyre of latestMountedTyres) {
          if (tyre?.treadPosition?.toLowerCase().startsWith('s')) {
            console.log(`Skipping spare tyre: ${tyre.tyreId}`);
            continue;
          }

          const query = [where('tyreId', '==', tyre.tyreId)];
          const tyreHistory = await firstValueFrom(this.backendService.getCollection('vehicleTyreRunningHistory', query));

          if (tyreHistory?.length) {
            const document = tyreHistory[0];


            // Sort the 'activity' array within each document
            const sortedActivities = tyreHistory?.[0]?.['activity'].sort((a: any, b: any) => {
              const dateA = a.timestamp;
              const dateB = b.timestamp;
              return dateB - dateA;
            });

            // Get the latest activity from the sorted array
            let latestActivity = sortedActivities[0];
            console.log("sortedActivities", sortedActivities);
            console.log("latestActivity", latestActivity);


            if (latestActivity) {
              const isDriveAxle = checkDriveAxle?.[0]?.['driverAxle']?.includes(latestActivity['AxlePosition']);

              if (isDriveAxle) {
                latestActivity['driveAxleKMs'] = latestActivity['driveAxleKMs'] + updatedOdometer;
              } else {
                latestActivity['deadAxleKMs'] = latestActivity['deadAxleKMs'] + updatedOdometer;
              }
              console.log("document after update the latestActivity", document)
              let data = await this.backendService.updateDocument('vehicleTyreRunningHistory', document?.['id'], document);
              console.log("updateTyreActivity from each tyre from vehicleTyreRunningHistory", data);
            }
          }
        }

        console.log("Document Updated successfully.");

      }
      else {
        const latestMountedTyres = await this.getLatestMountedTyres(vehicleId);
        if (!latestMountedTyres.length) {
          console.log("No mounted tyres found.");
          return;
        }

        for (const tyre of latestMountedTyres) {
          if (tyre?.treadPosition?.toLowerCase().startsWith('s')) {
            console.log(`Skipping spare tyre: ${tyre.tyreId}`);
            continue;
          }

          const query = [where('tyreId', '==', tyre.tyreId)];
          const tyreHistory = await firstValueFrom(this.backendService.getCollection('vehicleTyreRunningHistory', query));

          if (tyreHistory?.length) {
            const document = tyreHistory[0];


            // Sort the 'activity' array within each document
            const sortedActivities = tyreHistory?.[0]?.['activity'].sort((a: any, b: any) => {
              const dateA = a.timestamp;
              const dateB = b.timestamp;
              return dateB - dateA;
            });

            // Get the latest activity from the sorted array
            let latestActivity = sortedActivities[0];
            console.log("sortedActivities", sortedActivities);
            console.log("latestActivity", latestActivity);


            if (latestActivity) {
              document['activity'] = document['activity'].filter((activity: any) => activity !== latestActivity);
              console.log("document", document)
              let data = await this.backendService.updateDocument('vehicleTyreRunningHistory', document?.['id'], document);
              console.log("updateTyreActivity remove from each tyre from vehicleTyreRunningHistory", data);
              console.log(`Removed latest activity for tyre: ${tyre.tyreId}`);
            }
          }
        }

        console.log("Document deleted successfully.");
      }
    } catch (error) {
      console.error("Error in deleteTyreActivity:", error);
    }
  }


  async updateOdometerHistory(vehicleId: any, type: any = null, updatedOdometer: any = null) {
    console.log("Deleting odometer history:", vehicleId);
    try {

      if (type == 'edit') {
        const queries = [where("vehicle", "==", vehicleId)];

        let odometerTracking = await firstValueFrom(this.backendService.getCollection('vehicleOdometerTracking', queries));
        let odometerTrackingData = odometerTracking[0];
        if (!odometerTracking.length) {
          console.log("No mounted tyres found.");
          return;
        }

        const activityOdometerData = odometerTrackingData?.['activity'] || [];

        // Reset sorted data
        const sortedActivityOdometerData = [...activityOdometerData].sort((a: any, b: any) => {
          return b.odometerReading - a.odometerReading;  // Sort descending by date
        });

        console.log("activityOdometerData sorted data", sortedActivityOdometerData);


        if (sortedActivityOdometerData?.length) {
          // Get the latest activity from the sorted array
          let latestActivity = sortedActivityOdometerData[0];
          console.log("latestActivity", latestActivity);

          if (latestActivity) {
            latestActivity['odometerReading'] = updatedOdometer;
            console.log("odometerTrackingData", odometerTrackingData)
            let data = await this.backendService.updateDocument('vehicleOdometerTracking', odometerTrackingData?.['id'], odometerTrackingData);
            console.log("data after update", data)
          }

        }
      }
      else {
        const queries = [where("vehicle", "==", vehicleId)];
        let odometerTracking = await firstValueFrom(this.backendService.getCollection('vehicleOdometerTracking', queries));
        let odometerTrackingData = odometerTracking[0];
        if (!odometerTracking.length) {
          console.log("No mounted tyres found.");
          return;
        }

        const activityOdometerData = odometerTrackingData?.['activity'] || [];

        // Reset sorted data
        // const sortedActivityOdometerData = [...activityOdometerData].sort((a: any, b: any) => {
        //   return b.date.toDate() - a.date.toDate(); // Sort descending by date
        // });

        let sortedActivityOdometerData = [...activityOdometerData].sort((a: any, b: any) => {
          return b.odometerReading - a.odometerReading; // Sort descending by odometerReading
        });

        console.log("activityOdometerData sorted data", sortedActivityOdometerData);


        if (sortedActivityOdometerData?.length) {
          // Get the latest activity from the sorted array
          let latestActivity = sortedActivityOdometerData[0];
          console.log("latestActivity", latestActivity);


          if (latestActivity) {
            odometerTrackingData['activity'] = odometerTrackingData['activity'].filter((activity: any) => activity !== latestActivity);
            console.log("document", odometerTrackingData)
            let data = await this.backendService.updateDocument('vehicleOdometerTracking', odometerTrackingData?.['id'], odometerTrackingData);
            console.log("updateOdometerHistory", data)
          }
        }
      }

    } catch (error) {
      console.error("Error in deleteTyreActivity:", error);
    }
  }

  async recalculateLastOdometer(vehicleId: any, activityObj: any, type: any = null, updatedOdometer: any = null) {
    console.log("Recalculating last odometer:", vehicleId, this.matchItemLastOdometer);
    try {
      if (type == 'edit') {
        // let sortedActivityOdometerData: any = await this.geOdmeterHistoryData(vehicleId);
        // console.log("sortedActivityOdometerData", sortedActivityOdometerData);
        // let lastODMData = sortedActivityOdometerData?.[0];
        console.log("update Last Odometer From History vehicleId", vehicleId)
        console.log("updatedOdometer", updatedOdometer)

        let data = await this.backendService.updateSpecificKeyDocument(
          'vehicleMaster', vehicleId,
          { odometerReading: updatedOdometer },
          activityObj
        );

      }
      else if (type == 'delete') {
        // let sortedActivityOdometerData: any = await this.geOdmeterHistoryData(vehicleId);
        // console.log("sortedActivityOdometerData", sortedActivityOdometerData);
        // let lastODMData = sortedActivityOdometerData?.[0];
        let sortedActivityOdometerData: any = await this.geOdmeterHistoryData(vehicleId);
        console.log("sortedActivityOdometerData", sortedActivityOdometerData)
        let secondLastODMData = sortedActivityOdometerData?.[1];
        let secondLastODM = secondLastODMData?.odometerReading ?? 0;
        console.log("secondLastODM", secondLastODM)

        let data = await this.backendService.updateSpecificKeyDocument(
          'vehicleMaster', vehicleId,
          { odometerReading: secondLastODM },
          activityObj
        );

      }
      else {
        const latestMountedTyres = await this.getLatestMountedTyres(vehicleId);
        if (!latestMountedTyres.length) {
          console.log("No mounted tyres found.");
          return;
        }

        let latestActivity: any = null;

        for (const tyre of latestMountedTyres) {
          if (tyre?.treadPosition?.toLowerCase().startsWith('s')) {
            console.log(`Skipping spare tyre: ${tyre.tyreId}`);
            continue;
          }

          const query = [where('tyreId', '==', tyre.tyreId)];
          const tyreHistory = await firstValueFrom(this.backendService.getCollection('vehicleTyreRunningHistory', query));

          if (tyreHistory?.length) {
            const document = tyreHistory[0];

            // Sort the 'activity' array within each document
            const sortedActivities = document?.['activity']?.sort((a: any, b: any) => {
              return b.timestamp - a.timestamp;
            });

            if (sortedActivities?.length) {
              console.log("Sorted activities:", sortedActivities);
              latestActivity = sortedActivities[0];
            }
          }
        }

        if (!latestActivity) {
          console.log("No latest activity found.");
          return;
        }

        console.log("Final latestActivity:", latestActivity);

        let latestOdometerValue = latestActivity.deadAxleKMs > 0 ? latestActivity.deadAxleKMs : latestActivity.driveAxleKMs;
        let updateOdometer = this.matchItemLastOdometer.odometerReading - latestOdometerValue;

        const activityObjData = {
          module: activityObj.module ?? null,
          page: activityObj.page ?? null,
          action: activityObj.action ?? null,
          title: 'odometer reading',
          documentId: vehicleId ?? null,
        };


        console.log("recalculateLastOdometer For Vehicle Master", vehicleId, updateOdometer, activityObjData);


        let data = await this.backendService.updateSpecificKeyDocument(
          'vehicleMaster', vehicleId,
          { odometerReading: updateOdometer },
          activityObjData
        );

      }
    } catch (error) {
      console.error("Error in recalculateLastOdometer:", error);
    }
  }



  async recalculateTotalTyreRunning(vehicleId: any, activityObj: any, type: any = null, updatedOdometer: any = null) {
    try {

      if (type == 'edit') {

        console.log("Recalculating total tyre running:", vehicleId);
        const vehicleMaster = await firstValueFrom(
          this.vehicleRegisterService.getVehicleMasterBYId(vehicleId)
        );

        const [driveAxleConfig, latestMountedTyres] = await Promise.all([
          firstValueFrom(this.vehicleRegisterService.getVehicleTypeMaster(vehicleMaster?.[0]?.['vehicleTypeMaster'])),
          this.getLatestMountedTyres(vehicleId)
        ]);

        console.log("vehicleMaster", vehicleMaster);
        console.log("driveAxleConfig", driveAxleConfig);
        console.log("latestMountedTyres", latestMountedTyres);

        if (!vehicleMaster?.length || !driveAxleConfig?.length) {
          console.warn("Missing vehicle or drive axle configuration data.");
          return;
        }

        if (!latestMountedTyres.length) {
          console.warn("No mounted tyres found.");
          return;
        }

        for (const tyre of latestMountedTyres) {
          if (tyre?.['treadPosition']?.toLowerCase().startsWith('s')) {
            console.log(`Skipping spare tyre: ${tyre?.['tyreId']}`);
            continue;
          }

          const tyreHistory = await firstValueFrom(
            this.backendService.getCollection('vehicleTyreRunningHistory', [where('tyreId', '==', tyre?.['tyreId'])])
          );

          if (!tyreHistory?.length) continue;

          const document = tyreHistory[0];
          const sortedActivities = document?.['activity']?.sort((a: any, b: any) => b.timestamp - a.timestamp);
          const latestActivity = sortedActivities?.[0];

          if (!latestActivity) continue;

          console.log("Latest activity for tyre:", latestActivity);

          const tyreEntry = await firstValueFrom(
            this.backendService.getCollection('tyreEntry', [where(documentId(), '==', tyre?.['tyreId'])])
          );

          const latestActivityForTyre = tyreEntry?.[0] || { totalRunning: 0, DriveAxleKMs: 0, DeadAxleKMs: 0 };
          console.log("Tyre Entry Data From Id:", latestActivityForTyre);

          const isDriveAxle = driveAxleConfig[0]?.['driverAxle']?.includes(tyre?.['axle']);
          const latestOdometerValue = latestActivity.deadAxleKMs > 0 ? latestActivity.deadAxleKMs : latestActivity.driveAxleKMs;
          // const updatedOdometer = this.matchItemLastOdometer.odometerReading - latestOdometerValue;

          latestActivityForTyre['totalRunning'] = latestActivityForTyre['totalRunning'] - latestOdometerValue;

          if (isDriveAxle) {
            latestActivityForTyre['DriveAxleKMs'] -= latestActivity.driveAxleKMs ?? 0;
          } else {
            latestActivityForTyre['DeadAxleKMs'] -= latestActivity.deadAxleKMs ?? 0;
          }

          const dataForUpdate = {
            totalRunning: latestActivityForTyre?.['totalRunning'] ?? 0,
            DriveAxleKMs: latestActivityForTyre?.['DriveAxleKMs'] ?? 0,
            DeadAxleKMs: latestActivityForTyre?.['DeadAxleKMs'] ?? 0,
          };

          const activityObjData = {
            module: activityObj.module ?? null,
            page: activityObj.page ?? null,
            action: activityObj.action ?? null,
            title: 'Tyre Total Running',
            documentId: vehicleId ?? null,
          };

          console.log("Updating tyre entry for:", tyre?.['tyreId'], "with data:", dataForUpdate);

          let data = await this.backendService.updateSpecificKeyDocument(
            'tyreEntry',
            tyre?.['tyreId'],
            dataForUpdate,
            activityObjData
          );
          console.log("recalculateTotalTyreRunning", data)
        }

      }
      else if (type == 'add') {
        console.log("Recalculating total tyre running:", vehicleId);
        const vehicleMaster = await firstValueFrom(
          this.vehicleRegisterService.getVehicleMasterBYId(vehicleId)
        );

        const [driveAxleConfig, latestMountedTyres] = await Promise.all([
          firstValueFrom(this.vehicleRegisterService.getVehicleTypeMaster(vehicleMaster?.[0]?.['vehicleTypeMaster'])),
          this.getLatestMountedTyres(vehicleId)
        ]);

        console.log("vehicleMaster", vehicleMaster);
        console.log("driveAxleConfig", driveAxleConfig);
        console.log("latestMountedTyres", latestMountedTyres);

        if (!vehicleMaster?.length || !driveAxleConfig?.length) {
          console.warn("Missing vehicle or drive axle configuration data.");
          return;
        }

        if (!latestMountedTyres.length) {
          console.warn("No mounted tyres found.");
          return;
        }

        for (const tyre of latestMountedTyres) {
          if (tyre?.['treadPosition']?.toLowerCase().startsWith('s')) {
            console.log(`Skipping spare tyre: ${tyre?.['tyreId']}`);
            continue;
          }

          const tyreEntry = await firstValueFrom(
            this.backendService.getCollection('tyreEntry', [where(documentId(), '==', tyre?.['tyreId'])])
          );

          const latestActivityForTyre = tyreEntry?.[0] || { totalRunning: 0, DriveAxleKMs: 0, DeadAxleKMs: 0 };
          console.log("Tyre Entry Data From Id:", latestActivityForTyre);

          const isDriveAxle = driveAxleConfig[0]?.['driverAxle']?.includes(tyre?.['axle']);
          // const updatedOdometer = this.matchItemLastOdometer.odometerReading - latestOdometerValue;

          latestActivityForTyre['totalRunning'] = latestActivityForTyre['totalRunning'] + updatedOdometer;

          if (isDriveAxle) {
            latestActivityForTyre['DriveAxleKMs'] = latestActivityForTyre['DriveAxleKMs'] + updatedOdometer;
          } else {
            latestActivityForTyre['DeadAxleKMs'] = latestActivityForTyre['DeadAxleKMs'] + updatedOdometer;
          }

          const dataForUpdate = {
            totalRunning: latestActivityForTyre?.['totalRunning'] ?? 0,
            DriveAxleKMs: latestActivityForTyre?.['DriveAxleKMs'] ?? 0,
            DeadAxleKMs: latestActivityForTyre?.['DeadAxleKMs'] ?? 0,
          };

          const activityObjData = {
            module: activityObj.module ?? null,
            page: activityObj.page ?? null,
            action: activityObj.action ?? null,
            title: 'Tyre Total Running',
            documentId: vehicleId ?? null,
          };

          console.log("Updating tyre entry for:", tyre?.['tyreId'], "with data:", dataForUpdate);

          let data = await this.backendService.updateSpecificKeyDocument(
            'tyreEntry',
            tyre?.['tyreId'],
            dataForUpdate,
            activityObjData
          );
          console.log("recalculateTotalTyreRunning", data)
        }

      }
      else {
        console.log("Recalculating total tyre running:", vehicleId);
        const vehicleMaster = await firstValueFrom(
          this.vehicleRegisterService.getVehicleMasterBYId(vehicleId)
        );

        const [driveAxleConfig, latestMountedTyres] = await Promise.all([
          firstValueFrom(this.vehicleRegisterService.getVehicleTypeMaster(vehicleMaster?.[0]?.['vehicleTypeMaster'])),
          this.getLatestMountedTyres(vehicleId)
        ]);

        console.log("vehicleMaster", vehicleMaster);
        console.log("driveAxleConfig", driveAxleConfig);
        console.log("latestMountedTyres", latestMountedTyres);

        if (!vehicleMaster?.length || !driveAxleConfig?.length) {
          console.warn("Missing vehicle or drive axle configuration data.");
          return;
        }

        if (!latestMountedTyres.length) {
          console.warn("No mounted tyres found.");
          return;
        }

        for (const tyre of latestMountedTyres) {
          if (tyre?.['treadPosition']?.toLowerCase().startsWith('s')) {
            console.log(`Skipping spare tyre: ${tyre?.['tyreId']}`);
            continue;
          }

          const tyreHistory = await firstValueFrom(
            this.backendService.getCollection('vehicleTyreRunningHistory', [where('tyreId', '==', tyre?.['tyreId'])])
          );

          if (!tyreHistory?.length) continue;

          const document = tyreHistory[0];
          const sortedActivities = document?.['activity']?.sort((a: any, b: any) => b.timestamp - a.timestamp);
          const latestActivity = sortedActivities?.[0];

          if (!latestActivity) continue;

          console.log("Latest activity for tyre:", latestActivity);

          const tyreEntry = await firstValueFrom(
            this.backendService.getCollection('tyreEntry', [where(documentId(), '==', tyre?.['tyreId'])])
          );

          const latestActivityForTyre = tyreEntry?.[0] || { totalRunning: 0, DriveAxleKMs: 0, DeadAxleKMs: 0 };
          console.log("Tyre Entry Data From Id:", latestActivityForTyre);

          const isDriveAxle = driveAxleConfig[0]?.['driverAxle']?.includes(tyre?.['axle']);
          const latestOdometerValue = latestActivity.deadAxleKMs > 0 ? latestActivity.deadAxleKMs : latestActivity.driveAxleKMs;
          // const updatedOdometer = this.matchItemLastOdometer.odometerReading - latestOdometerValue;

          latestActivityForTyre['totalRunning'] = latestActivityForTyre['totalRunning'] - latestOdometerValue;

          if (isDriveAxle) {
            latestActivityForTyre['DriveAxleKMs'] -= latestActivity.driveAxleKMs ?? 0;
          } else {
            latestActivityForTyre['DeadAxleKMs'] -= latestActivity.deadAxleKMs ?? 0;
          }

          const dataForUpdate = {
            totalRunning: latestActivityForTyre?.['totalRunning'] ?? 0,
            DriveAxleKMs: latestActivityForTyre?.['DriveAxleKMs'] ?? 0,
            DeadAxleKMs: latestActivityForTyre?.['DeadAxleKMs'] ?? 0,
          };

          const activityObjData = {
            module: activityObj.module ?? null,
            page: activityObj.page ?? null,
            action: activityObj.action ?? null,
            title: 'Tyre Total Running',
            documentId: vehicleId ?? null,
          };

          console.log("Updating tyre entry for:", tyre?.['tyreId'], "with data:", dataForUpdate);

          let data = await this.backendService.updateSpecificKeyDocument(
            'tyreEntry',
            tyre?.['tyreId'],
            dataForUpdate,
            activityObjData
          );
          console.log("recalculateTotalTyreRunning", data)
        }

      }

    } catch (error) {
      console.error("Error in recalculateTotalTyreRunning:", error);
    }
  }










  private async getLatestMountedTyres(selectedVehicle: string): Promise<any[]> {
    const tyreData = await firstValueFrom(this.tyreMountUnmountservice.getVehicleAxleConfiguration(selectedVehicle));

    const groupedTyres: any = {};
    tyreData.forEach((tyre) => {
      const key = `${tyre['axle']}_${tyre['treadPosition']}`;
      if (!groupedTyres[key]) {
        groupedTyres[key] = [];
      }
      groupedTyres[key].push(tyre);
    });

    const latestMountedTyres = Object.values(groupedTyres)
      .map((tyres: any) => {
        const mountedTyres = tyres.filter((tyre: any) => tyre.status === "mount");

        if (mountedTyres.length === 0) return null;

        return mountedTyres.reduce((prev: any, current: any) => {
          const prevTime = prev.currentTime.seconds * 1e9 + prev.currentTime.nanoseconds;
          const currTime = current.currentTime.seconds * 1e9 + current.currentTime.nanoseconds;
          return currTime > prevTime ? current : prev;
        });
      })
      .filter(Boolean);

    return latestMountedTyres;
  }



  //===========================================================================================


  async updateAndRecalculate(vehicleId: any, updatedOdometer: number, activityObj: any = null) {
    let lastOdometer = this.matchItemLastOdometer?.['odometerReading'];
    // console.log("updateAndRecalculate", vehicleId);
    // console.log("activityObj", activityObj);
    // console.log("updatedOdometer", updatedOdometer);
    // console.log("lastOdometerReading",lastOdometer);
    let sortedActivityOdometerData: any = await this.geOdmeterHistoryData(vehicleId);
    // console.log("sortedActivityOdometerData",sortedActivityOdometerData);
    let secondLastODMData = sortedActivityOdometerData?.[1];
    let secondLastODM = secondLastODMData?.odometerReading ?? 0;
    if (updatedOdometer < lastOdometer && updatedOdometer > secondLastODM) {
      let updateTyreActivity = updatedOdometer - secondLastODM;
      console.log(`both updatedOdometer ${updatedOdometer} < lastOdometer ${lastOdometer}`, updatedOdometer < lastOdometer);
      console.log(`both updatedOdometer ${updatedOdometer} > secondLastODM ${secondLastODM}`, updatedOdometer > secondLastODM);
      await this.updateOdometerHistory(vehicleId, 'edit', updatedOdometer)
      await this.recalculateLastOdometer(vehicleId, activityObj, 'edit', updatedOdometer);
      await this.updateTyreActivity(vehicleId, 'edit', updateTyreActivity); // third done created function
      await this.recalculateTotalTyreRunning(vehicleId, activityObj, 'edit', updatedOdometer); // fourth from Tyre Entry done created function

    }
    else if (updatedOdometer < lastOdometer && updatedOdometer < secondLastODM) {
      console.log(`updatedOdometer ${updatedOdometer} < lastOdometer ${lastOdometer}`, updatedOdometer < lastOdometer);
      console.log(`updatedOdometer ${updatedOdometer} < secondLastODM ${secondLastODM}`, updatedOdometer < secondLastODM);
      await this.updateOdometerHistory(vehicleId, 'delete', updatedOdometer)
      await this.recalculateLastOdometer(vehicleId, activityObj, 'delete', updatedOdometer);
      await this.recalculateTotalTyreRunning(vehicleId, activityObj, 'edit', updatedOdometer);
      await this.updateTyreActivity(vehicleId, 'delete');
    }
    else if (updatedOdometer > lastOdometer)// updatedOdometer Greater then lastOdometer 
    {
      let updateTyreActivity = updatedOdometer - lastOdometer;
      console.log(`updatedOdometer ${updatedOdometer} > lastOdometer ${lastOdometer}`, updatedOdometer > lastOdometer);
      await this.updateOdometerHistory(vehicleId, 'edit', updatedOdometer)
      await this.recalculateLastOdometer(vehicleId, activityObj, 'edit', updatedOdometer);
      await this.updateTyreActivity(vehicleId, 'add', updateTyreActivity);
      await this.recalculateTotalTyreRunning(vehicleId, activityObj, 'add', updateTyreActivity); // fourth from Tyre Entry done created function

    }
    // Perform operations in sequence if asynchronous
    // await this.recalculateLastOdometerWhileUpdate(vehicleId, activityObj); // first from vehicle master done created function
    // await this.recalculateTotalTyreRunning(vehicleId, activityObj); // second from Tyre Entry done created function
    // await this.updateTyreActivity(vehicleId); // third done created function
    // await this.updateOdometerHistory(vehicleId); // fourth
  }






  async geOdmeterHistoryData(vehicleId: string) {
    const queries = [where("vehicle", "==", vehicleId)];
    let data = await firstValueFrom(this.backendService.getCollection('vehicleOdometerTracking', queries))
    const activityOdometerData = data[0]?.['activity'] || [];

    let sortedActivityOdometerData = [...activityOdometerData].sort((a: any, b: any) => {
      return b.odometerReading - a.odometerReading; // Sort descending by odometerReading
    });
    return sortedActivityOdometerData;
  }








  async updateSpecificKeyDocumentOfVehicle(collectionName:string,id:string,data:any,activityObj:any=null) {
   return await this.backendService
      .updateSpecificKeyDocument(
        collectionName,
        id,
        data,
        activityObj
      )
  }





}
