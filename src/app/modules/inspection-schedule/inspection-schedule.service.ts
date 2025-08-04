import { Injectable } from '@angular/core';
import {
  DocumentData,
  DocumentReference,
  where,
} from '@angular/fire/firestore';
import { map, Observable } from 'rxjs';
import { InspectionSchedule } from 'src/app/shared/interfaces/inspection-schedule';
import { InspectionTemplate } from 'src/app/shared/interfaces/inspection-template';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class InspectionScheduleService {

  inspectionSchedule$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.getAllInspectionSchedule();
  }

  // get inspectionTemplate
  /**
   * Gets the data for service inspection template
   * @returns Observable of inspection template
   * */
  getAllInspectionSchedule() {
    this.inspectionSchedule$ = this.backendService
      .getCollection('inspectionSchedule')
      .pipe(
        map((data: DocumentData[]) => {
          return data.sort((a, b) =>
            a['templateName'].localeCompare(b['templateName'])
          );
        })
      );
    return this.inspectionSchedule$;
  }

  // create inspectionSchedule
  /**
   * Creates a Inspection Template
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createInspectionSchedule(formData: any) {
    // check if duplicate name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
      'inspectionSchedule',
      'vehicle',
      formData.vehicle
    );
    // const action = formData.action ? formData.action : 'edit';
    if (nameExists) {
      console.log('nameExists', nameExists);
      let tempData: any;
      const flag = await this.getInspectionScheduleByVehicle(formData.vehicle)
        .then(async (data: any) => {
          console.log('data', data);
          if (!data) return;
          tempData = await data;
          const activityObj = {
            module: 'master',
            page: 'inspectionSchedule',
            action: formData.action === 'delete' ? 'delete' : 'edit',
            title: formData.vehicle,
            documentId: tempData[0].id,
          };
          if (formData.action !== 'delete') {
            return this.backendService
              .updateDocumentNew(
                'inspectionSchedule',
                tempData[0].id,
                formData,
                activityObj
              )
              .then(() => {
                console.log('inspectionSchedule success');
                this.toasterService.closeLoader();
                this.toasterService.success('Inspection Templated Updated');
                return true;
              })
              .catch(error => {
                console.error('Inspection Schedule error', error);
                this.toasterService.showToasterWithAction(
                  'Inspection Schedule Update Failed',
                  'Ok'
                );
                return false;
              });
          } else {
            if (data[0].templateList) {
              const idx = data[0].templateList.findIndex(
                (template: any) => template.template === formData.templateList
              );
              if (idx > -1) {
                // data[0].templateList.splice(idx, 1);
                data[0].templateList[idx].status = "Delete"
                console.log("idx", data[0].templateList);

                // idx['status'] = 'Delete'
              }
              formData.templateList = data[0].templateList;
            }
            return this.backendService
              .updateDocumentNew(
                'inspectionSchedule',
                tempData[0].id,
                formData,
                activityObj
              )
              .then(() => {
                console.log('inspectionSchedule success', formData);
                this.toasterService.closeLoader();
                this.toasterService.success('Inspection Template Removed');
                return true;
              })
              .catch(error => {
                console.error('Inspection Schedule error', error);
                this.toasterService.showToasterWithAction(
                  'Inspection Schedule Update Failed',
                  'Ok'
                );
                return false;
              });
          }
        })
        .catch((error: any) => {
          console.log('error', error);
        });
      return await flag;
    } else {
      const activityObj = {
        module: 'master',
        page: 'inspectionSchedule',
        action: formData.action,
        title: formData.vehicle,
      };
      return this.backendService
        .addDocumentNew('inspectionSchedule', formData, activityObj)
        .then((documentReference: DocumentReference) => {
          console.log('Inspection schedule success', documentReference);
          this.toasterService.closeLoader();
          this.toasterService.success('Inspection Templated Added');
          return true;
        })
        .catch(error => {
          console.error('Inspection Schedule error', error);
          this.toasterService.showToasterWithAction(
            'Inspection Schedule Creation Failed',
            'Ok'
          );
          return false;
        });
    }
  }

  // get inspectionTemplate
  /**
   * Gets the data for a inspection template master
   * @param id - The id of the inspection template
   * @returns Observable of inspection template
   * */
  getInspectionSchedule(id: string) {
    return this.backendService.getDocument('inspectionSchedule', id);
  }

  getInspectionScheduleByVehicle(id: string) {
    const queries = [where('vehicle', '==', id)];
    return this.backendService.getDocumentsWithQuery(
      'inspectionSchedule',
      queries
    );
  }

  // update inspectionSchedule
  /**
   * Updates an existing inspection template master
   * @param id - The id of inspection template to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updateInspectionSchedule(id: string, formData: InspectionSchedule) {
    console.log('updateInspectionSchedule', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'inspectionSchedule',
      action: 'update',
      title: formData.vehicle,
      documentId: id,
    };
    // //check if duplicate inspection schedule name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'inspectionSchedule',
    //   'vehicle',
    //   formData.vehicle,
    //   id
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Inspection Schedule Updation Failed: Duplicate Inspection Schedule Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    return this.backendService
      .updateDocumentNew('inspectionSchedule', id, formData, activityObj)
      .then(() => {
        console.log('inspectionSchedule success');
        this.toasterService.closeLoader();
        this.toasterService.success('Inspection Schedule Updated');
        return true;
      })
      .catch(error => {
        console.error('Inspection Schedule error', error);
        this.toasterService.showToasterWithAction(
          'Inspection Schedule Update Failed',
          'Ok'
        );
        return false;
      });
  }

  //delete inspectionSchedule
  /**
   * Deletes an existing inspection schedule
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  deleteInspectionSchedule(id: string, name: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'master',
      page: 'inspectionSchedule',
      action: 'delete',
      title: name,
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('inspectionSchedule', id, activityObj)
      .then(() => {
        console.log('deleteInspectionSchedule success');
        this.toasterService.closeLoader();
        this.toasterService.success('Inspection Schedule Deleted');
        return true;
      })
      .catch(error => {
        console.error('deleteInspectionSchedule error', error);
        this.toasterService.showToasterWithAction(
          'Inspection Schedule Delete Failed',
          'Ok'
        );
        return false;
      });
  }
}
