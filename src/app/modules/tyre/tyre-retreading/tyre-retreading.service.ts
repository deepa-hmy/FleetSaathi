import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference, orderBy, where } from '@angular/fire/firestore';
import { map, Observable } from 'rxjs';
import { TyreRetreadingIn, TyreRetreadingOut } from 'src/app/shared/interfaces/tyre/tyre-retreading';
import { BackendService } from 'src/app/shared/services/backend.service';
import { DocAllocationService } from 'src/app/shared/services/doc-allocation.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { ValidationService } from 'src/app/shared/services/validation.service';

@Injectable({
  providedIn: 'root'
})

export class TyreRetreadingService {

  tyreRetreadingIn$: Observable<DocumentData[]>;
  tyreRetreadingOut$: Observable<DocumentData[]>;
  filteredTyres$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private validationService: ValidationService,
    private toasterService: ToasterService,
    private docService: DocAllocationService,
  ) {
    this.initialize();
  }

  initialize() {
    this.getAllTyreRetreadingOut();
  }

  //create tyreRetreadingOut
  /**
   * Creates a new tyre retreading
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  async createTyreRetreadingOut(formData: TyreRetreadingOut, tyreId: string) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Retreading Out',
      action: 'create',
      // title: formData.tyre.toString(),
      title: tyreId.toString(),
    };

    const data = await this.docService.docAllocation(
      'TyreRetread',
      formData.retreadingOutDate
    );
    //check if duplicate employee/driver name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'tyreRetreadingOut',
    //   'tyre',
    //   formData.tyreId.toString()
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Tyre Retreading Creation Failed: Duplicate Tyre',
    //     'Ok'
    //   );
    //   return false;
    // }
    if (data) {
      formData.refId = formData.refId || data;

      return this.backendService
        .addDocumentNew('tyreRetreadingOut', formData, activityObj)
        .then(async (documentReference: DocumentReference) => {
          // the documentReference provides access to the newly created document

          let updatedData = { 'status': 'RetreadOut' }
          await this.backendService.updateSpecificKey('tyreEntry', formData.tyreId, updatedData).then(() => {
            console.log("tyre status updated", updatedData);

          })


          // .then(() => {
          console.log('tyreRetreadingOut success', documentReference);
          this.toasterService.closeLoader();
          this.toasterService.success('Tyre Retreading Created');
          this.saveDocIdInFileUploadOut(documentReference);
          return true;
          // }).catch((error) => {
          //   console.error('creatTyreUpdationerror', error);
          //   this.toasterService.showToasterWithAction(
          //     'Tyre Updation Failed',
          //     'Ok'
          //   );
          //   // return false;
          // })
        })
        .catch(error => {
          console.error('creatTyreRetreading error', error);
          this.toasterService.showToasterWithAction(
            'Tyre Retreading Creation Failed',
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
  async createTyreRetreadingIn(formData: TyreRetreadingIn, tyreId: string) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Retreading In',
      action: 'create',
      // title: formData.tyre.toString(),
      title: tyreId.toString(),
    };
    //check if duplicate employee/driver name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
      'tyreRetreadingIn',
      'tyre',
      formData.tyreId.toString()
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Tyre Retreading Creation Failed: Duplicate Tyre',
        'Ok'
      );
      return false;
    }
    const data = await this.docService.docAllocation(
      'TyreRetread',
      formData.retreadingInDate
    );
    //check if duplicate employee/driver name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
    //   'tyreRetreadingOut',
    //   'tyre',
    //   formData.tyreId.toString()
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Tyre Retreading Creation Failed: Duplicate Tyre',
    //     'Ok'
    //   );
    //   return false;
    // }


      if (!data) {
    this.toasterService.showToasterWithAction(
      'No documents found for the specified page',
      'Ok'
    );
    return false;
  }

      // if (data) {
      formData.refId = formData.refId || data;


       return this.backendService
    .addDocumentNew('tyreRetreadingIn', formData, activityObj)
    .then(async (documentReference: DocumentReference) => {
      // Update tyre status
      await this.backendService.updateSpecificKey('tyreEntry', formData.tyreId, { status: 'InStock' });
          // the documentReference provides access to the newly created document

// Get existing projected life
      const tyreDoc: any = await this.backendService.getDocument('tyreEntry', formData.tyreId);
      const oldProjectedLife = Number(tyreDoc?.projectedLife || 0);
      const addedLife = Number(formData.lifeAfterRetread || 0);

      // Calculate new projected life
      const newProjectedLife = oldProjectedLife + addedLife;


         // Update projected life
      await this.backendService.updateSpecificKey('tyreEntry', formData.tyreId, {
        projectedLife: newProjectedLife
      });

       console.log(
        `✅ [CREATE] Projected Life Updated for Tyre ${formData.tyreId}: ${oldProjectedLife} + ${addedLife} = ${newProjectedLife}`
      );
    //    // ✅ 4. Wrap up
    //   this.toasterService.closeLoader();
    //   this.toasterService.success('Tyre Retreading Created & Projected Life Updated');
    //   this.saveDocIdInFileUploadIn(documentReference);
    //   return true;
    // })
          // let updatedData = { 'status': 'InStock' }
         // this.backendService.updateSpecificKey('tyreEntry', formData.tyreId, updatedData)
          // .then(() => {
          // console.log('tyreRetreadingOut success', documentReference);
          this.toasterService.closeLoader();
          this.toasterService.success('Tyre Retreading Created');
          this.saveDocIdInFileUploadIn(documentReference);
          return true;
          // }).catch((error) => {
          //   console.error('creatTyreUpdationerror', error);
          //   this.toasterService.showToasterWithAction(
          //     'Tyre Updation Failed',
          //     'Ok'
          //   );
          //   // return false;
          // })
        })
        .catch(error => {
          console.error('creatTyreRetreading error', error);
          this.toasterService.showToasterWithAction(
            'Tyre Retreading Creation Failed',
            'Ok'
          );
          return false;
        });
    //  else {
    //   this.toasterService.showToasterWithAction(
    //     'No documents found for the specified page',
    //     'Ok'
    //   );


  //     return false;
  //   }
  // }
      
}

  //get tyreRetreadingOut
  /**
   * Gets the data for tyre retreading
   * @returns Observable of documents
   * @example
   * getTyreRetreading().subscribe((document) => {
   * console.log('getTyreRetreading', document);
   * });
   *
   * */
  getAllTyreRetreadingOut(type?: string) {
    let q = [where('isSampleMode', 'in', [this.backendService.isSampleMode.value.isSampleMode, 'both'])]
    if (type && type === "both") {
      this.tyreRetreadingOut$ = this.backendService.getCollection('tyreRetreadingOut', q).pipe(
        map((docs: any[]) => docs.filter(doc => !doc.status || doc.status !== 'Delete'))
      );

      return this.tyreRetreadingOut$;
    }
    if (type && type === "unreturned") {
      // let q = [where('isRetreaded', '==', false)]
      q.push(where('isRetreaded', '==', false))

      this.tyreRetreadingOut$ = this.backendService.getCollection('tyreRetreadingOut', q).pipe(
        map((docs: any[]) => docs.filter(doc => !doc.status || doc.status !== 'Delete'))
      );
      return this.tyreRetreadingOut$;
    }

    this.tyreRetreadingOut$ = this.backendService.getCollection('tyreRetreadingOut', q);
    return this.tyreRetreadingOut$;
  }
  getAllTyreRetreadingIn() {
    let q = [where('isSampleMode', 'in', [this.backendService.isSampleMode.value.isSampleMode, 'both'])]
    // if (type && type === "both") {
    //   this.tyreRetreadingOut$ = this.backendService.getCollection('tyreRetreadingIn').pipe(
    //     map((docs: any[]) => docs.filter(doc => !doc.status || doc.status !== 'Delete'))
    //   );

    //   return this.tyreRetreadingOut$;
    // }

    this.tyreRetreadingOut$ = this.backendService.getCollection('tyreRetreadingIn', q);
    return this.tyreRetreadingOut$;
  }

  // get single tyreRetreadingOut
  /**
   * Gets the data for a tyre retreading
   * @param id - The id of the document
   * @returns Observable of document
   * @example
   * getTyreRetreading('1234567890').subscribe((document) => {
   *  console.log('getTyreRetreading', document);
   * });
   * */
  getTyreRetreadingOut(id: string) {
    return this.backendService.getDocument('tyreRetreadingOut', id);
  }

  async changeIsRetreadStatusByTyreId(id: string, status: boolean) {

    // this.tyreRetread = this.getTyreRetreadingOutByTyreId(tyreid)?.subscribe((data) => {
    //   return data
    // })

    let updatedData = { 'isRetreaded': status }
    return await this.backendService.updateSpecificKey('tyreRetreadingOut', id, updatedData);
  }
  getTyreRetreadingOutByTyreId(tyreId: string | undefined, type?: string) {
    if (!tyreId) return

    // if(type)

    let q = [where('tyreId', '==', tyreId)]
    return this.backendService.getCollection('tyreRetreadingOut', q).pipe(
      map((docs: any[]) => docs.filter(doc => !doc.status || doc.status !== 'Delete'))
    );
  }
  getTyreRetreadingIn(id: string) {
    return this.backendService.getDocument('tyreRetreadingIn', id);
  }

  //update tyreRetreadingOut
  /**
   * Updates a tyre retreading
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   * @example
   * updateTyreRetreading(formData).then((success) => {
   * console.log('updateTyreRetreading', success);
   * });
   * */

  async updateTyreRetreadingOut(id: string, tyreId: string, formData: TyreRetreadingOut, newactivityObjData?: any,
    currentactivityObjData?: any) {
    console.log('updateTyreRetreading', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Retreading Out',
      action: 'update',
      // title: formData.tyre.toString(),
      title: tyreId.toString(),
      documentId: id,
    };
    //check if duplicate employee/driver name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
      'tyreRetreadingOut',
      'tyre',
      formData.tyreId.toString(),
      id
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Tyre Retreading Updation Failed: Duplicate Location Name',
        'Ok'
      );
      return false;
    }


    let activityCompareData = {
      newactivityObjData,
      currentactivityObjData

    }

    return this.backendService
      .updateDocumentNew('tyreRetreadingOut', id, formData, activityObj, activityCompareData)
      .then(async () => {

        let updatedData = { 'status': 'RetreadOut' }
        await this.backendService.updateSpecificKey('tyreEntry', formData.tyreId, updatedData)
        // .then(() => {

        // }).catch((error) => {
        //   console.error('updateTyreEntry error', error);
        //   this.toasterService.showToasterWithAction(
        //     'Tyre Update Failed',
        //     'Ok'
        //   );
        //   // return false;
        // })
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Retreading Updated');
        return true;
      })
      .catch(error => {
        console.error('updateTyreRetreading error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Retreading Update Failed',
          'Ok'
        );
        return false;
      });
  }
  async updateTyreRetreadingIn(id: string, tyreId: string, formData: TyreRetreadingIn, newactivityObjData?: any,
    currentactivityObjData?: any) {
    // console.log('updateTyreRetreading', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Retreading In',
      action: 'update',
      // title: formData.tyre.toString(),
      title: tyreId.toString(),
      documentId: id,
    };
    //check if duplicate employee/driver name exists
    const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
      'tyreRetreadingIn',
      'tyre',
      formData.tyreId.toString(),
      id
    );
    if (nameExists) {
      this.toasterService.showToasterWithAction(
        'Tyre Retreading Updation Failed: Duplicate Location Name',
        'Ok'
      );
      return false;
    }


    const activityCompareData = {
      newactivityObjData,
      currentactivityObjData

    }

    // 🔹 Step 2: Fetch old retreading data BEFORE updating document
  const oldRetreadData: any = await this.backendService.getDocument('tyreRetreadingIn', id);
  const oldLifeAfterRetread = Number(oldRetreadData?.lifeAfterRetread || 0);

    return this.backendService
      .updateDocumentNew('tyreRetreadingIn', id, formData, activityObj, activityCompareData)
      .then(async () => {

        // let updatedData = { 'status': 'InStock' }
     await this.backendService.updateSpecificKey('tyreEntry', formData.tyreId, {
        status: 'InStock'
      });
        // if (formData.estimatedLifeAfterRetread) 

        //  Always prefer lifeAfterRetread (user-entered kms) for projectedLife
        // const projectedLifeValue = formData.lifeAfterRetread || formData.estimatedLife || null;
      const tyreDoc: any = await this.backendService.getDocument('tyreEntry', formData.tyreId);
      const oldProjectedLife = Number(tyreDoc?.projectedLife || 0);
    const newLifeAfterRetread = Number(formData.lifeAfterRetread || 0);


     // 🧮 Step 6: Apply correct formula
      let newProjectedLife = oldProjectedLife - oldLifeAfterRetread + newLifeAfterRetread;

      // 🚫 Prevent negative values
      if (newProjectedLife < 0) newProjectedLife = 0;

      // ✅ Step 3: Fetch old retreading-in data (before update)
      // const oldRetreadData: any = await this.backendService.getDocument('tyreRetreadingIn', id);
      // const oldLifeAfterRetread = Number(oldRetreadData?.lifeAfterRetread || 0);
      // const newLifeAfterRetread = Number(formData.lifeAfterRetread || 0);

      // 🧮 Step 4: Correct formula
      // Subtract old life and add new life to projected life
      // const newProjectedLife = oldProjectedLife - oldLifeAfterRetread + newLifeAfterRetread;

     // ✅ Step 7: Update projected life
      await this.backendService.updateSpecificKey('tyreEntry', formData.tyreId, {
        projectedLife: newProjectedLife
      });

     
      console.log(
        `✅ Projected Life Updated for Tyre: ${oldProjectedLife} - ${oldLifeAfterRetread} + ${newLifeAfterRetread} = ${newProjectedLife}`
      );
      console.log(`🔁 Updated tyreEntry document for ID: ${formData.tyreId}`);
        // if (projectedLifeValue && formData.tyreId) {
        //   const updatedData = { projectedLife: projectedLifeValue };

        //   await this.validationService.updateSpecificKeyDocumentOfVehicle('tyreEntry', formData.tyreId, updatedData)
        //     .then(() => {
        //       console.log("Firestore 'projectedLife' updated correctly:", updatedData);
        //     })
        //     .catch((err) => {
        //       console.error("Firestore update failed:", err);
        //     });
        // } else {
        //   console.warn("No valid projectedLife or tyreId found for update");
        // }


        // }).catch((error) => {
        //   console.error('updateTyreEntry error', error);
        //   this.toasterService.showToasterWithAction(
        //     'Tyre Update Failed',
        //     'Ok'
        //   );
        //   // return false;
        // })
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Retreading Updated');
        return true;
      })
      .catch(error => {
        console.error('updateTyreRetreading error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Retreading Update Failed',
          'Ok'
        );
        return false;
      });
  }

  // delete a tyreRetreadingOut
  /**
   * Deletes a tyre retreading
   * @param id - The id of the document
   * @returns boolean - true if successful, false if failed
   * */

  async deleteTyreRetreadingOut(id: string, vehicle: string) {
    console.log('deleteTyreRetreading', id);
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Retreading',
      action: 'delete',
      title: vehicle.toString(),
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('tyreRetreadingOut', id, activityObj)
      .then(() => {
        console.log('deleteTyreRetreading success');
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Retreading Deleted');
        return true;
      })
      .catch(error => {
        console.error('deleteTyreRetreading error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Retreading Deletion Failed',
          'Ok'
        );
        return false;
      });
  }
  async deleteTyreRetreadingIn(id: string, formData: any) {
    console.log('deleteTyreRetreading', id, formData);
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Retreading',
      action: 'delete',
      title: formData.toString(),
      documentId: id,
    };


    try {
    // 🔹 Step 1: Fetch the existing retreading record before deletion
    const retreadDoc: any = await this.backendService.getDocument('tyreRetreadingIn', id);
    if (!retreadDoc) {
      this.toasterService.showToasterWithAction(
        'Tyre Retreading record not found',
        'Ok'
      );
      return false;
    }


     const deletedLife = Number(retreadDoc?.lifeAfterRetread || 0);

    // 🔹 Step 2: Fetch the tyre entry to adjust Projected Life
    const tyreDoc: any = await this.backendService.getDocument('tyreEntry', formData.tyreId);
    if (!tyreDoc) {
      this.toasterService.showToasterWithAction(
        'Tyre entry not found in Assets',
        'Ok'
      );
      return false;
    }

      const oldProjectedLife = Number(tyreDoc?.projectedLife || 0);
    let newProjectedLife = oldProjectedLife - deletedLife;
    if (newProjectedLife < 0) newProjectedLife = 0; // Prevent negative values

    // 🔹 Step 3: Delete the retreading document
    await this.backendService.deleteDocumentNew('tyreRetreadingIn', id, activityObj);

    // 🔹 Step 4: Update the tyre entry with recalculated Projected Life & status
    await this.backendService.updateSpecificKey('tyreEntry', formData.tyreId, {
      projectedLife: newProjectedLife,
      status: 'RetreadOut'
    });
     console.log(
      `🗑️ Deleted Tyre Retreading In for tyreId ${formData.tyreId}: ${oldProjectedLife} - ${deletedLife} = ${newProjectedLife}`
    );

    // return this.backendService
    //   .deleteDocumentNew('tyreRetreadingIn', id, activityObj)
    //   .then(async () => {
    //     console.log('deleteTyreRetreading success');
    //     let updatedData = { 'status': 'RetreadOut' }
    //     await this.backendService.updateSpecificKey('tyreEntry', formData.tyreId, updatedData)
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Retreading Deleted');
        return true;
      // })

      } catch (error) {
    console.error('❌ deleteTyreRetreadingIn error', error);
    this.toasterService.showToasterWithAction(
      'Tyre Retreading Deletion Failed',
      'Ok'
    );
    return false;
  }
}
  //     .catch(error => {
  //       console.error('deleteTyreRetreading error', error);
  //       this.toasterService.showToasterWithAction(
  //         'Tyre Retreading Deletion Failed',
  //         'Ok'
  //       );
  //       return false;
  //     });
  // }

  async deleteTyreRetreadingWithFlagOut(id: string, formData: any, tyreId: string) {
    formData['status'] = 'Delete';
    console.log('deleteTyreRetreading', formData, id);
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'tyre',
      page: 'Tyre Retreading',
      action: 'delete',
      // title: formData.vehicle.toString(),
      title: tyreId.toString(),
      documentId: id,
    };

    return this.backendService
      .updateDocumentNew('tyreRetreadingOut', id, formData, activityObj)
      .then(async () => {

        let updatedData = { 'status': 'InStock' }
        await this.backendService.updateSpecificKey('tyreEntry', formData.tyreId, updatedData)
        // .then(() => {

        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Retreading Updated');
        return true;
        // }).catch((error) => {
        //   console.error('updateTyreEntry error', error);
        //   this.toasterService.showToasterWithAction(
        //     'Tyre Update Failed',
        //     'Ok'
        //   );
        //   // return false;
        // })
        console.log('tyreRetreadingOut success');
        this.toasterService.closeLoader();
        this.toasterService.success('Tyre Retreading Deleted');
        return true;
      })
      .catch(error => {
        console.error('Tyre Retreading error', error);
        this.toasterService.showToasterWithAction(
          'Tyre Retreading Deleted Failed',
          'Ok'
        );
        return false;
      });
  }

  saveDocIdInFileUploadOut(doc: any) {
    this.getTyreRetreadingOut(doc.id)
      .then((scm: DocumentData | any) => {
        const tempArray: any = [];
        scm.afterFix.map(async (x: any) => {
          await tempArray.push(x);
        });
        scm.beforeFix.map(async (x: any) => {
          await tempArray.push(x);
        });
        this.backendService.updateMultiple('fileUpload', doc.id, tempArray);
      })
      .catch(error => {
        return error;
      });
  }
  saveDocIdInFileUploadIn(doc: any) {
    this.getTyreRetreadingIn(doc.id)
      .then((scm: DocumentData | any) => {
        const tempArray: any = [];
        if (scm.afterFix) {
          scm.afterFix.map(async (x: any) => {
            await tempArray.push(x);
          });
        }
        if (scm.beforeFix) {
          scm.beforeFix.map(async (x: any) => {
            await tempArray.push(x);
          });
        }
        if (tempArray.length > 0) {
          this.backendService.updateMultiple('fileUpload', doc.id, tempArray);
        }
      })
      .catch(error => {
        return error;
      });
  }

  // get filtered tyreEntry
  /**
   * Gets the data for tyreEntry based on locationType
   * @param queries - The condition to apply
   * @returns Observable of documents
   *
   * */
  getFilteredTyres(type?: string) {
    const locationType = ['warehouse'];

    const queries: any = [
      where('locationType', 'in', locationType),
      where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']),
      // where('locationType', 'in', locationType),
      // where('tyreStatus', '==', 'Active'),
      where('isRemouldable', '==', true),

      // orderBy('tyreId', 'asc')

    ];

    if (type === "Active")
      queries.push(where('tyreStatus', '==', 'Active'))
    else if (type === "both")
      queries.push(where('tyreStatus', 'in', ['Active', 'Inactive']))

    queries.push(orderBy('tyreId', 'asc'))
    this.filteredTyres$ = this.backendService.getCollection(
      'tyreEntry',
      queries
    )
    return this.filteredTyres$;
  }
}
