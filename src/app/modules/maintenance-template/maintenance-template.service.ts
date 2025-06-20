import { W } from '@angular/cdk/keycodes';
import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference, orderBy, where } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { MaintenanceTemplate } from 'src/app/shared/interfaces/maintenance-template';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class MaintenanceTemplateService {
  maintenanceTemplate$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.getAllMaintenanceTemplate();
  }

  // get maintenanceTemplate
  /**
   * Gets the data for service maintenance template
   * @returns Observable of maintenance template
   * */
  // getAllMaintenanceTemplate() {
  //   this.maintenanceTemplate$ = this.backendService.getCollection(
  //     'maintenanceTemplate'
  //   );
  //   return this.maintenanceTemplate$;
  // }

  // getAllMaintenanceTemplate(type?: string) {
  //   let query = [where('status', 'in', ['Active', 'Inactive']),where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)];
  //   this.maintenanceTemplate$ = this.backendService.getCollection(
  //     'maintenanceTemplate', query
  //   );
  //   if (type == 'Active') {
  //     let query = [where('status', '==', 'Active'), where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)];
  //     this.maintenanceTemplate$ = this.backendService.getCollection(
  //       'maintenanceTemplate', query
  //     );
  //   }
  //   return this.maintenanceTemplate$;
  // }

  getAllMaintenanceTemplate(type?: string) {
    try {
      const queries = [where('isSampleMode', 'in', [this.backendService.isSampleMode.value.isSampleMode, "both"]), orderBy('templateName', 'asc')];

      if (type === 'Active') {
        queries.push(where('status', '==', 'Active'));
      } else if (type === 'both') {
        queries.push(where('status', 'in', ['Active', 'Inactive']));
      }

      this.maintenanceTemplate$ = this.backendService.getCollection(
        'maintenanceTemplate',
        queries
      );

      return this.maintenanceTemplate$;
    } catch (error) {
      console.error("Error fetching maintenance templates:", error);
      throw error;
    }
  }


  // create maintenanceTemplate
  /**
   * Creates a Maintenance Template
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createMaintenanceTemplate(formData: MaintenanceTemplate) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'maintenanceTemplate',
      action: 'create',
      title: formData.templateName,
    };
    formData['templateName'] = formData.templateName.toUpperCase().trim();
    //check if duplicate name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
      'maintenanceTemplate',
      'templateName',
      formData.templateName
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Maintenance Template Creation Failed: Duplicate Template Name',
        'Ok'
      );
      return false;
    }
    console.log("formData.templateName", formData);

    return this.backendService
      .addDocumentNew('maintenanceTemplate', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('Maintenance Template success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Maintenance Template Created');
        return true;
      })
      .catch(error => {
        console.error('Maintenance Template error', error);
        this.toasterService.showToasterWithAction(
          'Maintenance Template Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  // get maintenanceTemplate
  /**
   * Gets the data for a maintenance template master
   * @param id - The id of the maintenance template
   * @returns Observable of maintenance template
   * */
  getMaintenanceTemplate(id: string) {
    return this.backendService.getDocument('maintenanceTemplate', id);
  }

  // update maintenanceTemplate
  /**
   * Updates an existing maintenance template master
   * @param id - The id of maintenance template to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updateMaintenanceTemplate(id: string, formData: MaintenanceTemplate,
    newactivityObjData: any, currentactivityObjData: any) {
    console.log('updateMaintenanceTemplate', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'maintenanceTemplate',
      action: 'update',
      title: formData.templateName,
      documentId: id,
    };

    let activityCompareData = {
      newactivityObjData, currentactivityObjData
    }

    //check if duplicate maintenance template name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
      'maintenanceTemplate',
      'templateName',
      formData.templateName,
      id
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Maintenance Template Updation Failed: Duplicate Maintenance Template Name',
        'Ok'
      );
      return false;
    }
    return this.backendService
      .updateDocumentNew('maintenanceTemplate', id, formData,
        activityObj, activityCompareData)
      .then(() => {
        console.log('maintenanceTemplate success');
        this.toasterService.closeLoader();
        this.toasterService.success('Maintenance Template Updated');
        return true;
      })
      .catch(error => {
        console.error('Maintenance Template error', error);
        this.toasterService.showToasterWithAction(
          'Maintenance Template Update Failed',
          'Ok'
        );
        return false;
      });
  }

  //delete maintenanceTemplate
  /**
   * Deletes an existing maintenance template
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  // deleteMaintenanceTemplate(id: string, formData: string) {
  //   this.toasterService.showLoader('Deleting...');
  //   const activityObj = {
  //     module: 'master',
  //     page: 'maintenanceTemplate',
  //     action: 'delete',
  //     title: name,
  //     documentId: id,
  //   };
  //   return this.backendService
  //     .deleteDocumentNew('maintenanceTemplate', id, activityObj)
  //     .then(() => {
  //       console.log('deleteMaintenanceTemplate success');
  //       this.toasterService.closeLoader();
  //       this.toasterService.success('Maintenance Template Deleted');
  //       return true;
  //     })
  //     .catch(error => {
  //       console.error('deleteMaintenanceTemplate error', error);
  //       this.toasterService.showToasterWithAction(
  //         'Maintenance Template Delete Failed',
  //         'Ok'
  //       );
  //       return false;
  //     });
  // }



  async deleteMaintenanceTemplate(id: string, formData: any) {
    formData['status'] = 'Delete'
    console.log('updateServiceCategoryMaster', formData, id);
    this.toasterService.showLoader('Updating...');

    const activityObj = {
      module: 'master',
      page: 'maintenanceTemplate',
      action: 'delete',
      title: formData.itemName,
      documentId: id,
    };

    return this.backendService
      .updateDocumentNew('maintenanceTemplate', id, formData, activityObj)
      .then(() => {
        this.toasterService.closeLoader();
        this.toasterService.success('Maintenance Template Deleted');
        return true;
      })
      .catch(error => {
        console.error('Maintenance Template error', error);
        this.toasterService.showToasterWithAction(
          'Maintenance Template Deleted Failed',
          'Ok'
        );
        return false;
      });
  }

}
