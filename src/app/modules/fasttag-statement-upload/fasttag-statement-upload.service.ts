import { Injectable } from '@angular/core';
import { DocumentReference, Timestamp, documentId, where } from '@angular/fire/firestore';
import * as moment from 'moment';
import { firstValueFrom } from 'rxjs';
import { includes } from 'lodash';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { FuelEntryService } from '../fuel-entry/fuel-entry.service';
import { OdometerService } from 'src/app/shared/services/odometer.service';
import { DocAllocationService } from 'src/app/shared/services/doc-allocation.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { FasttagTransactionService } from '../fasttag-transaction/fasttag-transaction.service';

@Injectable({
  providedIn: 'root'
})
export class FasttagStatementUploadService {
  constructor(private backendService: BackendService,
    private toasterService: ToasterService, private fuelEntryService: FuelEntryService, private odometerService: OdometerService, private docService: DocAllocationService, private fasttagTransactionService: FasttagTransactionService) { }


  // get fuel statement data
  async findExistingFastTagStatements(
    keys: { vehicleId: string, transactionDate: any, tollplazacode: string, tollplazaName: string }[]
  ): Promise<any[]> {
    const queries = keys.map(async (k) => {

      const filters = [
        where('vehicleId', '==', k.vehicleId),
        where('tollplazaName', '==', k.tollplazaName),
        where('tollplazacode', '==', k.tollplazacode),
        where('transactionDate', '==', Timestamp.fromDate(new Date(k.transactionDate))),
        where(
          'isSampleMode',
          '==',
          this.backendService.isSampleMode.value.isSampleMode
        ),
      ];

      const observableData = this.backendService.getCollection('fastTagStatement', filters);
      console.log("observableData", observableData);
      const result = await firstValueFrom(observableData);
      console.log("observableData result", result);
      return result || []
    });

    const resultsArray = await Promise.all(queries);
    console.log("resultsArray.flat()", resultsArray.flat());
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
  async uploadFastTagStatement(data: any[], uploadType: string): Promise<boolean> {
    let allSuccess = true;

    // Step 1: Prepare unique keys for duplicate checking
    const uniqueKeys = data.map((row: any) => ({
      vehicleId: row.vehicleId,
      transactionDate: row.transactionDate,
      tollplazaName: row.tollplazaName,
      tollplazacode: row.tollplazacode,
    }));

    console.log("uniqueKeys", uniqueKeys);

    const existingRecords = await this.findExistingFastTagStatements(uniqueKeys);
    console.log("existingRecords", existingRecords);

    // Step 2: Build a set of existing unique keys
    const existingKeySet = new Set(
      existingRecords.map((rec: any) =>
        `${rec.vehicleId}-${rec.tollplazaName}-${rec.tollplazacode}-${new Date((rec.transactionDate as Timestamp).toDate())}`
      )
    );
    console.log("existingKeySet", existingKeySet);

    // Step 3: Collect valid rows to save
    const saveEntries = new Set<string>();
    const validFastTagStatements: any[] = [];

    let totalAmount = 0;
    let totalDueStatement = 0;

    for (const row of data) {
      const fastTagKey = `${row.vehicleId}-${row.tollplazaName}-${row.tollplazacode}-${row.transactionDate}`;
      if (existingKeySet.has(fastTagKey) || saveEntries.has(fastTagKey)) {
        console.log(`Duplicate found, skipping: ${fastTagKey}`);
        continue;
      }

      const importData = { ...row };

      // Only process records without plazaId
      if (!importData?.plazaId) {
        totalAmount += parseFloat(importData.tollAmount || 0);
        totalDueStatement++;

        validFastTagStatements.push(importData);
        saveEntries.add(fastTagKey);
      }
    }

    console.log("validFastTagStatements", validFastTagStatements);

    // Step 4: Stop if nothing valid to upload
    if (validFastTagStatements.length === 0) {
      console.log("No valid FastTag statements to upload.");
      this.toasterService.showToaster(
        'All entries are duplicate'
      );
      return false;
    }

    // Step 5: Generate reference number
    const refNodata = await this.docService.docAllocation('fastTagStatementEntry', new Date());
    console.log('refNodata', refNodata);
    if (!refNodata) return false;

    const fastTagStatementEntry = {
      refNo: refNodata ?? 0,
      uploadDate: new Date(),
      uploadType: uploadType ?? '',
      totalAmount: parseFloat(totalAmount.toFixed(2)),
      totalEntries: totalDueStatement
    };

    const parentActivity = {
      module: 'fastTag',
      page: 'fastTagStatementEntry',
      action: 'create',
      title: `FastTag Statement Entry Ref No: ${fastTagStatementEntry.refNo}`
    };

    // Step 6: Create parent entry
    const parentRef = await this.backendService.addDocumentNew(
      'fastTagStatementEntry',
      fastTagStatementEntry,
      parentActivity
    );

    if (!parentRef?.id) return false;

    const fastTagStatementEntryId = parentRef.id;

    // Step 7: Save all valid statements as children
    const savePromises: Promise<boolean>[] = validFastTagStatements.map(importData => {
      importData.fastTagStatementEntryId = fastTagStatementEntryId;

      const activityObj = {
        module: 'FastTag',
        page: 'fastTagStatement',
        action: 'create',
        title: `FastTag Statement for ${importData.vehicleNo} - ${moment(importData.transactionDate).format('DD/MM/YYYY HH:mm:ss')}`
      };

      return this.bulkImportSave(importData, activityObj, 'fastTagStatement')
        .then(success => {
          if (!success) {
            allSuccess = false;
            const fuelKey = `${importData.vehicleId}-${importData.transactionDate}`;
            saveEntries.delete(fuelKey);
          }
          return success;
        })
        .catch(err => {
          console.error("Save failed:", err);
          allSuccess = false;
          const fuelKey = `${importData.vehicleId}-${importData.transactionDate}`;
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

      const queries = [where('transactionDate', '>=', Timestamp.fromDate(new Date(startDate))),
      where('transactionDate', '<=', Timestamp.fromDate(new Date(endDate))),
      where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode), where('IsVerified', '==', false)

      ];
      data = this.backendService.getCollection(
        'fastTagStatement',
        queries
      );

    }
    else {

      const queries = [where('transactionDate', '>=', Timestamp.fromDate(new Date(startDate))),
      where('transactionDate', '<=', Timestamp.fromDate(new Date(endDate))), where('vehicleId', '==', vehicleId)
        , where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode), where('IsVerified', '==', false)

      ];
      data = this.backendService.getCollection(
        'fastTagStatement',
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
      'fastTagStatement',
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
      'fastTagStatement',
      queries
    );
    return data;

  }

  // get verified fuel statements by fuel statement Entry id
  getVerifiedFastTagStatementById(id: any) {
    let data: any = []

    const queries = [where('fuelStatementEntryId', '==', id),
    where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode), where('IsVerified', '==', true)
    ];
    data = this.backendService.getCollection(
      'fastTagStatement',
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
      'fastTagStatementEntry',
      queries
    );
    return data;


  }



  //get  fuel statements entries
  getFastTagSatementEntries(startDate: any, endDate: any) {
    let data: any = []

    const queries = [where('uploadDate', '>=', Timestamp.fromDate(new Date(startDate))),
    where('uploadDate', '<=', Timestamp.fromDate(new Date(endDate))),
    where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)

    ];
    data = this.backendService.getCollection(
      'fastTagStatementEntry',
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
      page: 'fastTagStatementEntry',
      action: 'delete',
      title: `Fuel Statement Entry Ref No: ${refNo}`,
      documentId: fuelStatementEntryId,
    };

    const childActivityObject = {
      module: 'fuel',
      page: 'fastTagStatement',
      action: 'delete',
    };

    try {
      // Fetch child records for the given fastTagStatementEntry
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

        return this.backendService.deleteDocumentNew('fastTagStatement', c.id, {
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
      const parentDeleted = await this.backendService.deleteDocumentNew('fastTagStatementEntry', fuelStatementEntryId, activityObj)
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
  //         page: 'fastTagStatement',
  //         action: 'delete',
  //         title: `Fuel Statement for ${row.vehicleNo} - ${fuelDate}`,
  //         documentId: row.id,
  //       };

  //       await this.backendService.deleteDocumentNew('fastTagStatement', row.id, activityObj);

  //       // Only track if fuel Statement is  deleted
  //       if (row.fuelStatementEntryId) fuelStatementEntryIdsToCheck.add(row.fuelStatementEntryId);

  //       return true;
  //     } catch (err) {
  //       console.error(`Failed to delete fuel Statement ID ${row.id}`, err);
  //       return false;
  //     }
  //   }));

  //   // Step 2: Check and delete empty fastTagStatementEntry
  //   await Promise.all([...fuelStatementEntryIdsToCheck].map(async (fuelStatementEntryId) => {
  //     try {
  //       const fuelStatementItems :any=[]=  await firstValueFrom(this.getFuelStatementById(fuelStatementEntryId));
  //       const fastTagStatementEntry :any=[]=  await firstValueFrom(this.getFuelSatementEntriesById(fuelStatementEntryId));         
  //       const unVerifiedFuelStatementItems = fuelStatementItems.filter((child: any) => !child.IsVerified);
  //       if (unVerifiedFuelStatementItems.length === 0) {
  //         const fuelStatementEntryActivityObj = {
  //           module: 'fuel',
  //           page: 'fastTagStatementEntry',
  //           action: 'delete',
  //           title: `Fuel Statement Entry Ref No: ${fastTagStatementEntry?.refNo}`,
  //           documentId: fuelStatementEntryId         
  //         };

  //         await this.backendService.deleteDocumentNew('fastTagStatementEntry', fuelStatementEntryId, fuelStatementEntryActivityObj);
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
            page: 'fastTagStatement',
            action: 'delete',
            title: `Fuel Statement for ${row.vehicleNo} - ${fuelDate}`,
            documentId: row.id,
          };
          await this.backendService.deleteDocumentNew('fastTagStatement', row.id, activityObj);

          // Only track if fuel Statement is deleted
          if (row.fuelStatementEntryId) fuelStatementEntryIdsToCheck.add(row.fuelStatementEntryId);

          return true;
        } catch (err) {
          console.error(`Failed to delete fuel Statement ID ${row.id}`, err);
          return false;
        }
      })
    );

    // Step 2: Check, update or delete fastTagStatementEntry for each parent id
    await Promise.all(
      [...fuelStatementEntryIdsToCheck].map(async (fuelStatementEntryId) => {
        try {
          const fuelStatementItems: any[] = await firstValueFrom(this.getFuelStatementById(fuelStatementEntryId));
          const fastTagStatementEntry: any = await firstValueFrom(this.getFuelSatementEntriesById(fuelStatementEntryId));

          const refNo = fastTagStatementEntry ? fastTagStatementEntry[0].refNo : ''
          const unVerifiedFuelStatementItems = fuelStatementItems.filter((child: any) => !child.IsVerified);
          console.log(fastTagStatementEntry, 'fuelSattementEntry');
          if (fuelStatementItems.length === 0) {
            // No child records left, delete parent
            const fuelStatementEntryActivityObj = {
              module: 'fuel',
              page: 'fastTagStatementEntry',
              action: 'delete',
              title: `Fuel Statement Entry Ref No: ${refNo}`,
              documentId: fuelStatementEntryId,
            };
            await this.backendService.deleteDocumentNew('fastTagStatementEntry', fuelStatementEntryId, fuelStatementEntryActivityObj);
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

            await this.backendService.updateSpecificKey('fastTagStatementEntry', fuelStatementEntryId,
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
  async saveFastTagEntries(itemListData: any[], selectedIds: any): Promise<boolean> {
    try {
      console.log("selectedIds", selectedIds)
      await Promise.all(
        itemListData.map(async (item) => {
          console.log("item", item);
          const refId = await this.fasttagTransactionService.createFastTagTransaction(item);
          if (!refId) throw new Error("Transaction failed");
          console.log("item?.id", item?.id);
          await this.updateFastTagStatementVerificationFlag(item?.id, refId);
        })
      );
      console.log("All FastTag entries saved successfully!");
      return true;
    } catch (error) {
      console.error("Error in saveFastTagEntries:", error);
      return false;
    }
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
  async updateFastTagStatementVerificationFlag(id: any, res: any) {
    try {
      let result =  await this.backendService.updateSpecificKey('fastTagStatement', id, { IsVerified: true, fastTagID: res ?? null });
      return result;
    } catch (error) {
      return false;
    }
  }

  // async updateFastTagStatementVerificationFlag(selectedIds: any, res: any) {
  //   let allverifySuccess = true;
  //   const verifyPromises: Promise<boolean>[] = [];

  //   for (const id of selectedIds) {

  //     verifyPromises.push(
  //       this.backendService.updateSpecificKey('fastTagStatement', id, { IsVerified: true, fuelEntryID: res ?? null })
  //         .then(() => {
  //           return true;
  //         }
  //         )
  //         .catch(err => {
  //           ;
  //           allverifySuccess = false
  //           return false;
  //         })
  //     );
  //   }

  //   await Promise.all(verifyPromises);
  //   return allverifySuccess;
  // }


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
