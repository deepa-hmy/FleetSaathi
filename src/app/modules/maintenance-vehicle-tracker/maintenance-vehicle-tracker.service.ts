import { inject, Injectable } from '@angular/core';
import { doc, DocumentData, DocumentReference, Firestore, getDoc, where } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { VehicleIn, VehicleOut, VehicleTracker } from 'src/app/shared/interfaces/vehicleTracker';
import { BackendService } from 'src/app/shared/services/backend.service';
import { DocAllocationService } from 'src/app/shared/services/doc-allocation.service';
import { OdometerService } from 'src/app/shared/services/odometer.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { VehicleServiceEntryService } from '../vehicle-service-entry/vehicle-service-entry.service';
import { VehicleRegisterService } from '../vehicle-register/vehicle-register.service';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';


@Injectable({
  providedIn: 'root'
})
export class MaintenanceVehicleTrackerService {
  vehicleTracker$: Observable<DocumentData[]>;
  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService,
    private docService: DocAllocationService,
    private odometerService: OdometerService,
    private vehicleMasterService: VehicleRegisterService
  ) { }

  db: Firestore = inject(Firestore); // inject Cloud Firestore



  async createVehicleOut(formData: any) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'maintenance',
      page: 'maintenanceVehicleTracker',
      action: 'create',
      title: formData.vendorName,
    };
    // await this.vehicleMasterService.getVehicleMaster(formData.selectedVehicle).then((data) => {

    //   if (data) {
    //   //   const vehicleMaster_old = data as VehicleMaster
    //   //   const vehicleMaster_updated = data as VehicleMaster

    //   //   vehicleMaster_updated.vehicleStatus = "In-service"

    //   //   console.log("vehicleMaster", vehicleMaster_updated);

    //   //   return this.vehicleMasterService.updateVehicleMaster(formData.selectedVehicle, vehicleMaster_updated, vehicleMaster_old, vehicleMaster_updated)

    //   // }


    //   return true
    // })

    const data = await this.docService.docAllocation(
      'VehicleOut',
      formData.sentDate
    );
    if (data) {
      formData.refId = formData.refId || data;


      return this.backendService.addDocumentNew('vehicleOutTracker', formData, activityObj)
        .then(async (documentReference: DocumentReference) => {
          // the documentReference provides access to the newly created document

          let updateData = { 'vehicleStatus': 'In-service' };

          // return this.vehicleMasterService.updateVehicleMaster(formData.selectedVehicle, vehicleMaster_updated, vehicleMaster_old, vehicleMaster_updated)
          await this.backendService.updateSpecificKeyDocument('vehicleMaster', formData.selectedVehicle, updateData)
          console.log('vehicleTracker success', documentReference);
          this.toasterService.closeLoader();
          this.toasterService.success('vehicle Tracker Created');
          getDoc(documentReference).then(async (docSnapshot: any) => {
            if (docSnapshot.exists()) {
              const dataWithId = {
                id: docSnapshot.id,
                ...docSnapshot.data(),
              };
              console.log("documentReference dataWithId", dataWithId);
              let activityObj = {
                module: 'maintenance',
                page: 'maintenancevehicletracker',
                collection: 'vehicleOutTracker',
                action: 'create',

              };
              dataWithId['vehicleValue'] = dataWithId.selectedVehicle
              dataWithId['date'] = dataWithId.sentDate;
              await this.odometerService.updateVehicleMaster(dataWithId, 'create', activityObj);
              // this.updateVehicleIssueEntry(dataWithId);
            }
          });
          return true;
        })
        .catch(error => {
          console.error('creatVehicleTracker error', error);
          this.toasterService.showToasterWithAction(
            'Vehicle Tracker Creation Failed',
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
  }
  async createVehicleIn(vehicleId: any, formData: any) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'maintenance',
      page: 'maintenanceVehicleTracker',
      action: 'create',
      title: formData.vendorName,
    };
    // await this.vehicleMasterService.getVehicleMaster(formData.selectedVehicle).then(async (data) => {

    // if (data) {
    // const vehicleMaster_old = data as VehicleMaster
    // const vehicleMaster_updated = data as VehicleMaster

    // vehicleMaster_updated.vehicleStatus = "Idle"

    // console.log("vehicleMaster", vehicleMaster_updated);
    let updateData = { 'vehicleStatus': 'Idle' };

    // return this.vehicleMasterService.updateVehicleMaster(formData.selectedVehicle, vehicleMaster_updated, vehicleMaster_old, vehicleMaster_updated)
    await this.backendService.updateSpecificKeyDocument('vehicleMaster', formData.selectedVehicle, updateData)

    // }


    // return true
    // })

    const data = await this.docService.docAllocation(
      'VehicleIn',
      formData.returnDate
    );
    if (data) {
      // await this.getVehicleOut(vehicleId).then((item) => {
      console.log("vehicleData", vehicleId);

      // if (item) {
      // const trackerData = item as VehicleOut;1

      // Modify the local object
      // trackerData.inRefId = data;
      // console.log("trackerData.status", trackerData);

      // return null
      // return this.updateVehicleOut(vehicleId, trackerData);
      let updateData = { 'inRefId': data };
      await this.backendService.updateSpecificKeyDocument('vehicleOutTracker', vehicleId, updateData)

      // }
      // return null
      // })

      formData.refId = data;


      return this.backendService.addDocumentNew('vehicleInTracker', formData, activityObj)
        .then((documentReference: DocumentReference) => {
          // the documentReference provides access to the newly created document
          console.log('vehicleTracker success', documentReference);
          getDoc(documentReference).then(async (docSnapshot: any) => {
            if (docSnapshot.exists()) {
              const dataWithId = {
                id: docSnapshot.id,
                ...docSnapshot.data(),
              };
              console.log("documentReference dataWithId", dataWithId);
              let activityObj = {
                module: 'maintenance',
                page: 'maintenancevehicletrackerIn',
                collection: 'vehicleInTracker',
                action: 'create',

              };
              dataWithId['vehicleValue'] = dataWithId.selectedVehicle
              dataWithId['date'] = dataWithId.returnDate;
              await this.odometerService.updateVehicleMaster(dataWithId, 'create', activityObj);
              // this.updateVehicleIssueEntry(dataWithId);
            }
          });
          this.toasterService.closeLoader();
          this.toasterService.success('vehicle Tracker Created');
          return true;
        })
        .catch(error => {
          console.error('creatVehicleTracker error', error);
          this.toasterService.showToasterWithAction(
            'Vehicle Tracker Creation Failed',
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
  }
  // async createVehicleIn(vehicleId: string, formData: any) {
  //   this.toasterService.showLoader('Creating...');
  //   const activityObj = {
  //     module: 'maintenance',
  //     page: 'maintenanceVehicleTracker',
  //     action: 'create',
  //     title: formData.id,
  //   };

  //   await this.vehicleMasterService.getVehicleMaster(formData.selectedVehicle).then((data) => {

  //     if (data) {
  //       const vehicleMaster_old = data as VehicleMaster
  //       const vehicleMaster_updated = data as VehicleMaster

  //       vehicleMaster_updated.vehicleStatus = "Idle"

  //       console.log("vehicleMaster", vehicleMaster_updated);

  //       return this.vehicleMasterService.updateVehicleMaster(formData.selectedVehicle, vehicleMaster_updated, vehicleMaster_updated, vehicleMaster_old)

  //     }
  //     return true
  //   })

  //   await this.getVehicleTracker(vehicleId).then((data) => {
  //     console.log("vehicleData", vehicleId);

  //     if (data) {
  //       const trackerData = data as VehicleTracker;

  //       // Modify the local object
  //       trackerData.type = "vehicleIn";
  //       console.log("trackerData.status", trackerData);

  //       // return null
  //       return this.updateVehicleTracker(vehicleId, trackerData);
  //     }
  //     return null
  //   })
  //   return this.backendService.addDocumentNew('vehicleTracker', formData, activityObj)
  //     .then((documentReference: DocumentReference) => {
  //       // the documentReference provides access to the newly created document
  //       console.log('vehicleTracker success', documentReference);
  //       this.toasterService.closeLoader();
  //       this.toasterService.success('vehicle Tracker Created');
  //       return true;
  //     })
  //     .catch(error => {
  //       console.error('creatVehicleTracker error', error);
  //       this.toasterService.showToasterWithAction(
  //         'Vehicle Tracker Creation Failed',
  //         'Ok'
  //       );
  //       return false;
  //     });

  // }

  getCurrentRecord(vehicleId: string) {
    let query = [where('selectedVehicle', '==', vehicleId)]
    return this.vehicleTracker$ = this.backendService.getCollection(
      'vehicleOutTracker', query
    );
  }

  getAllVehicleTracker(type?: string) {
    if (type === 'In-service') {
      let query = [where('status', '==', 'In-service'), where('type', '==', 'vehicleOut'), where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)]
      return this.vehicleTracker$ = this.backendService.getCollection(
        'vehicleTracker', query
      );
    }
    if (type === 'Idle') {
      let query = [where('status', '==', 'Idle'), where('type', '==', 'vehicleIn'), where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)]
      return this.vehicleTracker$ = this.backendService.getCollection(
        'vehicleTracker', query
      );
    }
    if (type === 'Available') {
      let query = [where('status', '==', 'Available'), where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)]
      return this.vehicleTracker$ = this.backendService.getCollection(
        'vehicleTracker', query
      );
    }
    if (type === 'vehicleOut') {
      let query = [where('type', '==', 'vehicleOut'), where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)]
      return this.vehicleTracker$ = this.backendService.getCollection(
        'vehicleTracker', query
      );
    }
    if (type === 'vehicleIn') {
      let query = [where('type', '==', 'vehicleIn'), where('status', '==', 'In-service'), where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)]
      return this.vehicleTracker$ = this.backendService.getCollection(
        'vehicleTracker', query
      );
    }
    return this.vehicleTracker$ = this.backendService.getCollection(
      'vehicleTracker'
    );

  }
  getAllVehicleOut(type?: string) {
    if (type == "null") {
      let query = [where('inRefId', "==", null)]
      return this.vehicleTracker$ = this.backendService.getCollection(
        'vehicleOutTracker', query
      );
    }
    return this.vehicleTracker$ = this.backendService.getCollection(
      'vehicleOutTracker'
    );
  }
  getAllVehicleIn(type?: string) {
    return this.vehicleTracker$ = this.backendService.getCollection(
      'vehicleInTracker'
    );
  }

  getVehicleTracker(docId: string) {
    // let query = [where('id', '==', docId)]
    return this.backendService.getDocument('vehicleTracker', docId)
  }
  getVehicleOut(docId: string) {
    // let query = [where('id', '==', docId)]
    return this.backendService.getDocument('vehicleOutTracker', docId)
  }
  getVehicleIn(docId: string) {
    // let query = [where('id', '==', docId)]
    return this.backendService.getDocument('vehicleInTracker', docId)
  }

  async updateVehicleTracker(
    id: string,
    formData: VehicleTracker,
    newactivityObjData?: any,
    currentactivityObjData?: any
  ) {
    console.log('updateMaintenanceServiceEntry', formData, id);
    this.toasterService.showLoader('Updating...');

    const activityObj = {
      module: 'maintenance',
      page: 'maintenanceVehicleTracker',
      action: 'update',
      title: formData.refId,
      documentId: id,
    };

    const activityCompareData = {
      newactivityObjData,
      currentactivityObjData
    }

    return this.backendService
      .updateDocumentNew('vehicleTracker', id, formData, activityObj, activityCompareData)
      .then((documentReference: any) => {
        console.log('Maintenance Vehicle Tracker success');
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
              page: 'maintenanceVehicleTracker',
              collection: 'vehicleTracker',
              action: 'update',
            };
            dataWithId['vehicleValue'] = dataWithId.selectedVehicle
            dataWithId['date'] = dataWithId.dropOffDate;
            this.odometerService.updateVehicleMaster(dataWithId, 'update', activityObj);
            // this.updateVehicleIssueEntry(dataWithId);
          }
        });
        this.toasterService.closeLoader();
        this.toasterService.success('Maintenance Vehicle Tracker Updated');
        return true;
      })
      .catch(error => {
        console.error('Maintenance Vehicle Tracker error', error);
        this.toasterService.showToasterWithAction(
          'Maintenance Vehicle Tracker Update Failed',
          'Ok'
        );
        return false;
      });
  }
  async updateVehicleOut(

    id: string,
    formData: VehicleOut,
    newactivityObjData?: any,
    currentactivityObjData?: any
  ) {
    console.log('updateMaintenanceServiceEntry', formData, id);
    this.toasterService.showLoader('Updating...');

    const activityObj = {
      module: 'maintenance',
      page: 'maintenanceVehicleTracker',
      action: 'update',
      title: formData.refId,
      documentId: id,
    };

    const activityCompareData = {
      newactivityObjData,
      currentactivityObjData
    }

    return this.backendService
      .updateDocumentNew('vehicleOutTracker', id, formData, activityObj, activityCompareData)
      .then(async (documentReference: any) => {
        console.log('Maintenance Vehicle Tracker success');

        getDoc(documentReference).then(async (docSnapshot: any) => {
          if (docSnapshot.exists()) {
            const dataWithId = {
              id: docSnapshot.id,
              ...docSnapshot.data(),
            };
            console.log("documentReference dataWithId", dataWithId);
            let activityObj = {
              module: 'maintenance',
              page: 'maintenancevehicletrackerOut',
              collection: 'vehicleOutTracker',
              action: 'create',

            };
            dataWithId['vehicleValue'] = dataWithId.selectedVehicle
            dataWithId['date'] = dataWithId.sentDate;
            await this.odometerService.updateVehicleMaster(dataWithId, 'update', activityObj);
            // this.updateVehicleIssueEntry(dataWithId);
          }
        });

        let updateData = { 'vehicleStatus': 'In-service' };

        // return this.vehicleMasterService.updateVehicleMaster(formData.selectedVehicle, vehicleMaster_updated, vehicleMaster_old, vehicleMaster_updated)
        await this.backendService.updateSpecificKeyDocument('vehicleMaster', formData?.selectedVehicle, updateData)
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
              page: 'maintenanceVehicleTracker',
              collection: 'vehicleOutTracker',
              action: 'update',
            };
            dataWithId['vehicleValue'] = dataWithId.selectedVehicle
            dataWithId['date'] = dataWithId.dropOffDate;
            this.odometerService.updateVehicleMaster(dataWithId, 'update', activityObj);
            // this.updateVehicleIssueEntry(dataWithId);
          }
        });
        this.toasterService.closeLoader();
        this.toasterService.success('Maintenance Vehicle Tracker Updated');
        return true;
      })
      .catch(error => {
        console.error('Maintenance Vehicle Tracker error', error);
        this.toasterService.showToasterWithAction(
          'Maintenance Vehicle Tracker Update Failed',
          'Ok'
        );
        return false;
      });
  }
  async updateVehicleIn(
    id: string,
    formData: VehicleIn,
    newactivityObjData?: any,
    currentactivityObjData?: any
  ) {
    console.log('updateMaintenanceServiceEntry', formData, id);
    this.toasterService.showLoader('Updating...');

    const activityObj = {
      module: 'maintenance',
      page: 'maintenanceVehicleTracker',
      action: 'update',
      title: formData.refId,
      documentId: id,
    };

    const activityCompareData = {
      newactivityObjData,
      currentactivityObjData
    }

    return this.backendService
      .updateDocumentNew('vehicleInTracker', id, formData, activityObj, activityCompareData)
      .then((documentReference: any) => {
        console.log('Maintenance Vehicle Tracker success');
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
              page: 'maintenanceVehicleTrackerIn',
              collection: 'vehicleInTracker',
              action: 'update',
            };
            dataWithId['vehicleValue'] = dataWithId.selectedVehicle
            dataWithId['date'] = dataWithId.returnDate;
            this.odometerService.updateVehicleMaster(dataWithId, 'update', activityObj);
            // this.updateVehicleIssueEntry(dataWithId);
          }
        });
        this.toasterService.closeLoader();
        this.toasterService.success('Maintenance Vehicle Tracker Updated');
        return true;
      })
      .catch(error => {
        console.error('Maintenance Vehicle Tracker error', error);
        this.toasterService.showToasterWithAction(
          'Maintenance Vehicle Tracker Update Failed',
          'Ok'
        );
        return false;
      });
  }

  async deleteVehicleTracker(element: any, collectionName: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'maintenance',
      page: 'maintenanceVehicleTracker',
      action: 'delete',
      title: element.selectedVehicle,
      documentId: element.id,
    };
    return this.backendService
      .deleteDocumentNew(collectionName, element.id, activityObj)
      .then(() => {
        console.log('Maintenance Vehicle Tracker success');
        this.toasterService.closeLoader();
        this.toasterService.success('Maintenance Vehicle Tracker Deleted');
        return true;
      })
      .catch(error => {
        console.error('Maintenance Vehicle Tracker error', error);
        this.toasterService.showToasterWithAction(
          error || 'Maintenance Vehicle Tracker Failed',
          'Ok'
        );
        return false;
      });
  }

  async deleteVehicleOut(element: any, isOdometerMatch: any) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'maintenance',
      page: 'maintenanceVehicleTracker',
      action: 'delete',
      title: element.selectedVehicle,
      documentId: element.id,
    };

    const AID = localStorage.getItem('AID');
    const collectionPath = `accounts/${AID}/vehicleOutTracker`;
    const docSnapshot = await getDoc(doc(this.db, collectionPath, element.id));
    if (docSnapshot.exists()) {
      const dataWithId: any = {
        id: docSnapshot.id,
        ...docSnapshot.data(),
      };
      console.log("dataWithId", dataWithId);
      dataWithId['vehicleValue'] = dataWithId.selectedVehicle
      dataWithId['date'] = dataWithId.sentDate;

      if (isOdometerMatch) {
        await this.odometerService.updateVehicleMaster(dataWithId, 'delete', activityObj);
      }
    }


    let updateData = { 'vehicleStatus': 'Idle' };

    // return this.vehicleMasterService.updateVehicleMaster(formData.selectedVehicle, vehicleMaster_updated, vehicleMaster_old, vehicleMaster_updated)
    await this.backendService.updateSpecificKeyDocument('vehicleMaster', element.selectedVehicle, updateData)

    return this.backendService
      .deleteDocumentNew('vehicleOutTracker', element.id, activityObj)
      .then(() => {
        console.log('Maintenance Vehicle Tracker success');
        this.toasterService.closeLoader();
        this.toasterService.success('Maintenance Vehicle Tracker Deleted');
        return true;
      })
      .catch(error => {
        console.error('Maintenance Vehicle Tracker error', error);
        this.toasterService.showToasterWithAction(
          error || 'Maintenance Vehicle Tracker Failed',
          'Ok'
        );
        return false;
      });
  }
  async deleteVehicleIn(element: any, isOdometerMatch: any) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'maintenance',
      page: 'maintenanceVehicleTracker',
      action: 'delete',
      title: element.selectedVehicle,
      documentId: element.id,
    };

    const AID = localStorage.getItem('AID');
    const collectionPath = `accounts/${AID}/vehicleInTracker`;
    const docSnapshot = await getDoc(doc(this.db, collectionPath, element.id));
    if (docSnapshot.exists()) {
      const dataWithId: any = {
        id: docSnapshot.id,
        ...docSnapshot.data(),
      };
      console.log("dataWithId", dataWithId);
      dataWithId['vehicleValue'] = dataWithId.selectedVehicle
      dataWithId['date'] = dataWithId.returnDate;

      if (isOdometerMatch) {
        await this.odometerService.updateVehicleMaster(dataWithId, 'delete', activityObj);
      }
    }

    return this.backendService
      .deleteDocumentNew('vehicleInTracker', element.id, activityObj)
      .then(() => {
        console.log('Maintenance Vehicle Tracker success');
        this.toasterService.closeLoader();
        this.toasterService.success('Maintenance Vehicle Tracker Deleted');
        return true;
      })
      .catch(error => {
        console.error('Maintenance Vehicle Tracker error', error);
        this.toasterService.showToasterWithAction(
          error || 'Maintenance Vehicle Tracker Failed',
          'Ok'
        );
        return false;
      });
  }

  async changeVehicleInRef(id: string) {

    // this.tyreRetread = this.getTyreRetreadingOutByTyreId(tyreid)?.subscribe((data) => {
    //   return data
    // })

    let updatedData = { 'inRefId': null }
    return await this.backendService.updateSpecificKeyDocument('vehicleOutTracker', id, updatedData);
  }
}
