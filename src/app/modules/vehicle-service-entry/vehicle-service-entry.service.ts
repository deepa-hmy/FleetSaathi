import { Injectable, inject } from '@angular/core';
import {
  DocumentData,
  Firestore,
  DocumentReference,
  getDoc,
  where,
  orderBy,
  doc,
} from '@angular/fire/firestore';
import { Functions } from '@angular/fire/functions';
import { AnyAaaaRecord } from 'dns';
import { BehaviorSubject, Observable } from 'rxjs';
import { MaintenanceScheduleList } from 'src/app/shared/interfaces/maintenance-schedule';
import { VehicleServiceEntry } from 'src/app/shared/interfaces/vehicle-service-entry';
import { BackendService } from 'src/app/shared/services/backend.service';
import { DocAllocationService } from 'src/app/shared/services/doc-allocation.service';
import { OdometerService } from 'src/app/shared/services/odometer.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class VehicleServiceEntryService {
  data: any[] = [];
  vehicleServiceEntry$: Observable<DocumentData[]>;
  db: Firestore = inject(Firestore); // inject Cloud Firestore
  functions: Functions = inject(Functions);
  constructor(
    private backendService: BackendService,
    public toasterService: ToasterService,
    private odometerService: OdometerService,
    private docService: DocAllocationService,
  ) {
    this.getAllVehicleServiceEntry();
  }

  private changedData = new BehaviorSubject(this.data);
  dataChange = this.changedData.asObservable();

  changeServiceData(value: any) {
    console.log('value to be updated', value);
    if (value !== null) this.changedData.next(value);
  }

  getMaintenanceEntryByVehicleId(vehicleId: any) {
    const queries = [where('selectedVehicle', '==', vehicleId)];
    return this.backendService.getDocumentsWithQuery(
      'maintenanceServiceEntry',
      queries
    );
  }

  // get vehicleIssueEntry
  /**
   * Gets the data for Report Issue Entry
   * @returns Observable of Report Issue Entry
   * */
  // getAllVehicleServiceEntry() {
  //   this.vehicleServiceEntry$ = this.backendService.getCollection(
  //     'maintenanceServiceEntry'
  //   );
  //   return this.vehicleServiceEntry$;
  // }

  getAllVehicleServiceEntry() {
    let queries = [
      where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"]), orderBy('refId', 'desc')
    ];

    // if (type) {
    //   if (type === "Active") {
    //     queries.push(where("status", "==", "Active"));
    //   } else if (type === "both") {
    //     queries.push(where("status", "in", ["Active", "Inactive"]));
    //   }
    // }

    return (this.vehicleServiceEntry$ = this.backendService.getCollection("maintenanceServiceEntry", queries));
  }


  // get vehicleServiceEntry
  /**
   * Gets the data for a report issue entry
   * @param id - The id of the report issue entry
   * @returns Observable of report issue entry
   * */
  getVehicleServiceEntry(id: string) {
    return this.backendService.getDocument('maintenanceServiceEntry', id);
  }


  getVehicles() {
    // return this.backendService.getCollection<VehicleMaster>('vehicleMaster');
    return this.backendService.getAllVehicleMasterOfLoggedInUser();
  }

  getAllMaintenanceSchedule() {
    const queries = [where('status', '==', 'Active'), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
    return this.backendService.getCollection('maintenanceSchedule', queries);
  }

  async createVehicleServiceEntry(formData: any) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'maintenance',
      page: 'maintenanceServiceEntry',
      action: 'create',
      title: formData.selectedVehicle,
    };
    console.log("formData", formData);
    const data = await this.docService.docAllocation(
      'MaintenanceEntry',
      formData.refDate
    );
    console.log('data', data);
    if (data) {
      formData.refId = formData.refId || data;

      // working for service list part data list   For --{{SID}}

      // if (formData?.serviceList?.length > 0) {
      //   for (let i = 0; i < formData.serviceList.length; i++) {
      //     formData.serviceList[i].partDetails = await this.checkAvailableStock(formData.serviceList[i]);
      //   }
      // }
      // console.log("formData.serviceList[i].partDetails", formData.serviceList);
      // console.log("after formData.serviceList[i].partDetails", formData);

      return this.backendService
        .addDocumentNew('maintenanceServiceEntry', formData, activityObj)
        .then((documentReference: DocumentReference) => {
          // the documentReference provides access to the newly created document
          console.log('maintenanceServiceEntry success', documentReference.id);

          formData?.serviceList?.forEach((element: any) => {
            element?.partDetails?.forEach(async (item: any) => {
              if (item.type === 'Issued') {
                let updateData = {
                  'stockIssueId': documentReference.id
                }
                await this.backendService.updateSpecificKeyDocument('stockOutwardEntry', item.soeRefId, updateData);
              }
            })
          })

          getDoc(documentReference).then((docSnapshot: any) => {
            if (docSnapshot.exists()) {
              const dataWithId = {
                id: docSnapshot.id,
                ...docSnapshot.data(),
              };
              console.log("documentReference dataWithId", dataWithId);
              let activityObj = {
                module: 'maintenance',
                page: 'maintenanceServiceEntry',
                collection: 'maintenanceServiceEntry',
                action: 'create',

              };
              dataWithId['vehicleValue'] = dataWithId.selectedVehicle
              dataWithId['date'] = dataWithId.serviceDate;
              this.odometerService.updateVehicleMaster(dataWithId, 'create', activityObj);
              // this.updateVehicleIssueEntry(dataWithId);
            }
          });

          this.toasterService.closeLoader();
          this.toasterService.success('Service Entry Created');
          return true;
        })
        .catch(error => {
          console.error('maintenanceServiceEntry error', error);
          this.toasterService.showToasterWithAction(
            'Service Entry Creation Failed',
            'Ok'
          );
          return false;
        });
    }
    else {
      this.toasterService.showToasterWithAction(
        'No documents found for the specified page',
        'Ok'
      );
      return false;
    }
  }

  // check Available Stock  Data Sid
  async checkAvailableStock(data: any) {
    try {
      console.log("checkAvailableStock", data);

      const subCollectionPath = `availableStock/${data.warehouse}/stockItems`;
      for (let i = 0; i < data.partDetails.length; i++) {
        const part = data.parts[i];
        console.log("checkAvailableStock part", part);
        if (!part?.make && !part?.model && !part?.part) {
          continue;
        }
        const q = [
          where('make', '==', part?.make ?? null),
          where('model', '==', part?.model ?? null),
          where('part', '==', part?.part ?? null),
        ];
        const documents: any = await this.backendService.getDocumentsWithQuery(
          subCollectionPath,
          q
        );
        console.log('documents', documents);
        if (documents && documents.length) {
          const docId = documents[0].id;
          part.sid = docId;
        } else {
          const activityObj = {
            module: 'maintenance',
            page: 'maintenanceServiceEntry',
            action: 'create',
            title: 'Available Stock Entry',
          };
          const docRef: any = await this.backendService.addDocumentNew(
            subCollectionPath,
            {
              make: part?.make ?? null,
              model: part?.model ?? null,
              part: part?.part,
              totalReceiveQty: 0,
              totalIssueQty: 0,
              availableQty: 0,
            },
            activityObj
          );
          part.sid = docRef.id || docRef._key.path.segments[1];
        }
        if (part?.part) {
          part['partId'] = part.part;
        }
        if (part?.make) {
          part['makeId'] = part.make;
        }
        if (part?.model) {
          part['modelId'] = part.model;
        }
        delete part.make;
        delete part.model;
        delete part.part;
      }
      return data.parts;
    } catch (error) {
      console.error('Error in checkAvailableStock:', error);
      throw error;
    }
  }

  // update maintenance service entry
  /**
   * Updates an existing Maintenance service entry
   * @param id - The id of Maintenance service entry to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updateMaintenanceServiceEntry(
    id: string,
    formData: VehicleServiceEntry,
    newactivityObjData: any,
    currentactivityObjData: any
  ) {
    console.log('updateMaintenanceServiceEntry', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'maintenance',
      page: 'maintenanceServiceEntry',
      action: 'update',
      title: formData.selectedVehicle,
      documentId: id,
    };

    const activityCompareData = {
      newactivityObjData,
      currentactivityObjData
    }
    const AID = localStorage.getItem('AID');
    const docRef1 = doc(this.db, `accounts/${AID}/maintenanceServiceEntry`, id);
    const docSnap = await getDoc(docRef1);//getting snap data for activity log data
    let oldData = docSnap.data();
    console.log("docSnap.data", oldData);

    // complare oldData and updatedData (formData)
    const oldParts = oldData?.['serviceList']?.flatMap((service: any) => service.partDetails);
    const updatedParts = formData?.['serviceList']?.flatMap((service: any) => service.partDetails) ?? [];
    console.log("oldParts", oldParts);
    console.log("updatedParts", updatedParts);

    // Step 2: Create array of IDs
    const oldIds = oldParts.map((p: any) => p.id);
    const updatedIds = updatedParts.map((p: any) => p.id);
    console.log("oldIds", oldIds);
    console.log("updatedIds", updatedIds);

    // Step 3: Find missing and new
    const missingDataFromOld = oldParts.filter((p: any) => !updatedIds.includes(p.id));
    const newAddedDataInFormData = updatedParts.filter(p => !oldIds.includes(p.id));

    console.log("missingDataFromOld", missingDataFromOld);
    console.log("newAddedDataInFormData", newAddedDataInFormData);

    missingDataFromOld?.forEach(async (item: any) => {
      if (item.type === 'Issued') {
        let updateData = {
          'stockIssueId': null
        }
        await this.backendService.updateSpecificKeyDocument('stockOutwardEntry', item.soeRefId, updateData);
      }
    })

    newAddedDataInFormData?.forEach(async (item: any) => {
      if (item.type === 'Issued') {
        let updateData = {
          'stockIssueId': id
        }
        await this.backendService.updateSpecificKeyDocument('stockOutwardEntry', item.soeRefId, updateData);
      }
    })

    return this.backendService
      .updateDocumentNew('maintenanceServiceEntry', id, formData, activityObj, activityCompareData)
      .then((documentReference: any) => {
        console.log('maintenanceServiceEntry success');
        // getDoc(documentReference).then(docSnapshot => {
        //   if (docSnapshot.exists()) {
        //     console.log('docSnapshop', docSnapshot.data());
        //     const data = docSnapshot.data();
        //     this.updateVehicleMaster(data);
        //     this.updateVehicleIssueEntry(data);
        //     // this.updateMaintenanceSchedule(data);
        //   }
        // });
        getDoc(documentReference).then((docSnapshot: any) => {
          if (docSnapshot.exists()) {
            const dataWithId = {
              id: docSnapshot.id,
              ...docSnapshot.data(),
            };
            console.log("documentReference dataWithId", dataWithId);
            let activityObj = {
              module: 'maintenance',
              page: 'maintenanceServiceEntry',
              collection: 'maintenanceServiceEntry',
              action: 'update',
            };
            dataWithId['vehicleValue'] = dataWithId.selectedVehicle
            dataWithId['date'] = dataWithId.serviceDate;
            this.odometerService.updateVehicleMaster(dataWithId, 'update', activityObj);
            // this.updateVehicleIssueEntry(dataWithId);
          }
        });
        this.toasterService.closeLoader();
        this.toasterService.success('Service entry Updated');
        return true;
      })
      .catch(error => {
        console.error('Maintenance service entry error', error);
        this.toasterService.showToasterWithAction(
          'Service entry Update Failed',
          'Ok'
        );
        return false;
      });
  }



  async updateMaintenanceSchedule(
    id: string,
    formData: MaintenanceScheduleList
  ) {
    console.log('updateMaintenanceSchedule', id, formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'maintenanceSchedule',
      action: 'update',
      title: formData?.selectedVehicle,
      documentId: id,
    };

    return this.backendService.updateDocument('maintenanceSchedule', id, formData)
      .then(() => {
        console.log('maintenanceSchedule success');
        this.toasterService.closeLoader();
        this.toasterService.success('Service Schedule Updated');
        return true;
      })
      .catch(error => {
        console.error('Service Schedule error', error);
        this.toasterService.showToasterWithAction(
          'Service Schedule Update Failed',
          'Ok'
        );
        return false;
      });
  }

  // update odometer reading in vehicle master
  updateVehicleMaster(data: any) {
    const activityObj = {
      module: 'master',
      page: 'vehicle',
      action: 'update',
      title: 'odometer reading',
      documentId: data.selectedVehicle,
    };
    return this.backendService
      .updateSpecificKeyDocument(
        'vehicleMaster',
        data.selectedVehicle,
        {
          // odometerReading: data.odometerReading,
          lastOdometerReading: data.odometerReading,
        },
        activityObj
      )
      .then(() => {
        console.log('updateVehicleMaster success');
      })
      .catch(error => {
        console.error('updateVehicleMaster error', error);
      });
  }

  // update odometer reading in vehicle issue entry
  updateVehicleIssueEntry(data: any) {
    const activityObj = {
      module: 'maintenance',
      page: 'vehicleIssueEntry',
      action: 'update',
      title: 'odometer reading',
      documentId: data.selectedVehicle,
    };
    return this.backendService
      .updateSpecificKeyDocument(
        'vehicleIssueEntry',
        data.selectedVehicle,
        {
          odometerReading: data.odometerReading,
        },
        activityObj
      )
      .then(() => {
        console.log('updateVehicleIssueEntry success');
      })
      .catch(error => {
        console.error('updateVehicleEntry error', error);
      });
  }

  // update data in maintenance schedule master
  // async updateMaintenanceSchedule(data: any) {
  //   const activityObj = {
  //     module: 'maintenance',
  //     page: 'maintenanceSchedule',
  //     action: 'update',
  //     title: 'vehicle issue entry updated',
  //     documentId: data.selectedVehicle,
  //   };
  //   const document = await this.backendService.getDocument(
  //     'maintenanceSchedule',
  //     data.selectedVehicle
  //   );

  // get particular service item and update with adding of frequency time n km
  //   date.setDate(date.getDate() + 10);
  //   const result = date.toISOString().slice(0, );

  //   return this.backendService
  //     .updateSpecificKeyDocument(
  //       'maintenanceSchedule',
  //       data.selectedVehicle,
  //       {
  //         lastPerformedDate: data.serviceDate,
  //         lastPerformedKms: data.odometerReading,
  //         nextDueDate: new Date(),
  //         nextDueKms
  //       },
  //       activityObj
  //     )
  //     .then(() => {
  //       console.log('updateMaintenanceSchedule success');
  //     })
  //     .catch(error => {
  //       console.error('updateMaintenanceSchedule error', error);
  //     });
  // }

  //delete deleteVehicleIssueEntry
  /**
   * Deletes an existing Report Issue Entry
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  deleteVehicleIssueEntry(id: string, name: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'maintenance',
      page: 'maintenanceServiceEntry',
      action: 'delete',
      title: name,
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('maintenanceServiceEntry', id, activityObj)
      .then(() => {
        console.log('deleteMaintenanceServiceEntry success');
        this.toasterService.closeLoader();
        this.toasterService.success('Service Entry Deleted');
        return true;
      })
      .catch(error => {
        console.error('deleteMaintenanceServiceEntry error', error);
        this.toasterService.showToasterWithAction(
          error || 'Service Entry Delete Failed',
          'Ok'
        );
        return false;
      });
  }


  getLocaitonMaster() {
    const queries = [where('locationType', 'array-contains', 'Office'), orderBy('locationName', 'desc')];
    return this.backendService.getCollection('locationMaster', queries);
  }

  getPartMaster() {
    return this.backendService.getCollection('partMaterialMaster');
  }

  getPartMake() {
    return this.backendService.getCollection('partMake');
  }

  getPartModel() {
    return this.backendService.getCollection('partModel');
  }

}
