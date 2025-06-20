import { Injectable } from '@angular/core';
import { FileUpload } from '../interfaces/file-upload';
import { BackendService } from './backend.service';
import { ToasterService } from './toaster.service';
import { DocumentData, DocumentReference } from '@angular/fire/firestore';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class ScheduleService {
  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {}

  createSchedule(formData: any){
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'report',
      page: 'schedule',
      action: 'create',
      title: formData.id,
    };
    return this.backendService
      .addDocumentNew('schedule', formData,activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        this.toasterService.closeLoader();
        this.toasterService.success('Schedule Successfully');
        return true;
      })
      .catch(error => {
        console.error('creatVehicleTypeMaster error', error);
        this.toasterService.showToasterWithAction(
          'Schedule Failed',
          'Ok'
        );
        return false;
      });
  }

  createtripSchedule(formData: any){
    this.toasterService.showLoader('Creating...');
    console.log('formData',formData);
    const activityObj = {
      module: 'trip',
      page: 'schedule',
      action: 'create',
      title: formData.id,
    };
    return this.backendService
      .addDocumentNew('schedule', formData,activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        this.toasterService.closeLoader();
        this.toasterService.success('Schedule Successfully');
        return true;
      })
      .catch(error => {
        this.toasterService.showToasterWithAction(
          'Schedule Failed',
          'Ok'
        );
        return false;
      });
  }

  async updateSchedule(
    id: string,
    formData: any
  ) {
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'trip',
      page: 'schedule',
      action: 'update',
      title: 'update schedule',
      documentId: id,
    };
    return this.backendService
      .updateDocumentNew('schedule', id, formData, activityObj)
      .then(() => {
        this.toasterService.closeLoader();
        this.toasterService.success('schedule Updated');
        return true;
      })
      .catch(error => {
        console.error('schedule error', error);
        this.toasterService.showToasterWithAction(
          'schedule Update Failed',
          'Ok'
        );
        return false;
      });
  }

  getScheduleInformation() {
    return  this.backendService.getCollection('schedule');
  }

}
