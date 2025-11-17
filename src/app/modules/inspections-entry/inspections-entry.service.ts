import { Injectable, inject } from '@angular/core';
import {
  collection,
  doc,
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
import { lastValueFrom, map, Observable } from 'rxjs';
import { InspectionsEntry } from '../../shared/interfaces/inspections-entry';
import { BackendService } from 'src/app/shared/services/backend.service';
import { DocAllocationService } from 'src/app/shared/services/doc-allocation.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { VehicleRegisterService } from '../vehicle-register/vehicle-register.service';
import { OdometerService } from 'src/app/shared/services/odometer.service';

@Injectable({
  providedIn: 'root',
})
export class InspectionsEntryService {
  inspectionsEntry$: Observable<DocumentData[]>;
  db: Firestore = inject(Firestore); // inject Cloud Firestore
  functions: Functions = inject(Functions);

  constructor(
    private toasterService: ToasterService,
    private docService: DocAllocationService,
    private backendService: BackendService,
    private odometerService: OdometerService,
    private vehicleService: VehicleRegisterService
  ) {
    this.getAllInspectionsEntry();
  }

  async createInspectionsEntry(formData: InspectionsEntry) {
    console.log('formData', formData);
    this.toasterService.showLoader('Creating...');
    const activityObj: any = {
      module: 'inspections',
      page: 'inspectionEntry',
      action: 'create',
      title: formData.inspectionDate,
    };
    // check if duplicate card number exists
    // const numberExists = formData.inspectionDate ? await this.backendService.checkUniqueKeyWhileCreate(
    //   'inspectionEntry',
    //   'inspectionDate',
    //   formData.inspectionDate
    // ) : null;
    // if (numberExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Invalid Reference Date Failed: Duplicate Reference Date',
    //     'Ok'
    //   );
    //   return false;
    // }
    try {
      console.log('data', formData.inspectionDate);
      const data = await this.docService.docAllocation(
        'inspectionEntry',
        formData.inspectionDate
      );
      console.log('data inspectionDate', data);
      if (data) {
        formData.referenceNumber = data;
        return this.backendService
          .addDocumentNew('inspectionEntry', formData, activityObj)
          .then((documentReference: DocumentReference) => {
            // the documentReference provides access to the newly created document
            console.log('inspectionsEntry success', documentReference);
            this.toasterService.success('Inspection Entry Master Created');
            this.toasterService.success(
              `Inspection Entry Created against ref. no.: ${data}`
            );
            getDoc(documentReference).then(async (docSnapshot: any) => {
              if (docSnapshot.exists()) {
                const dataWithId = {
                  id: docSnapshot.id,
                  ...docSnapshot.data(),
                };
                console.log("documentReference dataWithId", dataWithId);
                let activityObj = {
                  module: 'inspections',
                  page: 'inspectionEntry',
                  collection: 'inspectionEntry',
                  action: 'create',

                };
                dataWithId['vehicleValue'] = dataWithId.vehicle
                dataWithId['date'] = dataWithId.inspectionDate;
                await this.odometerService.updateVehicleMaster(dataWithId, 'create', activityObj);
              }
            });
            // getDoc(documentReference).then(docSnapshot => {
            //   if (docSnapshot.exists()) {
            //     const dataWithId = {
            //       id: docSnapshot.id,
            //       ...docSnapshot.data(),
            //     };
            //     this.updateVehicleMaster(dataWithId, 'create');
            //   }
            // });
            this.toasterService.closeLoader();
            return true;
          })
          .catch(error => {
            console.error('Inspections Entry Master error', error);
            this.toasterService.showToasterWithAction(
              'Inspection Entry Master Failed',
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

  updateVehicleMaster(data: any, action: string) {
    const { formType, vehicleValue, itemList, id } = data;

    const handleOdometerUpdate = (vehicle: any, record: any) => {
      const activityObj = {
        module: 'inspections',
        page: 'inspectionEntry',
        action: 'update',
        title: 'odometer reading',
        documentId: vehicle,
      };

      const obj = {
        vehicle,
        activity: {
          odometerReading: record?.odometerReading,
          module: 'inspections',
          page: 'inspectionEntry',
          collection: 'inspectionEntry',
          action: action,
          date: record?.inspectionsDate,
          ...(id && { documentId: id }),
        },
      };

      this.vehicleService.manageVehicleOdometerTracking(obj);

      return this.backendService
        .updateSpecificKeyDocument(
          'vehicleMaster',
          vehicle,
          { odometerReading: record?.odometerReading },
          activityObj
        )
        .then(result => {
          console.log('updateVehicleMaster success', result);
        })
        .catch(error => {
          console.error('updateVehicleMaster error', error);
        });
    };

    if (formType === 'vehicle') {
      const selectedVehicle = vehicleValue;
      const maxOdometerRecord = itemList.reduce((maxRecord: any, item: any) =>
        item.odometerReading > maxRecord.odometerReading ? item : maxRecord
      );

      handleOdometerUpdate(selectedVehicle, maxOdometerRecord);
    } else {
      const vehicleSet = new Set(itemList.map((item: any) => item.vehicleNo));
      const vehicleList = Array.from(vehicleSet);
      vehicleList.forEach((vehicle: any) => {
        const maxOdometerRecord = itemList.reduce((maxRecord: any, item: any) =>
          item.vehicleNo === vehicle &&
            item.odometerReading > maxRecord.odometerReading
            ? item
            : maxRecord
        );
        handleOdometerUpdate(vehicle, maxOdometerRecord);
      });
    }
  }

  // get getAllInspectionsEntry
  /**
   * Gets the data inspections entries
   * @returns Observable of inspections entry
   * */
  // getAllInspectionsEntry(type?: string) {

  //   if (type === "active") {
  //     const q = [where('status', '==', 'Active')]
  //     this.inspectionsEntry$ =
  //       this.backendService.getCollection('inspectionEntry', q);
  //     return this.inspectionsEntry$;
  //   }
  //   if (type === "both") {
  //     const q = [where('status', 'in', ['Active', 'Inactive'])]
  //     this.inspectionsEntry$ =
  //       this.backendService.getCollection('inspectionEntry', q);
  //     return this.inspectionsEntry$;
  //   }
  //   this.inspectionsEntry$ =
  //     this.backendService.getCollection('inspectionEntry');
  //   return this.inspectionsEntry$;
  // }

  getAllInspectionsEntry(type?: string) {
    let queries: any = [where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)];
    if (type === "Active") {
      queries.push(where("status", "==", "Active"));
    } else if (type === "both") { // Fixing incorrect duplicate condition
      queries.push(where("status", "in", ["Active", "Inactive"]));
    }

    queries.push(orderBy('referenceNumber', 'asc'))

    this.inspectionsEntry$ = this.backendService.getCollection(
      "inspectionEntry",
      queries.length ? queries : undefined
    );
    return this.inspectionsEntry$;
  }


  // get inspectionsEntry
  /**
   * Gets the data for a inspections entry
   * @param id - The id of the inspections entry
   * @returns Observable of inspections entry
   * */
  getInspectionsEntry(id: string) {
    return this.backendService.getDocument('inspectionEntry', id);
  }

  // update inspections entry
  /**
   * Updates an existing inspections entry
   * @param id - The id of inspections entry   to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updateInspectionsEntry(id: string, formData: InspectionsEntry, newactivityObjData?: any,
    currentactivityObjData?: any) {
    console.log('updateInspectionsEntry', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'inspections',
      page: 'inspectionEntry',
      action: 'update',
      title: formData.inspectionDate,
      documentId: id,
    };
    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData

    }
    //check if duplicate inspections entry reference number exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'inspectionsEntry',
    //   'inspectionDate',
    //   formData.inspectionDate,
    //   id
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Inspections Entry Updation Failed: Duplicate Reference Number',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .updateDocumentNew('inspectionEntry', id, formData, activityObj, activityCompareData)
      .then(async (documentReference: DocumentReference) => {
        console.log('inspectionsEntry success');
        this.toasterService.closeLoader();
        this.toasterService.success('Inspection Entry Updated');

        getDoc(documentReference).then(async (docSnapshot: any) => {
          if (docSnapshot.exists()) {
            const dataWithId = {
              id: docSnapshot.id,
              ...docSnapshot.data(),
            };
            console.log("documentReference dataWithId", dataWithId);
            let activityObj = {
              module: 'inspections',
              page: 'inspectionEntry',
              collection: 'inspectionEntry',
              action: 'update',

            };
            dataWithId['vehicleValue'] = dataWithId.vehicle
            dataWithId['date'] = dataWithId.inspectionDate;
            await this.odometerService.updateVehicleMaster(dataWithId, 'update', activityObj);
          }
        });

        // getDoc(documentReference).then(docSnapshot => {
        //   if (docSnapshot.exists()) {
        //     const dataWithId = {
        //       id: docSnapshot.id,
        //       ...docSnapshot.data(),
        //     };
        //     this.updateVehicleMaster(dataWithId, 'update');
        //   }
        // });
        this.toasterService.closeLoader();
        return true;
      })
      .catch(error => {
        console.error('Inspections Entry error', error);
        this.toasterService.showToasterWithAction(
          'Inspections Entry Update Failed',
          'Ok'
        );
        return false;
      });
  }

  //delete inspectionsEntry
  /**
   * Deletes an existing Inspections Entry Master
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  deleteInspectionsEntry(id: string, name: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'inspection',
      page: 'inspectionEntry',
      action: 'delete',
      title: name,
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('inspectionEntry', id, activityObj)
      .then(() => {
        console.log('delete InspectionsEntry success');
        this.toasterService.closeLoader();
        this.toasterService.success('Inspections Entry Deleted');
        return true;
      })
      .catch(error => {
        console.error('delete InspectionsEntry error', error);
        this.toasterService.showToasterWithAction(
          error || 'Inspections Entry Delete Failed',
          'Ok'
        );
        return false;
      });
  }

  async deleteInspectionsEntryWithFlag(id: string, formData: any, isOdometerMatch: any) {
    formData['status'] = 'Delete';
    console.log('delete InspectionsEntry', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'inspection',
      page: 'inspectionEntry',
      action: 'delete',
      title: formData.referenceNumber,
      documentId: id,
    };

    const AID = localStorage.getItem('AID');
    const collectionPath = `accounts/${AID}/inspectionEntry`;
    const docSnapshot = await getDoc(doc(this.db, collectionPath, formData.id));
    if (docSnapshot.exists()) {
      const dataWithId: any = {
        id: docSnapshot.id,
        ...docSnapshot.data(),
      };
      console.log("dataWithId", dataWithId);
      dataWithId['vehicleValue'] = dataWithId.vehicle
      dataWithId['date'] = dataWithId.inspectionDate;

      if (isOdometerMatch) {
        await this.odometerService.updateVehicleMaster(dataWithId, 'delete', activityObj);
      }
    }

    return this.backendService
      .updateDocumentNew('inspectionEntry', id, formData, activityObj)
      .then(() => {
        console.log('inspectionEntry success');
        this.toasterService.closeLoader();
        this.toasterService.success('Inspection Entry Deleted');
        return true;
      })
      .catch(error => {
        console.error('inspectionEntry error', error);
        this.toasterService.showToasterWithAction(
          'Inspection Entry Deleted Failed',
          'Ok'
        );
        return false;
      });
  }


  getFaultAllFaults() {
    return this.backendService.getCollection('faultItems');
  }
}
