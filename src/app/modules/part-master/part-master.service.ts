import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference, where, orderBy } from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';
import { PartMaterialMaster } from 'src/app/shared/interfaces/part-master';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class PartMasterService {
  unitsOfMeasurement$: Observable<DocumentData[]>;
  partMaster$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.getUnitOfMeasurement();
  }

  // unit of measurement
  /**
   * Gets the data for units of measurement
   * @returns Observable of documents
   *
   * */
  getUnitOfMeasurement() {
    this.unitsOfMeasurement$ = this.backendService
      .getCollection('unitOfMeasurement')
      .pipe(
        map((data: DocumentData[]) => {
          return data.sort((a, b) => a['value'].localeCompare(b['value']));
        })
      );
  }

  // create partMaterialMaster
  /**
   * Creates a new Part Material Master
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createPartMaster(formData: PartMaterialMaster) {
    console.log("formDAta", formData);

    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'partMaterial',
      action: 'create',
      title: formData.partName,
    };
    console.log(" formData.partName", formData.partName);
    //check if duplicate part name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'partMaterialMaster',
    //   'partName',
    //   formData.partName
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Part/Material Creation Failed: Duplicate Part/Material Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    // //check if duplicate part number exists
    // if (formData.partNo !== null) {
    //   const noExists = await this.backendService.checkUniqueKeyWhileCreate(
    //     'partMaterialMaster',
    //     'partNo',
    //     formData.partNo
    //   );
    //   if (noExists) {
    //     this.toasterService.showToasterWithAction(
    //       'Part/Material Creation Failed: Duplicate Part/Material Number',
    //       'Ok'
    //     );
    //     return false;
    //   }
    // }
    // if (formData.upc !== null) {
    //   if (formData.upc) {
    //     //check if duplicate upc exists
    //     const upcExists = await this.backendService.checkUniqueKeyWhileCreate(
    //       'partMaterialMaster',
    //       'upc',
    //       formData.upc
    //     );
    //     if (upcExists) {
    //       this.toasterService.showToasterWithAction(
    //         'Part/Material Creation Failed: Duplicate Universal Product Code',
    //         'Ok'
    //       );
    //       return false;
    //     }
    //   }
    // }
    return this.backendService
      .addDocumentNew('partMaterialMaster', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('partMaterialMaster success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Part/Material Master Created');
        return true;
      })
      .catch(error => {
        console.error('partMaterialMaster error', error);
        this.toasterService.showToasterWithAction(
          'Part/Material Master Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  // get partMaterialMaster
  /**
   * Gets the data for part/material master
   * @returns Observable of part/material master
   * */
  // getAllPartMaterialMaster() {
  //   // this.partMaster$ = this.backendService.getCollection('partMaterialMaster');
  //   // return this.partMaster$;
  //   try {
  //     const queries = [where('status', 'in', ['Active', 'Inactive'])];
  //     this.partMaster$ = this.backendService.getCollection(
  //       'partMaterialMaster', queries
  //     );
  //     return this.partMaster$;

  //   } catch (error) {

  //     throw error;

  //   }
  // }

  getAllPartMaterialMaster(type?: string) {
    try {
      const whereClauses = [
        where(
          "isSampleMode",
          "==",
          this.backendService.isSampleMode.value.isSampleMode
        )
      ];


      if (type === "Active") {
        whereClauses.push(where('status', '==', 'Active'));
      } else if (type === "both") {
        whereClauses.push(where('status', 'in', ['Active', 'Inactive']));
      }

      this.partMaster$ = this.backendService.getCollection('partMaterialMaster', [
        ...whereClauses, // Spread where conditions first
        orderBy("partName", "asc") // OrderBy must always be at the end
      ]);
      return this.partMaster$;

    } catch (error) {
      throw error;
    }
  }


  // get partMaterialMaster
  /**
   * Gets the data for a part/material master
   * @param id - The id of the part/material
   * @returns Observable of part/material
   * */
  getPartMaterialMaster(id: string) {
    return this.backendService.getDocument('partMaterialMaster', id);
  }

  // get partMaterialMaster
  /**
   * Gets the data for a part/material master
   * @param id - The id of the part/material
   * @returns Observable of part/material
   * */
  getStockIssueByVehicle(vehicleId: string) {
    let queries = [where('isSampleMode', 'in', [this.backendService.isSampleMode.value.isSampleMode, 'both']), where('vehicle', '==', vehicleId), where('outwardType', '==', 'stockIssue')];
    return this.backendService.getCollection('stockOutwardEntry', queries);
  }

  // update partMaterialMaster
  /**`
   * Updates an existing part/material master
   * @param id - The id of part/material to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updatePartMaterialMaster(id: string, formData: PartMaterialMaster,
    newactivityObjData: any,
    currentactivityObjData: any
  ) {
    console.log('updatePartMaterialMaster', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'partMaterial',
      action: 'update',
      title: formData.partName,
      documentId: id,
    };

    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData
    }


    //check if duplicate part/material name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'partMaterialMaster',
    //   'partName',
    //   formData.partName,
    //   id
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Updation Failed: Duplicate Part Material',
    //     'Ok'
    //   );
    //   return false;
    // }
    // //check if duplicate part number exists
    // const noExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'partMaterialMaster',
    //   'partNo',
    //   formData.partNo,
    //   id
    // );
    // if (noExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Part/Material Creation Failed: Duplicate Part/Material Number',
    //     'Ok'
    //   );
    //   return false;
    // }
    // if (formData.upc) {
    //   //check if duplicate upc exists
    //   const upcExists = await this.backendService.checkUniqueKeyWhileCreate(
    //     'partMaterialMaster',
    //     'upc',
    //     formData.upc
    //   );
    //   if (upcExists) {
    //     this.toasterService.showToasterWithAction(
    //       'Part/Material Creation Failed: Duplicate Universal Product Code',
    //       'Ok'
    //     );
    //     return false;
    //   }
    // }
    return this.backendService
      .updateDocumentNew('partMaterialMaster', id, formData, activityObj, activityCompareData)
      .then(() => {
        console.log('updatePartMaterialMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Part/Material Master Updated');
        return true;
      })
      .catch(error => {
        console.error('updatePartMaterialMaster error', error);
        this.toasterService.showToasterWithAction(
          'Part/Material Master Update Failed',
          'Ok'
        );
        return false;
      });
  }

  //delete partMaterialMaster
  /**
   * Deletes an existing part/material master
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  // deletePartMaterialMaster(id: string, name: string) {
  //   this.toasterService.showLoader('Deleting...');
  //   const activityObj = {
  //     module: 'master',
  //     page: 'partMaterial',
  //     action: 'delete',
  //     title: name,
  //     documentId: id,
  //   };
  //   return this.backendService
  //     .deleteDocumentNew('partMaterialMaster', id, activityObj)
  //     .then(() => {
  //       console.log('deletePartMaterialMaster success');
  //       this.toasterService.closeLoader();
  //       this.toasterService.success('Part/Material Master Deleted');
  //       return true;
  //     })
  //     .catch(error => {
  //       console.error('deletePartMaterialMaster error', error);
  //       this.toasterService.showToasterWithAction(
  //         'Part/Material Master Delete Failed',
  //         'Ok'
  //       );
  //       return false;
  //     });
  // }

  async deletePartMaterialMasterWithFlag(id: string, formData: any) {
    formData['status'] = 'Delete'
    console.log('updatePartMaterialMaster', formData, id);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'partMaterial',
      action: 'delete',
      title: formData.name,
      documentId: id,
    };

    return this.backendService
      .updateDocumentNew('partMaterialMaster', id, formData, activityObj)
      .then(() => {
        console.log('updatePartMaterialMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('partMaterialMaster Deleted');
        return true;
      })
      .catch(error => {
        console.error('updatepartMaterialMaster error', error);
        this.toasterService.showToasterWithAction(
          'Part Material Master Deleted Failed',
          'Ok'
        );
        return false;
      });
  }
}
