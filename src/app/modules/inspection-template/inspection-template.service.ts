import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference, orderBy, where } from '@angular/fire/firestore';
import { map, Observable } from 'rxjs';
import { InspectionTemplate } from 'src/app/shared/interfaces/inspection-template';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class InspectionTemplateService {
  inspectionTemplate$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.getAllInspectionTemplate();
  }

  // get inspectionTemplate
  /**
   * Gets the data for service inspection template
   * @returns Observable of inspection template
   * */
  // getAllInspectionTemplate(type?: string) {

  //   if (type && type === "active") {

  //     const queries = [where('status', '==', 'Active'), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"])]
  //     this.inspectionTemplate$ = this.backendService
  //       .getCollection('inspectionTemplate', queries)
  //       .pipe(
  //         map((data: DocumentData[]) => {
  //           return data.sort((a, b) =>
  //             a['templateName'].localeCompare(b['templateName'])
  //           );
  //         })
  //       );
  //     return this.inspectionTemplate$;

  //   }
  //   if (type && type === "both") {
  //     const queries = [where('status', 'in', ['Active', 'Inactive']), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"])]
  //     this.inspectionTemplate$ = this.backendService
  //       .getCollection('inspectionTemplate', queries)
  //       .pipe(
  //         map((data: DocumentData[]) => {
  //           return data.sort((a, b) =>
  //             a['templateName'].localeCompare(b['templateName'])
  //           );
  //         })
  //       );
  //     return this.inspectionTemplate$;
  //   }
  //   const queries = [where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"])]
  //   // this.inspectionTemplate$ = this.backendService
  //   //   .getCollection('inspectionTemplate', queries)
  //   //   .pipe(
  //   //     map((data: DocumentData[]) => {
  //   //       return data.sort((a, b) =>
  //   //         a['templateName'].localeCompare(b['templateName'])
  //   //       );
  //   //     })
  //   //   );
  //   this.inspectionTemplate$ = this.backendService
  //     .getCollection('inspectionTemplate', queries)

  //   return this.inspectionTemplate$;
  // }

  getAllInspectionTemplate(type?: string) {
    try {
      const queries = [
        where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, "both"]),
        orderBy('templateName', 'asc')
      ];

      if (type === "Active") {
        queries.push(where("status", "==", "Active"));
      } else if (type === "both") {
        queries.push(where("status", "in", ["Active", "Inactive"]));
      }

      this.inspectionTemplate$ = this.backendService
        .getCollection("inspectionTemplate", queries)
      // .pipe(
      //   map((data: DocumentData[]) =>
      //     data.sort((a, b) => a["templateName"].localeCompare(b["templateName"]))
      //   )
      // );

      return this.inspectionTemplate$;
    } catch (error) {
      throw error;
    }
  }


  // create inspectionTemplate
  /**
   * Creates a Inspection Template
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createInspectionTemplate(formData: InspectionTemplate) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'inspectionTemplate',
      action: 'create',
      title: formData.templateName,
    };
    //check if duplicate name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
      'inspectionTemplate',
      'templateName',
      formData.templateName
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Inspection Template Creation Failed: Duplicate Template Name',
        'Ok'
      );
      return false;
    }
    return this.backendService
      .addDocumentNew('inspectionTemplate', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('Inspection Template success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Inspection Template Created');
        return true;
      })
      .catch(error => {
        console.error('Inspection Template error', error);
        this.toasterService.showToasterWithAction(
          'Inspection Template Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  // get inspectionTemplate
  /**
   * Gets the data for a inspection template master
   * @param id - The id of the inspection template
   * @returns Observable of inspection template
   * */
  getInspectionTemplate(id: string) {
    return this.backendService.getDocument('inspectionTemplate', id);
  }

  // update inspectionTemplate
  /**
   * Updates an existing inspection template master
   * @param id - The id of inspection template to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updateInspectionTemplate(id: string, formData: InspectionTemplate, newactivityObjData: any,
    currentactivityObjData: any) {
    console.log('updateInspectionTemplate', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'inspectionTemplate',
      action: 'update',
      title: formData.templateName,
      documentId: id,
    };

    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData

    }
    //check if duplicate inspection template name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
      'inspectionTemplate',
      'templateName',
      formData.templateName,
      id
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Inspection Template Updation Failed: Duplicate Inspection Template Name',
        'Ok'
      );
      return false;
    }
    return this.backendService
      .updateDocumentNew('inspectionTemplate', id, formData, activityObj, activityCompareData)
      .then(() => {
        console.log('inspectionTemplate success');
        this.toasterService.closeLoader();
        this.toasterService.success('Inspection Template Updated');
        return true;
      })
      .catch(error => {
        console.error('Inspection Template error', error);
        this.toasterService.showToasterWithAction(
          'Inspection Template Update Failed',
          'Ok'
        );
        return false;
      });
  }

  //delete inspectionTemplate
  /**
   * Deletes an existing inspection template
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  deleteInspectionTemplate(id: string, name: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'master',
      page: 'inspectionTemplate',
      action: 'delete',
      title: name,
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('inspectionTemplate', id, activityObj)
      .then(() => {
        console.log('deleteInspectionTemplate success');
        this.toasterService.closeLoader();
        this.toasterService.success('Inspection Template Deleted');
        return true;
      })
      .catch(error => {
        console.error('deleteInspectionTemplate error', error);
        this.toasterService.showToasterWithAction(
          'Inspection Template Delete Failed',
          'Ok'
        );
        return false;
      });
  }

  async deleteInspectionTemplateWithFlag(id: string, formData: any) {
    formData['status'] = 'Delete';
    console.log('updateInspectionTemplate', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      // page: 'locationMaster',
      page: 'inspectionTemplate',
      action: 'delete',
      title: formData.templateName,
      documentId: id,
    };

    return this.backendService
      .updateDocumentNew('inspectionTemplate', id, formData, activityObj)
      .then(() => {
        console.log('Inspection Template success');
        this.toasterService.closeLoader();
        this.toasterService.success('Inspection Template Deleted');
        return true;
      })
      .catch(error => {
        console.error('Inspection Template error', error);
        this.toasterService.showToasterWithAction(
          'Inspection Template Deleted Failed',
          'Ok'
        );
        return false;
      });
  }
}
