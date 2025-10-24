import { Injectable } from '@angular/core';
import { BackendService } from './backend.service';
import { ToasterService } from './toaster.service';
import { DocumentReference, Timestamp, documentId, where } from '@angular/fire/firestore';
import * as moment from 'moment';
import { firstValueFrom } from 'rxjs';
import { FuelEntryService } from 'src/app/modules/fuel-entry/fuel-entry.service';
import { OdometerService } from './odometer.service';
import { includes } from 'lodash';
import { DocAllocationService } from './doc-allocation.service';

@Injectable({
  providedIn: 'root'
})
export class FuelStatementUploadService {

  constructor(private backendService: BackendService,
    private toasterService: ToasterService, private fuelEntryService: FuelEntryService, private odometerService: OdometerService, private docService: DocAllocationService) { }


  // get fuel statement data
  async findExistingFuelStatements(
    keys: { vehicleId: string, fuelDate: any }[]
  ): Promise<any[]> {
    const queries = keys.map(async (k) => {

      const filters = [
        where('vehicleId', '==', k.vehicleId),
        where('fuelDate', '==', Timestamp.fromDate(new Date(k.fuelDate))),
        where(
          'isSampleMode',
          '==',
          this.backendService.isSampleMode.value.isSampleMode
        ),
      ];

      const observableData = this.backendService.getCollection('fuelStatement', filters);
      console.log("observableData", observableData);
      const result = await firstValueFrom(observableData);
      console.log("observableData result", result);
      return result || []
    });

    const resultsArray = await Promise.all(queries);
    console.log("resultsArray.flat()",resultsArray.flat());
    return resultsArray.flat();
  }



  //get fuel station data
  async findExistingFuelStations(fuelStationName: any): Promise<any[]> {

    const filters = [
      where('vendorName', '==', fuelStationName),
      //  where('vendorService', 'array-contains', 'fuel'),
      where("status", "in", ["Active", "Inactive"]),
      where(
        'isSampleMode',
        '==',
        this.backendService.isSampleMode.value.isSampleMode
      ),
    ];
    const observableData = this.backendService.getCollection('vendorMaster', filters);
    const result = await firstValueFrom(observableData);
    // console.log(result.flat());
    return result.flat();
  }




  // upload fuel statement
  async uploadFuelStatement(data: any, uploadType: any) {
    let allSuccess = true;
    const uniqueKeys = data.map((row: any) => ({ vehicleId: row.vehicleId, fuelDate: row.fuelDate }));
    console.log("uniqueKeys", uniqueKeys)
    const existingRecords = await this.findExistingFuelStatements(uniqueKeys);
    console.log("existingRecords", existingRecords)
    const existingKeySet = new Set(
      existingRecords.map((rec: any) =>
        `${rec.vehicleId}-${(new Date((rec.fuelDate as Timestamp).toDate()))}`
      )
    );
    console.log("existingKeySet", existingKeySet)

    const saveEntries = new Set<string>();
    const fuelStationEntries = new Map<string, any>();
    const validFuelStatements: any[] = [];

    let totalAmount = 0;
    let totalQty = 0;
    let totalRate = 0;
    let totalDueStatement = 0;

    for (const row of data) {
      const fuelKey = `${row.vehicleId}-${row.fuelDate}`;
      if (existingKeySet.has(fuelKey) || saveEntries.has(fuelKey)) {
        console.log(`Duplicate found, skipping: ${fuelKey}`);
        continue;
      }

      const importData = { ...row };

      if (!importData.fuelStationId) {
        const fuelStationName = importData.fuelStationName?.toString().trim().toUpperCase();
        if (!fuelStationName) continue;

        let fuelStation = fuelStationEntries.get(fuelStationName);
        if (!fuelStation) {
          const [existingFuelStation] = await this.findExistingFuelStations(fuelStationName);
          if (existingFuelStation) {
            fuelStation = existingFuelStation;
            if (fuelStation.status !== 'Active') continue;

            if (!existingFuelStation?.vendorService.includes('fuel')) {
              let service = [...(existingFuelStation.vendorService || []), 'fuel'];
              await this.backendService.updateSpecificKey('vendorMaster', fuelStation.id, { vendorService: service });
            }
          } else {
            let vendorMasterData: any = {
              status: 'Active',
              vendorName: fuelStationName,
              vendorService: ['fuel'],
              city: "Mumbai",
              state: 'Maharashtra',
              contactPerson: null,
              primaryEmailId: null,
              alternateEmailId: null,
              address: null,
              pincode: null,
              permanentAddress: null,
              primaryContactNumber: null,
              alternateContactNumber: null,
              website: null,
              gstNumber: null,
              panNumber: null
            };

            const activityObj = {
              module: 'master',
              page: 'vendorMaster',
              action: 'create',
              title: vendorMasterData.vendorName
            };

            const createPetrolPump = await this.addVendorMaster(vendorMasterData, activityObj, 'vendorMaster');
            if (!createPetrolPump) continue;

            fuelStation = { ...vendorMasterData, id: createPetrolPump.id };
          }

          fuelStationEntries.set(fuelStationName, fuelStation);
        }

        importData.fuelStationId = fuelStation.id;
      }

      delete importData.fuelStationName;

      // Accumulate totals
      totalAmount += parseFloat(importData.fuelAmount || 0);
      totalQty += parseFloat(importData.fuelQty || 0);
      totalRate += parseFloat(importData.fuelRate || 0);
      totalDueStatement++;

      validFuelStatements.push(importData);
      saveEntries.add(fuelKey);
    }

    console.log("validFuelStatements",validFuelStatements)

    if (validFuelStatements.length === 0) return false;
    let refNo: any = 0;
    // Create parent fuelStatementEntry
    const refNodata = await this.docService.docAllocation(
      'fuelStatementEntry',
      new Date()
    );
    console.log('refNodata', refNodata);
    if (!refNodata) return false;

    const fuelStatementEntry = {
      refNo: refNodata ?? 0,
      uploadDate: new Date(),
      uploadType: uploadType ?? '',
      totalAmount: parseFloat(totalAmount.toFixed(2)),
      totalQty: parseFloat(totalQty.toFixed(2)),
      totalRate: parseFloat((totalRate).toFixed(2)),
      totalEntries: totalDueStatement
    };

    const parentActivity = {
      module: 'fuel',
      page: 'fuelStatementEntry',
      action: 'create',
      title: `Fuel Statement Entry Ref No: ${fuelStatementEntry.refNo}`
    };

    const parentRef = await this.backendService.addDocumentNew('fuelStatementEntry', fuelStatementEntry, parentActivity);
    if (!parentRef?.id) return false;

    const fuelStatementEntryId = parentRef.id;

    // Save children with reference to parent
    const savePromises: Promise<boolean>[] = validFuelStatements.map(importData => {
      importData.fuelStatementEntryId = fuelStatementEntryId;

      const activityObj = {
        module: 'fuel',
        page: 'fuelStatement',
        action: 'create',
        title: 'Fuel Statement for ' + `${importData.vehicleNo} - ${moment(importData.fuelDate).format('DD/MM/YYYY HH:mm:ss')}`
      };

      return this.bulkImportSave(importData, activityObj, 'fuelStatement')
        .then(success => {
          if (!success) {
            allSuccess = false;
            const fuelKey = `${importData.vehicleId}-${importData.fuelDate}`;
            saveEntries.delete(fuelKey);
          }
          return success;
        })
        .catch(err => {
          console.error("Save failed:", err);
          allSuccess = false;
          const fuelKey = `${importData.vehicleId}-${importData.fuelDate}`;
          saveEntries.delete(fuelKey);
          return false;
        });
    });

    await Promise.all(savePromises);
    return allSuccess;
  }



  // save bulk records
  async bulkImportSave(formData: any, activityObj: any, collectionName: string) {
    // console.log('ImportData', formData); 

    return this.backendService
      .addDocumentNew(collectionName, formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // console.log('Data Import Success', documentReference);        
        return true;
      })
      .catch(error => {
        console.error('Error while importing data error', error);
        this.toasterService.showToasterWithAction(
          'Data Import Failed',
          'Ok'
        );
        return false;
      });
  }



  convertToTimestamp(dateInput: string | Date): Timestamp {
    let parsedDate: Date;

    if (typeof dateInput === 'string') {
      // Try to parse "dd/mm/yyyy"
      if (dateInput.includes('/')) {
        const [day, month, year] = dateInput.split('/');
        parsedDate = new Date(`${year}-${month}-${day}`);
      } else {
        // Try parsing it as a full date string
        parsedDate = new Date(dateInput);
      }
    } else if (dateInput instanceof Date) {
      parsedDate = dateInput;
    } else {
      throw new Error('Invalid date format');
    }

    if (isNaN(parsedDate.getTime())) {
      throw new Error('Invalid date value');
    }

    return Timestamp.fromDate(parsedDate);
  }


  //pending for verification fuel statements

  getPendingForVerificationEntries(startDate: any, endDate: any, vehicleId: any) {
    let data: any = []
    if (vehicleId === 0 || vehicleId === '') {

      const queries = [where('fuelDate', '>=', Timestamp.fromDate(new Date(startDate))),
      where('fuelDate', '<=', Timestamp.fromDate(new Date(endDate))),
      where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode), where('IsVerified', '==', false)

      ];
      data = this.backendService.getCollection(
        'fuelStatement',
        queries
      );

    }
    else {

      const queries = [where('fuelDate', '>=', Timestamp.fromDate(new Date(startDate))),
      where('fuelDate', '<=', Timestamp.fromDate(new Date(endDate))), where('vehicleId', '==', vehicleId)
        , where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode), where('IsVerified', '==', false)

      ];
      data = this.backendService.getCollection(
        'fuelStatement',
        queries
      );


    }
    return data;

  }


  //get verified fuel statements as per date range
  getVerifiedFuelStatementAsPerDateRange(startDate: any, endDate: any) {
    let data: any = []

    const queries = [where('fuelDate', '>=', Timestamp.fromDate(new Date(startDate))),
    where('fuelDate', '<=', Timestamp.fromDate(new Date(endDate))),
    where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode), where('IsVerified', '==', true)

    ];
    data = this.backendService.getCollection(
      'fuelStatement',
      queries
    );
    return data;

  }

  // get all fuel statements by fuel statement entry id
  getFuelStatementById(id: any) {
    let data: any = []

    const queries = [where('fuelStatementEntryId', '==', id),
    where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)
    ];
    data = this.backendService.getCollection(
      'fuelStatement',
      queries
    );
    return data;

  }

  // get verified fuel statements by fuel statement Entry id
  getVerifiedFuelStatementById(id: any) {
    let data: any = []

    const queries = [where('fuelStatementEntryId', '==', id),
    where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode), where('IsVerified', '==', true)
    ];
    data = this.backendService.getCollection(
      'fuelStatement',
      queries
    );
    return data;

  }

  // get fuel statement entry by id
  getFuelSatementEntriesById(Id: any) {
    let data: any = []

    const queries = [where(documentId(), '==', Id),
    where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)

    ];
    data = this.backendService.getCollection(
      'fuelStatementEntry',
      queries
    );
    return data;


  }



  //get  fuel statements entries
  getFuelSatementEntries(startDate: any, endDate: any) {
    let data: any = []

    const queries = [where('uploadDate', '>=', Timestamp.fromDate(new Date(startDate))),
    where('uploadDate', '<=', Timestamp.fromDate(new Date(endDate))),
    where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)

    ];
    data = this.backendService.getCollection(
      'fuelStatementEntry',
      queries
    );
    return data;


  }




  //delete item itemid  //if item last item then delete entry check if verified exist or not
  //delete entry   // check if verified exist or not if exist then dont allow




  // delete fuel statement entry 

  async deleteFuelStatementEntry(refNo: any, fuelStatementEntryId: any) {
    this.toasterService.showLoader('Deleting...');

    const activityObj = {
      module: 'fuel',
      page: 'fuelStatementEntry',
      action: 'delete',
      title: `Fuel Statement Entry Ref No: ${refNo}`,
      documentId: fuelStatementEntryId,
    };

    const childActivityObject = {
      module: 'fuel',
      page: 'fuelStatement',
      action: 'delete',
    };

    try {
      // Fetch child records for the given fuelStatementEntry
      const children: any[] = await firstValueFrom(this.getFuelStatementById(fuelStatementEntryId));

      // Check if any child record is verified
      if (children.some((c: any) => c.IsVerified === true)) {
        this.toasterService.closeLoader();
        this.toasterService.showToasterWithAction('Some records are already verified. Deletion aborted.', 'OK');
        return false;
      }

      // Delete all child fuel statements
      const childResults = await Promise.all(children.map((c: any) => {
        const newDate = new Date((c.fuelDate as Timestamp).toDate());
        const fuelDate = moment(newDate).format('DD/MM/YYYY HH:mm:ss');

        return this.backendService.deleteDocumentNew('fuelStatement', c.id, {
          ...childActivityObject,
          title: `Fuel Statement for ${c.vehicleNo} - ${fuelDate}`,
          documentId: c.id,
        }).then(() => true).catch(() => false);
      }));

      console.log(childResults);

      if (!childResults.every(r => r)) {
        this.toasterService.closeLoader();
        this.toasterService.showToasterWithAction('Failed to delete some fuel Statement records.', 'OK');
        return false;
      }

      // Delete the parent fuel statement entry
      const parentDeleted = await this.backendService.deleteDocumentNew('fuelStatementEntry', fuelStatementEntryId, activityObj)
        .then(() => true)
        .catch(() => false);

      this.toasterService.closeLoader();

      if (parentDeleted) {
        this.toasterService.success(`Fuel Statement Entry ${refNo} deleted successfully`);
      } else {
        this.toasterService.showToasterWithAction('Failed to delete entry.', 'OK');
      }

      return parentDeleted;

    } catch (err) {
      this.toasterService.closeLoader();
      this.toasterService.showToasterWithAction('Error during deletion.', 'OK');
      return false;
    }
  }




  // delete fuel statement items pending for verification
  // async deletePendingVerificatioFuelStatements(formData: any[]) {
  //   this.toasterService.showLoader('Deleting...');

  //   const fuelStatementEntryIdsToCheck = new Set<string>();

  //   // Step 1: Delete unverified children in parallel
  //   const deleteResults = await Promise.all(formData.map(async (row) => {
  //     if (row.IsVerified) return true; // Skip verified

  //     try {
  //       const fuelDate = moment(new Date((row.fuelDate as Timestamp).toDate())).format('DD/MM/YYYY HH:mm:ss');
  //       const activityObj = {
  //         module: 'fuel',
  //         page: 'fuelStatement',
  //         action: 'delete',
  //         title: `Fuel Statement for ${row.vehicleNo} - ${fuelDate}`,
  //         documentId: row.id,
  //       };

  //       await this.backendService.deleteDocumentNew('fuelStatement', row.id, activityObj);

  //       // Only track if fuel Statement is  deleted
  //       if (row.fuelStatementEntryId) fuelStatementEntryIdsToCheck.add(row.fuelStatementEntryId);

  //       return true;
  //     } catch (err) {
  //       console.error(`Failed to delete fuel Statement ID ${row.id}`, err);
  //       return false;
  //     }
  //   }));

  //   // Step 2: Check and delete empty fuelStatementEntry
  //   await Promise.all([...fuelStatementEntryIdsToCheck].map(async (fuelStatementEntryId) => {
  //     try {
  //       const fuelStatementItems :any=[]=  await firstValueFrom(this.getFuelStatementById(fuelStatementEntryId));
  //       const fuelStatementEntry :any=[]=  await firstValueFrom(this.getFuelSatementEntriesById(fuelStatementEntryId));         
  //       const unVerifiedFuelStatementItems = fuelStatementItems.filter((child: any) => !child.IsVerified);
  //       if (unVerifiedFuelStatementItems.length === 0) {
  //         const fuelStatementEntryActivityObj = {
  //           module: 'fuel',
  //           page: 'fuelStatementEntry',
  //           action: 'delete',
  //           title: `Fuel Statement Entry Ref No: ${fuelStatementEntry?.refNo}`,
  //           documentId: fuelStatementEntryId         
  //         };

  //         await this.backendService.deleteDocumentNew('fuelStatementEntry', fuelStatementEntryId, fuelStatementEntryActivityObj);
  //       }
  //     } catch (err) {
  //       console.error(`Failed to delete fuel statement entry: ${fuelStatementEntryId}`, err);
  //     }
  //   }));

  //   this.toasterService.closeLoader();

  //   const allSuccess = deleteResults.every(r => r === true);
  //   allSuccess
  //     ? this.toasterService.success('All fuel statements deleted successfully')
  //     : this.toasterService.showToasterWithAction('Some deletions failed', 'OK');

  //   return allSuccess;
  // }

  async deletePendingVerificatioFuelStatements(formData: any[]) {
    this.toasterService.showLoader('Deleting...');
    const fuelStatementEntryIdsToCheck = new Set<string>();

    // Step 1: Delete unverified children in parallel
    const deleteResults = await Promise.all(
      formData.map(async (row) => {
        if (row.IsVerified) return true; // Skip verified

        try {
          const fuelDate = moment(new Date((row.fuelDate as Timestamp).toDate())).format('DD/MM/YYYY HH:mm:ss');
          const activityObj = {
            module: 'fuel',
            page: 'fuelStatement',
            action: 'delete',
            title: `Fuel Statement for ${row.vehicleNo} - ${fuelDate}`,
            documentId: row.id,
          };
          await this.backendService.deleteDocumentNew('fuelStatement', row.id, activityObj);

          // Only track if fuel Statement is deleted
          if (row.fuelStatementEntryId) fuelStatementEntryIdsToCheck.add(row.fuelStatementEntryId);

          return true;
        } catch (err) {
          console.error(`Failed to delete fuel Statement ID ${row.id}`, err);
          return false;
        }
      })
    );

    // Step 2: Check, update or delete fuelStatementEntry for each parent id
    await Promise.all(
      [...fuelStatementEntryIdsToCheck].map(async (fuelStatementEntryId) => {
        try {
          const fuelStatementItems: any[] = await firstValueFrom(this.getFuelStatementById(fuelStatementEntryId));
          const fuelStatementEntry: any = await firstValueFrom(this.getFuelSatementEntriesById(fuelStatementEntryId));

          const refNo = fuelStatementEntry ? fuelStatementEntry[0].refNo : ''
          const unVerifiedFuelStatementItems = fuelStatementItems.filter((child: any) => !child.IsVerified);
          console.log(fuelStatementEntry, 'fuelSattementEntry');
          if (fuelStatementItems.length === 0) {
            // No child records left, delete parent
            const fuelStatementEntryActivityObj = {
              module: 'fuel',
              page: 'fuelStatementEntry',
              action: 'delete',
              title: `Fuel Statement Entry Ref No: ${refNo}`,
              documentId: fuelStatementEntryId,
            };
            await this.backendService.deleteDocumentNew('fuelStatementEntry', fuelStatementEntryId, fuelStatementEntryActivityObj);
          } else {
            // There are still child records - update totals in parent

            // Calculate sums for qty, rate, amount
            const totalQty = fuelStatementItems.reduce((sum, item) => sum + parseFloat(item.fuelQty || 0), 0);
            const totalRate = fuelStatementItems.reduce((sum, item) => sum + parseFloat(item.fuelRate || 0), 0);
            const totalAmount = fuelStatementItems.reduce((sum, item) => sum + parseFloat(item.fuelAmount || 0), 0);
            const totalEntries = fuelStatementItems.length;

            // Create update object
            const updateObj = {
              totalEntries,
              totalQty,
              totalRate,
              totalAmount,
            };

            await this.backendService.updateSpecificKey('fuelStatementEntry', fuelStatementEntryId,
              { totalAmount: totalAmount, totalEntries: totalEntries, totalQty: totalQty, totalRate: totalRate });
          }
        } catch (err) {
          console.error(`Failed to delete or update fuel statement entry: ${fuelStatementEntryId}`, err);
        }
      })
    );

    this.toasterService.closeLoader();

    const allSuccess = deleteResults.every((r) => r === true);
    allSuccess
      ? this.toasterService.success('All fuel statements deleted successfully')
      : this.toasterService.showToasterWithAction('Some deletions failed', 'OK');

    return allSuccess;
  }



  //get last odometer reading
  async getLastOdometerReading(vehicleId: any) {
    if (vehicleId) {
      const queries = [where("vehicle", "==", vehicleId)];
      const observableData = this.backendService.getCollection('vehicleOdometerTracking', queries);
      const result = await firstValueFrom(observableData);
      const activityOdometerData = result[0]?.['activity'] || [];
      const odometerActivity = [...activityOdometerData].sort((a: any, b: any) => {
        return b.odometerReading - a.odometerReading; // Sort descending by date
      });
      return odometerActivity[1] ?? 0;

    }
  }




  // update verified fuel statements and create fuel entry
  async savefuelEntries(data: any, selectedIds: any) {
    let allSuccess = true;
    const savePromises: Promise<boolean>[] = [];
    let increment = 1;

    // Get last odometer reading
    const lastOdoRow = await this.getLastOdometerReading(data.vehicleValue);
    let lastOdometer = lastOdoRow ? parseFloat(lastOdoRow.odometerReading) : 0;

    if (data.itemList) {
      for (const item of data.itemList) {
        const date = new Date((item.fuelDate as Timestamp).toDate());
        let odo = parseFloat(item.odometerReading) || 0;

        // If odometer not passed, suggest one
        if (!odo) odo = lastOdometer + increment;

        // Check odometer
        const result = await this.odometerService.checkOdoMeterValue(odo, date, data.vehicleValue, lastOdometer, false);

        if (result === true) {
          item.odometerReading = odo;
          lastOdometer = odo;
        } else {
          // Get a valid odometer based on error message
          const corrected = this.getValidOdometerFromMessage(result, lastOdometer, increment);
          item.odometerReading = corrected;
          lastOdometer = corrected;
        }

        increment++;
      }
    }


    // --- save fuel entry 
    savePromises.push(
      this.fuelEntryService.createfuelEntry(data)
        .then((res) => {
          if (res) {
            console.log('fuel Entry update output ', res);
            this.updateFuelStatementVerificationFlag(selectedIds, res)
          }
          return res ? true : false;
        }
        )
        .catch(err => {
          return false;
        })
    );


    await Promise.all(savePromises);
    return allSuccess;
  }


  // get valid odometer value as per message
  private getValidOdometerFromMessage(message: string, last: number, inc: number): number {
    const msg = message.toLowerCase();

    if (msg.includes("greater than")) {
      const val = parseFloat(msg.match(/greater than (\d+(\.\d+)?)/)?.[1] || "0");
      return val + inc;
    }

    if (msg.includes("less than")) {
      const val = parseFloat(msg.match(/less than (\d+(\.\d+)?)/)?.[1] || "0");
      return val - inc;
    }

    if (msg.includes("between")) {
      const match = msg.match(/between (\d+(\.\d+)?) to (\d+(\.\d+)?)/);
      if (match) {
        const min = parseFloat(match[1]);
        const max = parseFloat(match[3]);
        return min + inc < max ? min + inc : max - 1;
      }
    }

    return last + inc; // fallback
  }



  //update IsVerified=true verification flag on fuel stament verification
  async updateFuelStatementVerificationFlag(selectedIds: any, res: any) {
    let allverifySuccess = true;
    const verifyPromises: Promise<boolean>[] = [];

    for (const id of selectedIds) {

      verifyPromises.push(
        this.backendService.updateSpecificKey('fuelStatement', id, { IsVerified: true, fuelEntryID: res ?? null })
          .then(() => {
            return true;
          }
          )
          .catch(err => {
            ;
            allverifySuccess = false
            return false;
          })
      );
    }

    await Promise.all(verifyPromises);
    return allverifySuccess;
  }


  // add vendor master if not exist in excel
  async addVendorMaster(formData: any, activityObj: any, collectionName: string) {
    //console.log('ImportData', formData); 
    // activityObj

    return this.backendService
      .addDocumentNew(collectionName, formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // console.log('Data Import Success', documentReference);        
        return documentReference;
      })
      .catch(error => {
        console.error('Error while importing data error', error);
        this.toasterService.showToasterWithAction(
          'Data Import Failed',
          'Ok'
        );
        return null;
      });
  }









}
