import { Injectable, inject } from '@angular/core';
import {
  DocumentData,
  Firestore,
  DocumentReference,
  getDoc,
  where,
  orderBy,
  doc,
  collectionData,
  collection,
  updateDoc,
} from '@angular/fire/firestore';
import { Functions } from '@angular/fire/functions';
import { log } from 'console';
import { AnyAaaaRecord } from 'dns';
import { forEach } from 'lodash';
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
    if (value !== null)
      this.changedData.next(value);
  }

  clearServiceData() {
    this.changedData.next([]);   // or [] depending on your use case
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
    const queries = [
      where('status', '==', 'Active')
    ];

    return this.backendService.getCollection('maintenanceSchedule', queries);
  }
  
//   getAllMaintenanceSchedule() {
//   const queries = [
//     where('status', '==', 'Active'),
//     where(
//       'isSampleMode',
//       'in',
//       [
//         this.backendService.isSampleMode.value.isSampleMode,
//         'both'
//       ]
//     )
//   ];

//   return this.backendService.getCollection('maintenanceSchedule', queries);
// }

  async updateMaintenanceServiceEntry(
    id: string,
    formData: any,
    newactivityObjData: any,
    currentactivityObjData: any,
    deleteServiceList: any
  ) {
    console.log('updateMaintenanceServiceEntry', formData, id);
    console.log('deleteServiceList', deleteServiceList);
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

    if (formData?.serviceList?.length > 0) {
      for (let i = 0; i < formData.serviceList?.length; i++) {
        const selectedObjs = formData.serviceList[i]?.selectedObjs || [];
        for (let j = 0; j < selectedObjs.length; j++) {
          if (selectedObjs?.length > 0) {
            formData.serviceList[i].selectedObjs[j].partDetails = await this.checkAvailableStock(selectedObjs[j]);
          }
        }
      }
    }

    console.log('updateMaintenanceServiceEntry checkAvailableStock', formData);

    // // partDetails
    // if (formData?.parts) {
    //   Object.keys(formData.parts).forEach(key => {
    //     if (formData.parts[key].data !== undefined) {
    //       delete formData.parts[key].data;
    //     }
    //   });
    // }

    const AID = localStorage.getItem('AID');
    const docRef1 = doc(this.db, `accounts/${AID}/maintenanceServiceEntry`, id);
    const docSnap = await getDoc(docRef1);//getting snap data for activity log data
    let oldData = docSnap.data();
    console.log("docSnap.data", oldData);

    /*   Comment For Now didn't find the actual use and getting error
    // complare oldData and updatedData (formData)
    step 1:
    const oldParts = oldData?.['serviceList']?.flatMap((service: any) => service.partDetails);
    const updatedParts = formData?.['serviceList']?.flatMap((service: any) => service.partDetails) ?? [];
    console.log("oldParts", oldParts);
    console.log("updatedParts", updatedParts);

    // Step 2: Create array of IDs
    const oldIds = oldParts?.map((p: any) => p.id);
    const updatedIds = updatedParts?.map((p: any) => p.id);
    console.log("oldIds", oldIds);
    console.log("updatedIds", updatedIds);

    // Step 3: Find missing and new
    const missingDataFromOld = oldParts?.filter((p: any) => !updatedIds.includes(p.id));
    const newAddedDataInFormData = updatedParts?.filter((p: { id: any; }) => !oldIds.includes(p.id));

    console.log("missingDataFromOld", missingDataFromOld);
    console.log("newAddedDataInFormData", newAddedDataInFormData);

    for (const item of missingDataFromOld ?? []) {
      if (item.type === 'Issued') {
        const updateData = { stockIssueId: null };
        await this.backendService.updateSpecificKeyDocument(
          'stockOutwardEntry',
          item.soeRefId,
          updateData
        );
      }
    }


    for (const item of newAddedDataInFormData ?? []) {
      if (item.type === 'Issued') {
        let updateData = {
          'stockIssueId': id
        }
         await this.backendService.updateSpecificKeyDocument('stockOutwardEntry', item.soeRefId, updateData);
      }
    }

    */

    let updatedformData = JSON.parse(JSON.stringify(formData));

    // Remove the deleted parts items and selectedObjs from serviceList
    if (formData?.serviceList?.length > 0) {
      for (let i = 0; i < formData.serviceList?.length; i++) {
        const deletedSelectedObjs = formData.serviceList[i]?.deletedSelectedObjs || [];
        if (deletedSelectedObjs?.length > 0) {
          delete formData.serviceList[i].deletedSelectedObjs;
        }
        const selectedObjs = formData.serviceList[i]?.selectedObjs || [];
        for (let j = 0; j < selectedObjs.length; j++) {
          const deletedParts = formData.serviceList[i].selectedObjs[j]?.deletedParts;
          if (deletedParts?.length > 0) {
            delete formData.serviceList[i].selectedObjs[j].deletedParts;
          }
        }
      }
    }

    for (let i = 0; i < deleteServiceList.length; i++) {
      const selectedObjs = deleteServiceList[i]?.selectedObjs || [];
      for (let j = 0; j < selectedObjs.length; j++) {
        const partDetails = selectedObjs[j]?.partDetails || [];
        await this.deleteSerialNumberWithCondition(partDetails);
      }
    }


    for (let i = 0; i < deleteServiceList.length; i++) {
      const selectedObjs = deleteServiceList[i]?.selectedObjs || [];
      for (let j = 0; j < selectedObjs.length; j++) {
        await this.addPartLedger(selectedObjs[j], 'delete', id, 'recieve');
      }
    }

    for (let i = 0; i < deleteServiceList.length; i++) {
      const selectedObjs = deleteServiceList[i]?.selectedObjs || [];
      for (let j = 0; j < selectedObjs.length; j++) {
        await this.addPartLedger(selectedObjs[j], 'delete', id, 'issued');
      }
    }

    console.log("updatedformData", updatedformData);
    console.log("formData", formData);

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
        getDoc(documentReference).then(async (docSnapshot: any) => {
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
            await this.odometerService.updateVehicleMaster(dataWithId, 'update', activityObj);

            // this.addPartStockSerialNumberWithCondition(dataWithId?.parts,dataWithId?.warehouse,currentactivityObjData,'update');
            // this.addPartLedger(dataWithId, 'update');
            // this.updateVehicleIssueEntry(dataWithId);

            if (updatedformData?.serviceList?.length > 0) {
              for (let i = 0; i < updatedformData.serviceList.length; i++) {
                const newService = updatedformData.serviceList[i];
                const oldService = oldData?.['serviceList']?.[i]; // Pair by index

                const selectedObjs = newService?.selectedObjs || [];
                const oldSelectedObjs = oldService?.selectedObjs || [];

                for (let k = 0; k < selectedObjs.length; k++) {
                  const newObj = selectedObjs[k];
                  const oldObj = oldSelectedObjs[k]; // Pair by index

                  const partDetails = newObj?.partDetails || [];
                  const oldPartDetails = oldObj?.partDetails || [];

                  // Send both old & new part details
                  await this.addPartStockSerialNumberWithCondition(
                    partDetails,
                    newObj?.warehouseId,
                    oldPartDetails,
                    'update',
                    newObj?.id,
                    dataWithId?.id,
                    dataWithId?.selectedVehicle
                  );
                }
              }
            }


            if (updatedformData?.serviceList?.length > 0) {
              for (let i = 0; i < updatedformData.serviceList.length; i++) {
                const selectedObjs = updatedformData.serviceList[i]?.selectedObjs || [];
                for (let j = 0; j < selectedObjs.length; j++) {
                  await this.addPartLedger(selectedObjs[j], 'update', dataWithId?.id, 'issued');
                }
              }
            }

            if (updatedformData?.serviceList?.length > 0) {
              for (let i = 0; i < updatedformData.serviceList.length; i++) {
                const selectedObjs = updatedformData.serviceList[i]?.selectedObjs || [];
                for (let j = 0; j < selectedObjs.length; j++) {
                  await this.addPartLedger(selectedObjs[j], 'update', dataWithId?.id, 'recieve');
                }
              }
            }

            if (updatedformData?.serviceList?.length > 0) {
              for (let i = 0; i < updatedformData.serviceList.length; i++) {
                const deletedSelectedObjs = updatedformData.serviceList[i]?.deletedSelectedObjs || [];
                if (deletedSelectedObjs?.length > 0) {
                  for (let j = 0; j < deletedSelectedObjs.length; j++) {
                    await this.addPartLedger(deletedSelectedObjs[j], 'delete', dataWithId?.id, 'issued');
                  }
                }
              }
            }

            if (updatedformData?.serviceList?.length > 0) {
              for (let i = 0; i < updatedformData.serviceList.length; i++) {
                const deletedSelectedObjs = updatedformData.serviceList[i]?.deletedSelectedObjs || [];
                if (deletedSelectedObjs?.length > 0) {
                  for (let j = 0; j < deletedSelectedObjs.length; j++) {
                    await this.addPartLedger(deletedSelectedObjs[j], 'delete', dataWithId?.id, 'recieve');
                  }
                }
              }
            }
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

      // if (formData?.parts) {
      //   formData.parts = await this.checkAvailableStock(formData);
      //   console.log("formData.parts", formData.parts);
      // }

      // Remove the deleted parts items and selectedObjs from serviceList
      if (formData?.serviceList?.length > 0) {
        for (let i = 0; i < formData.serviceList?.length; i++) {
          const deletedSelectedObjs = formData.serviceList[i]?.deletedSelectedObjs || [];
          if (deletedSelectedObjs?.length > 0) {
            delete formData.serviceList[i].deletedSelectedObjs;
          }
          const selectedObjs = formData.serviceList[i]?.selectedObjs || [];
          for (let j = 0; j < selectedObjs.length; j++) {
            const deletedParts = formData.serviceList[i].selectedObjs[j]?.deletedParts;
            if (deletedParts?.length > 0) {
              delete formData.serviceList[i].selectedObjs[j].deletedParts;
            }
          }
        }
      }

      if (formData?.serviceList?.length > 0) {
        for (let i = 0; i < formData.serviceList?.length; i++) {
          const selectedObjs = formData.serviceList[i]?.selectedObjs || [];
          for (let j = 0; j < selectedObjs.length; j++) {
            if (selectedObjs?.length > 0) {
              formData.serviceList[i].selectedObjs[j].partDetails = await this.checkAvailableStock(selectedObjs[j]);
            }
          }
        }
      }

      console.log("after formData", formData);
      formData.isSampleMode = this.backendService.isSampleMode.value.isSampleMode;
      return this.backendService
        .addDocumentNew('maintenanceServiceEntry', formData, activityObj)
        .then(async (documentReference: DocumentReference) => {
          // the documentReference provides access to the newly created document
          console.log('maintenanceServiceEntry success', documentReference.id);

          if (formData?.serviceList?.length > 0) {
            for (let i = 0; i < formData.serviceList.length; i++) {
              console.log("formData.serviceList[i]", i, formData.serviceList[i]);

              const selectedObjs = formData.serviceList[i]?.selectedObjs || [];
              for (let j = 0; j < selectedObjs.length; j++) {
                const partDetails = selectedObjs[j]?.partDetails || [];

                for (const item of partDetails) {
                  if (item.type === 'Issued') {
                    const updateData = {
                      stockIssueId: documentReference.id
                    };
                    await this.backendService.updateSpecificKeyDocument(
                      'stockOutwardEntry',
                      item.soeRefId,
                      updateData
                    );
                  }
                }
              }
            }
          }

          getDoc(documentReference).then(async (docSnapshot: any) => {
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
              await this.odometerService.updateVehicleMaster(dataWithId, 'create', activityObj);

              if (dataWithId?.serviceList?.length > 0) {
                for (let i = 0; i < dataWithId.serviceList.length; i++) {
                  const selectedObjs = dataWithId.serviceList[i]?.selectedObjs || [];
                  for (let j = 0; j < selectedObjs.length; j++) {
                    const partDetails = selectedObjs[j]?.partDetails || [];
                    await this.addPartStockSerialNumberWithoutCondition(partDetails, selectedObjs?.warehouseId, 'create', selectedObjs?.id, dataWithId?.id, dataWithId?.selectedVehicle);
                  }
                }
              }

              // end here of addPartStockSerialNumberWithoutCondition

              if (dataWithId?.serviceList?.length > 0) {
                for (let i = 0; i < dataWithId.serviceList.length; i++) {
                  const selectedObjs = dataWithId.serviceList[i]?.selectedObjs || [];
                  for (let j = 0; j < selectedObjs.length; j++) {
                    await this.addPartLedger(selectedObjs[j], 'create', dataWithId?.id, 'recieve');
                  }
                }
              }

              if (dataWithId?.serviceList?.length > 0) {
                for (let i = 0; i < dataWithId.serviceList.length; i++) {
                  const selectedObjs = dataWithId.serviceList[i]?.selectedObjs || [];
                  for (let j = 0; j < selectedObjs.length; j++) {
                    await this.addPartLedger(selectedObjs[j], 'create', dataWithId?.id, 'issued');
                  }
                }
              }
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

      const subCollectionPath = `availableStock/${data.warehouseId}/stockItems`;
      for (let i = 0; i < data?.partDetails?.length; i++) {
        const part = data?.partDetails[i];
        // ✅ NEW GUARD — service should NOT touch stockIssue / stockOutwardIssue
        if (part?.type === 'stockIssue' || part?.type === 'stockOutwardIssue') {
          continue;
        }

        if (part?.type !== 'stockIssue') {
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
          // if (part?.part) {
          //   part['partId'] = part.part;
          // }
          // if (part?.make) {
          //   part['makeId'] = part.make;
          // }
          // if (part?.model) {
          //   part['modelId'] = part.model;
          // }
          // delete part.make;
          // delete part.model;
          // delete part.part;
        }
      }
      return data.partDetails;
    } catch (error) {
      console.error('Error in checkAvailableStock:', error);
      throw error;
    }
  }


  async addPartStockSerialNumberWithoutCondition(parts: any, warehouse: any, action: string, serviceListId: string, seId: string, vehicleId: string) {
    let success = true;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (part.partSerialNumber && part.partSerialNumber.length > 0 && part.type === 'Purchased') {
        console.log("part.partSerialNumber", part.partSerialNumber);
        for (const serialNumber of part.partSerialNumber) {
          const obj: any = {
            sid: part.sid,
            outwardEntryRefId: serviceListId || null,
            serviceEntryRefId: seId || null,
            serialNumber: serialNumber,
            status: 'InStock',
            warehouse: warehouse || null,
            vehicleId: vehicleId || null,
            warrantyPeriod:
              part.warrantyPeriod + part.warrantyPeriodType || null,
            warrantyStartDate: part.warrantyStartDate || null,
            warrantyEndDate: part.warrantyExpiryDate || null,
          };
          if (part?.partId) {
            obj['partId'] = part?.partId;
          }
          if (part?.makeId) {
            obj['makeId'] = part?.makeId;
          }
          if (part?.modelId) {
            obj['modelId'] = part?.modelId;
          }
          const activityObj = {
            module: 'inventory',
            page: 'partStockSerialNumber',
            action: 'Create',
            title: 'Part Stock Serial Number From MaintenanceServiceEntry',
            documentId: part.sid ?? null,
          };
          this.backendService.addDocumentNew(
            'partStockSerialNumber',
            obj,
            activityObj
          );
        }
      }
      if (part.partSerialNumberIds && part.partSerialNumberIds?.length > 0 && (part.type === 'stockIssue' || part.type === 'stockOutwardIssue')) {
        for (const id of part.partSerialNumberIds) {
          const obj: any = {
            serviceListIdRefId: serviceListId || null,
            meRefId: seId || null,
            status: 'InVehicle',
          };
          if (part.type === 'stockOutwardIssue') {
            obj.outwardEntryRefId = serviceListId;
          }
          await this.backendService.updateSpecificKeyDocument('partStockSerialNumber', id, obj);
        }
        // and updte outward entry quantity 

      }
      if (part.type === 'stockIssue') {
        const updateData: any = {
          issuedQty: (part.issuedQty - part.quantity),
          usedIussedQty: part.quantity,
          serviceListIdRefId: serviceListId || null,
          meRefId: seId || null,
          partSerialNumber: part.partSerialNumber || null,
          partSerialNumberIds: part.partSerialNumberIds || null,
        }
        // ✅ Service entry should not re-calculate outward stock
        if (action === 'create' || action === 'update') {
          continue;
        }

        const AID = localStorage.getItem('AID');
        const collectionPath = `accounts/${AID}/stockOutwardEntry`;
        // const docSnapshot = await getDoc(doc(this.db, collectionPath, part.soeRefId));

        const docRef = doc(this.db, collectionPath, part.soeRefId);
        const docSnapshot = await getDoc(docRef);

        if (docSnapshot.exists()) {
          const dataWithId: any = {
            id: docSnapshot.id,
            ...docSnapshot.data(),
          };
          const parts = dataWithId.parts || [];

          const updatedParts = parts.map((item: any) => {
            // find the correct item object (by sid or id or any unique identifier)
            if (item.sid === part.sid) {
              return {
                ...item,
                ...updateData,
              };
            }
            return item;
          });

          await updateDoc(docRef, { parts: updatedParts });
        }
        // and updte outward entry quantity 

      }
    }
    return success;
  }



  async addPartStockSerialNumberWithCondition(parts: any, warehouse: any, oldData: any, action: string, serviceListId: string, seId: string, vehicleId: string) {
    let success = true;
    let newDataParts = parts ?? [];
    let oldDataParts = oldData?.partDetails ?? oldData ?? [];
    console.log("oldDataParts", oldDataParts);
    console.log("newDataParts", newDataParts); //latest data
    console.log("warehouse", warehouse);

    const result = this.comparePartData(oldDataParts, newDataParts);
    console.log("To Delete:", result.toDelete);
    console.log("To Create:", result.toCreate);
    let toDelete = result.toDelete;
    let toCreate = result.toCreate;

    for (let i = 0; i < toDelete.length; i++) {
      const part = toDelete[i];
      if (part.partSerialNumber && part.partSerialNumber.length > 0 && part.type === 'Purchased') {
        for (const serialNumber of part.partSerialNumber) {
          const query = [];
          if (part?.partId) {
            query.push(where('partId', '==', part?.partId));
          }
          if (part?.makeId) {
            query.push(where('makeId', '==', part?.makeId));
          }
          if (part?.modelId) {
            query.push(where('modelId', '==', part?.modelId));
          }
          if (serialNumber) {
            query.push(where('serialNumber', '==', serialNumber));
          }
          console.log("query for delete", query);
          await this.backendService.deleteDocument('partStockSerialNumber', '', query);
        }
      }
      if (part.partSerialNumberIds && part.partSerialNumberIds?.length > 0 && (part.type === 'stockIssue' || part.type === 'stockOutwardIssue')) {
        for (const id of part.partSerialNumberIds) {
          const obj: any = {
            serviceListIdRefId: null,
            meRefId: null,
            status: 'InStock',
          };
          if (part.type === 'stockOutwardIssue') {
            obj.outwardEntryRefId = null;
          }
          await this.backendService.updateSpecificKeyDocument('partStockSerialNumber', id, obj);
        }
        // and updte outward entry quantity 

      }
      if (part.type === 'stockIssue') {
        const updateData: any = {
          issuedQty: part.issuedQty,
          usedIussedQty: 0,
          serviceListIdRefId: null,
          meRefId: null,
          partSerialNumber: part.partSerialNumber || null,
          partSerialNumberIds: part.partSerialNumberIds || null,
        }

        const AID = localStorage.getItem('AID');
        const collectionPath = `accounts/${AID}/stockOutwardEntry`;
        // const docSnapshot = await getDoc(doc(this.db, collectionPath, part.soeRefId));

        const docRef = doc(this.db, collectionPath, part.soeRefId);
        const docSnapshot = await getDoc(docRef);

        if (docSnapshot.exists()) {
          const dataWithId: any = {
            id: docSnapshot.id,
            ...docSnapshot.data(),
          };
          const parts = dataWithId.parts || [];

          const updatedParts = parts.map((item: any) => {
            // find the correct item object (by sid or id or any unique identifier)
            if (item.sid === part.sid) {
              return {
                ...item,
                ...updateData,
              };
            }
            return item;
          });

          await updateDoc(docRef, { parts: updatedParts });
        }
        // and updte outward entry quantity 

      }
    }

    for (let i = 0; i < toCreate.length; i++) {
      const part = toCreate[i];
      if (part.partSerialNumber && part.partSerialNumber.length > 0 && part.type === 'Purchased') {
        for (const serialNumber of part.partSerialNumber) {
          const obj: any = {
            sid: part.sid ?? null,
            serialNumber: serialNumber,
            status: 'InStock',
            warehouse: warehouse || null,
            outwardEntryRefId: serviceListId || null,
            serviceEntryRefId: seId || null,
            vehicleId: vehicleId || null,
            warrantyPeriod: part.warrantyPeriod + part.warrantyPeriodType || null,
            warrantyStartDate: part.warrantyStartDate || null,
            warrantyEndDate: part.warrantyExpiryDate || null,
          };
          if (part?.partId) {
            obj['partId'] = part?.partId;
          }
          if (part?.makeId) {
            obj['makeId'] = part?.makeId;
          }
          if (part?.modelId) {
            obj['modelId'] = part?.modelId;
          }
          const activityObj = {
            module: 'inventory',
            page: 'partStockSerialNumber',
            action: 'Create',
            title: 'Part Stock Serial Number',
            documentId: part.sid ?? null,
          };
          await this.backendService.addDocumentNew('partStockSerialNumber', obj, activityObj);
        }
      }
      if (part.partSerialNumberIds && part.partSerialNumberIds?.length > 0 && (part.type === 'stockIssue' || part.type === 'stockOutwardIssue')) {
        for (const id of part.partSerialNumberIds) {
          const obj: any = {
            serviceListIdRefId: serviceListId || null,
            meRefId: seId || null,
            status: 'InVehicle',
          };
          if (part.type === 'stockOutwardIssue') {
            obj.outwardEntryRefId = serviceListId;
          }
          await this.backendService.updateSpecificKeyDocument('partStockSerialNumber', id, obj);
        }
        // and updte outward entry quantity 

      }
      if (part.type === 'stockIssue') {
        const updateData: any = {
          issuedQty: (part.issuedQty - part.quantity),
          usedIussedQty: part.quantity,
          serviceListIdRefId: serviceListId || null,
          meRefId: seId || null,
          partSerialNumber: part.partSerialNumber || null,
          partSerialNumberIds: part.partSerialNumberIds || null,
        }

        const AID = localStorage.getItem('AID');
        const collectionPath = `accounts/${AID}/stockOutwardEntry`;
        // const docSnapshot = await getDoc(doc(this.db, collectionPath, part.soeRefId));

        const docRef = doc(this.db, collectionPath, part.soeRefId);
        const docSnapshot = await getDoc(docRef);

        if (docSnapshot.exists()) {
          const dataWithId: any = {
            id: docSnapshot.id,
            ...docSnapshot.data(),
          };
          const parts = dataWithId.parts || [];

          const updatedParts = parts.map((item: any) => {
            // find the correct item object (by sid or id or any unique identifier)
            if (item.sid === part.sid) {
              return {
                ...item,
                ...updateData,
              };
            }
            return item;
          });

          await updateDoc(docRef, { parts: updatedParts });
        }
        // and updte outward entry quantity 

      }

    }

    return success;
  }

  comparePartData(oldPartData: any, newPartData: any) {
    const toDelete = [];
    const toCreate = [];

    // Check for deletes
    for (const oldItem of oldPartData) {
      const matchingNew = newPartData?.filter((newItem: any) => this.isStrictMatch(oldItem, newItem));
      const foundMatch = matchingNew?.some((match: any) =>
        oldItem?.partSerialNumber?.every((sn: any) => match.partSerialNumber.includes(sn))
      );
      if (!foundMatch) {
        toDelete.push(oldItem);
      }
    }

    // Check for creates
    for (const newItem of newPartData) {
      const matchingOld = oldPartData?.filter((oldItem: any) => this.isStrictMatch(oldItem, newItem));
      const foundMatch = matchingOld?.some((match: any) =>
        newItem?.partSerialNumber?.every((sn: any) => match.partSerialNumber.includes(sn))
      );
      if (!foundMatch) {
        toCreate.push(newItem);
      }
    }

    return { toDelete, toCreate };
  }

  extractMatchKey(item: any) {
    const key: any = {
      partId: item.partId,
    };
    if ('makeId' in item) key.makeId = item.makeId;
    if ('modelId' in item) key.modelId = item.modelId;
    return key;
  }

  getExactFieldSet(item: any) {
    return Object.keys(item).filter(
      key => ['partId', 'makeId', 'modelId'].includes(key)
    ).sort();
  }

  isStrictMatch(a: any, b: any) {
    const aKey = this.extractMatchKey(a);
    const bKey = this.extractMatchKey(b);

    // Check values
    if (aKey.partId !== bKey.partId) return false;
    if ('makeId' in aKey !== 'makeId' in bKey) return false;
    if ('makeId' in aKey && aKey.makeId !== bKey.makeId) return false;
    if ('modelId' in aKey !== 'modelId' in bKey) return false;
    if ('modelId' in aKey && aKey.modelId !== bKey.modelId) return false;

    // Check field presence (must match exactly)
    const aFields = this.getExactFieldSet(a);
    const bFields = this.getExactFieldSet(b);
    return JSON.stringify(aFields) === JSON.stringify(bFields);
  }


  // async addPartLedger(data: any, action: any, seId: string, type: string) {
  //   try {
  //     console.log("addPartLedger", data, action, type);
  //     for (let i = 0; i < data.partDetails.length; i++) {
  //       const part = data.partDetails[i];
  //       // if (part.type !== 'stockIssue') {
  //       if (part.type === 'Purchased' || (part.type === 'stockOutwardIssue' && type === 'issued')) {
  //         const obj = {
  //           type: type === 'recieve' ? 'MaintenanceServiceEntry For Inward' : 'MaintenanceServiceEntry For Outward',
  //           serviceListRefId: data.id || null,
  //           documentId: seId || null,
  //           sid: part.sid,
  //           receivedQty: type === 'recieve' ? part?.quantity ?? 0 : 0,
  //           issuedQty: type === 'issued' ? part?.quantity ?? 0 : 0,
  //           warehouse: data.warehouseId,
  //         };
  //         const activityObj = {
  //           module: 'inventory',
  //           page: 'partLedger',
  //           action: action,
  //           title: 'Part Ledger',
  //           serviceListRefId: data.id || null,
  //           documentId: seId ?? null,
  //         };
  //         if (action === 'update') {
  //           let query = [where('documentId', '==', seId), where('serviceListRefId', '==', data.id), where('sid', '==', part.sid)];
  //           type === 'recieve' ? query.push(where('type', '==', 'MaintenanceServiceEntry For Inward')) : query.push(where('type', '==', 'MaintenanceServiceEntry For Outward'));
  //           const partLedgerDoc = await this.backendService.getDocumentWithQuery(
  //             'partLedger',
  //             query
  //           );
  //           console.log('partLedgerDoc', partLedgerDoc, data.id, part.sid);
  //           if (partLedgerDoc) {
  //             await this.backendService.updateDocumentNew(
  //               'partLedger',
  //               partLedgerDoc.id,
  //               obj,
  //               activityObj
  //             );
  //           } else {
  //             await this.backendService.addDocumentNew(
  //               'partLedger',
  //               obj,
  //               activityObj
  //             );
  //           }
  //         } else if (action === 'delete') {
  //           let query = [where('documentId', '==', seId), where('serviceListRefId', '==', data.id), where('sid', '==', part.sid)];
  //           type === 'recieve' ? query.push(where('type', '==', 'MaintenanceServiceEntry For Inward')) : query.push(where('type', '==', 'MaintenanceServiceEntry For Outward'));
  //           const partLedgerDoc = await this.backendService.getDocumentWithQuery(
  //             'partLedger',
  //             query
  //           );
  //           console.log('partLedgerDoc', partLedgerDoc);
  //           console.log('data.id', data.id, 'part.sid', part.sid);
  //           if (partLedgerDoc) {
  //             await this.backendService.deleteDocumentNew(
  //               'partLedger',
  //               partLedgerDoc.id,
  //               activityObj
  //             );
  //           }
  //         } else if (action === 'create') {
  //           console.log(`obj ${action} ${type}`, obj);
  //           await this.backendService.addDocumentNew(
  //             'partLedger',
  //             obj,
  //             activityObj
  //           );
  //         }
  //       }
  //     }
  //     if (
  //       action === 'update' &&
  //       data.deletedParts &&
  //       data.deletedParts.length
  //     ) {
  //       for (let i = 0; i < data.deletedParts.length; i++) {
  //         const part = data.deletedParts[i];
  //         // if (part.type !== 'stockIssue') {
  //         if (part.type === 'Purchased' || (part.type === 'stockOutwardIssue' && type === 'issued')) {
  //           const activityObj = {
  //             module: 'inventory',
  //             page: 'partLedger',
  //             action: action,
  //             title: 'Part Ledger',
  //             documentId: data.id ?? null,
  //           };
  //           let query = [where('documentId', '==', seId), where('sid', '==', part.sid)]
  //           type === 'recieve' ? query.push(where('type', '==', 'MaintenanceServiceEntry For Inward')) : query.push(where('type', '==', 'MaintenanceServiceEntry For Outward'));
  //           const partLedgerDoc = await this.backendService.getDocumentWithQuery(
  //             'partLedger',
  //             query
  //           );
  //           console.log('partLedgerDoc', partLedgerDoc);
  //           console.log('data.id', data.id, 'part.sid', part.sid);
  //           if (partLedgerDoc) {
  //             await this.backendService.deleteDocumentNew(
  //               'partLedger',
  //               partLedgerDoc.id,
  //               activityObj
  //             );
  //           }
  //         }
  //       }
  //     }
  //   } catch (error) {
  //     console.error('Error adding part ledger', error);
  //   }
  // }
  async addPartLedger(data: any, action: any, seId: string, type: string) {
    try {
      for (const part of data.partDetails ?? []) {

        // 🔹 STEP 1: quantity decide karo
        let issuedQty = 0;
        let receivedQty = 0;
        // ✅ SAFETY: service ke time zero qty pe ledger mat chalao
        if ((issuedQty ?? 0) <= 0 && (receivedQty ?? 0) <= 0) {
          console.warn('Ledger skipped (zero qty)', part);
          continue;
        }

        if (type === 'issued') {
          if (part.type === 'stockIssue') {
            issuedQty = part.usedIussedQty ?? part.quantity ?? 0;
          } else {
            issuedQty = part.quantity ?? 0;
          }
        }

        if (type === 'recieve' && part.type === 'Purchased') {
          receivedQty = part.quantity ?? 0;
        }

        // 🔹 STEP 2: ZERO qty pe ledger mat banao
        if (issuedQty <= 0 && receivedQty <= 0) {
          console.warn('Ledger skipped (zero qty)', part);
          continue;
        }

        // 🔹 STEP 3: allow ALL valid types
        if (!['Purchased', 'stockIssue', 'stockOutwardIssue'].includes(part.type)) {
          continue;
        }

        const obj = {
          type:
            type === 'recieve'
              ? 'MaintenanceServiceEntry For Inward'
              : 'MaintenanceServiceEntry For Outward',
          serviceListRefId: data.id ?? null,
          documentId: seId ?? null,
          sid: part.sid,
          receivedQty,
          issuedQty,
          warehouse: data.warehouseId,
        };

        const activityObj = {
          module: 'inventory',
          page: 'partLedger',
          action,
          title: 'Part Ledger',
          documentId: seId ?? null,
        };

        // 🔹 STEP 4: create / update / delete
        if (action === 'create') {
          await this.backendService.addDocumentNew('partLedger', obj, activityObj);
        }

        if (action === 'update') {
          const query = [
            where('documentId', '==', seId),
            where('serviceListRefId', '==', data.id),
            where('sid', '==', part.sid),
            where('type', '==', obj.type),
          ];

          const existing = await this.backendService.getDocumentWithQuery('partLedger', query);

          if (existing) {
            await this.backendService.updateDocumentNew(
              'partLedger',
              existing.id,
              obj,
              activityObj
            );
          } else {
            await this.backendService.addDocumentNew('partLedger', obj, activityObj);
          }
        }

        if (action === 'delete') {
          const query = [
            where('documentId', '==', seId),
            where('serviceListRefId', '==', data.id),
            where('sid', '==', part.sid),
            where('type', '==', obj.type),
          ];

          const existing = await this.backendService.getDocumentWithQuery('partLedger', query);
          if (existing) {
            await this.backendService.deleteDocumentNew(
              'partLedger',
              existing.id,
              activityObj
            );
          }
        }
      }
    } catch (e) {
      console.error('addPartLedger error', e);
    }
  }

  // update maintenance service entry
  /**
   * Updates an existing Maintenance service entry
   * @param id - The id of Maintenance service entry to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */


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
  async deleteVehicleIssueEntry(id: string, name: string, isOdometerMatch: boolean) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'maintenance',
      page: 'maintenanceServiceEntry',
      action: 'delete',
      title: name,
      documentId: id,
    };
    const AID = localStorage.getItem('AID');
    const collectionPath = `accounts/${AID}/maintenanceServiceEntry`;
    const docSnapshot = await getDoc(doc(this.db, collectionPath, id));

    if (docSnapshot.exists()) {
      const dataWithId: any = {
        id: docSnapshot.id,
        ...docSnapshot.data(),
      };

      console.log("dataWithId", dataWithId);
      dataWithId['vehicleValue'] = dataWithId.selectedVehicle
      dataWithId['date'] = dataWithId.serviceDate;

      if (isOdometerMatch) {
        await this.odometerService.updateVehicleMaster(dataWithId, 'delete', activityObj);
      }

      if (dataWithId?.serviceList?.length > 0) {
        for (let i = 0; i < dataWithId.serviceList.length; i++) {
          const selectedObjs = dataWithId.serviceList[i]?.selectedObjs || [];
          for (let j = 0; j < selectedObjs.length; j++) {
            const partDetails = selectedObjs[j]?.partDetails || [];
            await this.deleteSerialNumberWithCondition(partDetails);
          }
        }
      }

      if (dataWithId?.serviceList?.length > 0) {
        for (let i = 0; i < dataWithId.serviceList.length; i++) {
          const selectedObjs = dataWithId.serviceList[i]?.selectedObjs || [];
          for (let j = 0; j < selectedObjs.length; j++) {
            await this.addPartLedger(selectedObjs[j], 'delete', dataWithId?.id, 'recieve');
          }
        }
      }

      if (dataWithId?.serviceList?.length > 0) {
        for (let i = 0; i < dataWithId.serviceList.length; i++) {
          const selectedObjs = dataWithId.serviceList[i]?.selectedObjs || [];
          for (let j = 0; j < selectedObjs.length; j++) {
            await this.addPartLedger(selectedObjs[j], 'delete', dataWithId?.id, 'issued');
          }
        }
      }

    }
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

  async deleteSerialNumberWithCondition(parts: any) {
    try {
      for (let i = 0; i < parts?.length; i++) {
        const part = parts[i];
        if (part?.partSerialNumber && part?.partSerialNumber?.length > 0 && part.type === 'Purchased') {
          for (const serialNumber of part.partSerialNumber) {
            const query = [];
            if (part?.partId) {
              query.push(where('partId', '==', part?.partId));
            }
            if (part?.makeId) {
              query.push(where('makeId', '==', part?.makeId));
            }
            if (part?.modelId) {
              query.push(where('modelId', '==', part?.modelId));
            }
            if (serialNumber) {
              query.push(where('serialNumber', '==', serialNumber));
            }
            console.log("query for delete", query);
            await this.backendService.deleteDocument('partStockSerialNumber', '', query);
          }
        }
        if (part.partSerialNumberIds && part.partSerialNumberIds?.length > 0 && (part.type === 'stockIssue' || part.type === "stockOutwardIssue")) {
          for (const id of part.partSerialNumberIds) {
            const obj: any = {
              serviceListIdRefId: null,
              meRefId: null,
              status: 'InStock',
            };
            if (part.type === 'stockOutwardIssue') {
              obj.outwardEntryRefId = null;
            }
            await this.backendService.updateSpecificKeyDocument('partStockSerialNumber', id, obj);
          }
          // and updte outward entry quantity 
        }
        if (part.type === 'stockIssue') {

          // ✅ Service flow me outward stock touch nahi karna
          if (!part.soeRefId) {
            continue;
          }

          const updateData: any = {
            issuedQty: part.issuedQty,
            usedIussedQty: 0,
            serviceListIdRefId: null,
            meRefId: null,
            partSerialNumber: part.partSerialNumber || null,
            partSerialNumberIds: part.partSerialNumberIds || null,
          };

          const AID = localStorage.getItem('AID');
          const collectionPath = `accounts/${AID}/stockOutwardEntry`;

          const docRef = doc(this.db, collectionPath, part.soeRefId);
          const docSnapshot = await getDoc(docRef);

          if (docSnapshot.exists()) {
            const dataWithId: any = {
              id: docSnapshot.id,
              ...docSnapshot.data(),
            };

            const parts = dataWithId.parts || [];

            const updatedParts = parts.map((item: any) => {
              if (item.sid === part.sid) {
                return {
                  ...item,
                  ...updateData,
                };
              }
              return item;
            });

            await updateDoc(docRef, { parts: updatedParts });
          }

          // and updte outward entry quantity 

        }
        // return true;
      }
    } catch (error) {
      console.log("error", error);
      // return false;
    }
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


  getAvailableStockData(warehouseId: string) {
    const AID = localStorage.getItem('AID');
    let collectionPath = 'accounts/' + AID + '/' + 'availableStock';

    const stockItemsRef = collection(this.db, `${collectionPath}/${warehouseId}/stockItems`);
    return collectionData(stockItemsRef, { idField: 'id' });
  }

  getAllLocationData() {
    let queries = [where('status', '==', 'Active'), where('isSampleMode', 'in', ['both', this.backendService.isSampleMode.value.isSampleMode]), where('locationType', 'array-contains', 'Warehouse')];
    return this.backendService.getCollection('locationMaster', queries);
  }

}
