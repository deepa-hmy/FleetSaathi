import { Injectable, inject } from '@angular/core';
import {
  DocumentData,
  DocumentReference,
  Firestore,
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  getDoc,
  where,
  documentId,
} from '@angular/fire/firestore';
import { Functions } from '@angular/fire/functions';
import { Observable, map } from 'rxjs';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { ReportIssueEntry } from 'src/app/shared/interfaces/reoprt-issue-entry';
import { BackendService } from 'src/app/shared/services/backend.service';
import { DocAllocationService } from 'src/app/shared/services/doc-allocation.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { switchMap } from 'rxjs';
@Injectable({
  providedIn: 'root',
})
export class ReportIssueEntryService {
  reportIssueEntry$: Observable<DocumentData[]>;
  db: Firestore = inject(Firestore); // inject Cloud Firestore
  functions: Functions = inject(Functions);
  faultTypes$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService,
    private docService: DocAllocationService
  ) {
    this.reportIssueEntry$ = this.getAllReportIssueEntry();
    this.getFaultTypes();
  }

  // get faultTypes
  /**
   * Gets the data for Report Issue Entry
   * @returns Observable of Report Issue Entry
   * */
  getFaultTypes(faultCategoryId: any = null) {
    console.log("faultCategoryId", faultCategoryId);
    let queries;
    if (faultCategoryId != null) {
      console.log("if faultCategoryId");

      queries = [orderBy("faultType", "asc"), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both']), where('categoryId', '==', faultCategoryId)];
    }
    else {
      console.log("faultCategoryId else");
      queries = [orderBy("faultType", "asc"), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
    }
    // this.faultTypes$ = this.backendService.getCollection('faultType',queries);
    this.faultTypes$ = this.backendService.getCollection('faultItems', queries);
    return this.faultTypes$;
  }

  // get faultTypes By Faults Id
  /**
   * Gets the data for Report Issue Entry
   * @returns Observable of Report Issue Entry
   * */
  getFaultTypesById(faultId: any = null) {
    console.log("faultCategoryId", faultId);
    let queries = [where(documentId(), '==', faultId)];
    // this.faultTypes$ = this.backendService.getCollection('faultType',queries);
    this.faultTypes$ = this.backendService.getCollection('faultItems', queries);
    return this.faultTypes$;
  }

  // create reportIssueEntry
  /**
   * Creates a new report issue entry
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */

  async createReportIssueEntry(formData: ReportIssueEntry) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'vehicleIssueEntry',
      action: 'create',
      title: formData.selectedVehicle,
    };
    try {
      console.log("SERVICE RECEIVED formData", formData);
      console.log("SERVICE refDate", formData.refDate);
      console.log("SERVICE refId BEFORE docAllocation", formData.refId);


      const data = await this.docService.docAllocation(
        'faults',
        formData.refDate
      ); console.log("docAllocation RESULT", data);
      console.log('data', data);
      if (data) {
        formData.refId = formData.refId || data;
        console.log("FINAL refId USED FOR SAVE", formData.refId);
        const q = query(
          collection(this.db, 'vehicleIssueEntry'),
          orderBy('refDate', 'desc'),
          limit(1)
        );
        const querySnapshot = await getDocs(q);
        const lastRecord: any =
          querySnapshot && querySnapshot.docs && querySnapshot.docs.length > 0
            ? querySnapshot.docs[0].data()
            : null;
        // formData.refId =
        //   lastRecord && lastRecord.refId
        //     ? (parseInt(lastRecord.refId, 10) + 1).toString().padStart(4, '0')
        //     : '0001'; console.log('formData', formData);
        console.log("FINAL DATA GOING TO FIRESTORE", formData);
        // FORCE CORRECT SAMPLE MODE
        const currentMode = this.backendService.isSampleMode.value.isSampleMode;

        formData.isSampleMode = currentMode;
        formData.isSample = currentMode === 'On';

        console.log("SAMPLE MODE SET:", formData.isSampleMode, formData.isSample);
        return this.backendService
          .addDocumentNew('vehicleIssueEntry', formData, activityObj)
          .then((documentReference: DocumentReference) => {
            this.toasterService.closeLoader();
            this.toasterService.success(
              `Fault Reported  against ref. no.: ${data}`
            );
            this.saveDocIdInFileUpload(documentReference);
            return { success: true, id: documentReference?.id };
          })
          .catch(error => {
            console.error('reportIssueEntry error', error);
            this.toasterService.showToasterWithAction(
              'Report Issue Entry Master Creation Failed',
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

  // async createReportIssueEntry(formData: ReportIssueEntry) {
  //   // eslint-disable-next-line no-async-promise-executor
  //   return new Promise(async (resolve, reject) => {
  //     this.toasterService.showLoader('Creating...');
  //     const activityObj = {
  //       module: 'master',
  //       page: 'vehicleIssueEntry',
  //       action: 'create',
  //       title: formData.selectedVehicle,
  //     };
  //     try {
  //       const q = query(
  //         collection(this.db, 'vehicleIssueEntry'),
  //         orderBy('refDate', 'desc'),
  //         limit(1)
  //       );
  //       const querySnapshot = await getDocs(q);
  //       const lastRecord: any =
  //         querySnapshot && querySnapshot.docs && querySnapshot.docs.length > 0
  //           ? querySnapshot.docs[0].data()
  //           : null;
  //       // formData.refId =
  //       //   lastRecord && lastRecord.refId
  //       //     ? (parseInt(lastRecord.refId, 10) + 1).toString().padStart(4, '0')
  //       //     : '0001';
  //       // console.log('formData', formData);
  //       this.backendService
  //         .addDocumentNew('vehicleIssueEntry', formData, activityObj)
  //         .then(async (documentReference: DocumentReference) => {
  //           this.toasterService.closeLoader();
  //           this.toasterService.success('Report Issue Entry Created');
  //           this.saveDocIdInFileUpload(documentReference);
  //           // return true;
  //           getDoc(documentReference).then(docSnapshot => {
  //             if (docSnapshot.exists()) {
  //               console.log('docSnapshop', docSnapshot.data());
  //               const documentId = documentReference.id;
  //               const dataWithId = {
  //                 id: documentId,
  //                 ...docSnapshot.data(),
  //               };
  //               resolve(dataWithId);
  //               // resolve(docSnapshot?.data());
  //             } else resolve(true);
  //           });
  //         })
  //         .catch(error => {
  //           console.error('reportIssueEntry error', error);
  //           this.toasterService.showToasterWithAction(
  //             'Report Fault Entry Master Creation Failed',
  //             'Ok'
  //           );
  //           reject(false);
  //         });
  //     } catch (error) {
  //       console.error('Error getting last inserted record:', error);
  //       // return false;
  //       reject(false);
  //     }
  //   });
  //   //check if duplicate name exists
  //   // const nameExists = await this.backendService.checkUniqueKeyWhileCreate(
  //   //   'serviceCategoryMaster',
  //   //   'categoryName',
  //   //   formData.categoryName
  //   // );
  //   // if (nameExists) {
  //   //   this.toasterService.showToasterWithAction(
  //   //     'Service Category Creation Failed: Duplicate Service Category Name',
  //   //     'Ok'
  //   //   );
  //   //   return false;
  //   // }

  //   // formData.issueRefDate = new Date();
  //   // return this.backendService
  //   //   .addDocumentNew('vehicleIssueEntry', formData, activityObj)
  //   //   .then((documentReference: DocumentReference) => {
  //   //     // the documentReference provides access to the newly created document
  //   //     console.log('reportIssueEntry success', documentReference);
  //   //     this.toasterService.closeLoader();
  //   //     this.toasterService.success('Report Issue Entry Created');
  //   //     return true;
  //   //   })
  //   //   .catch(error => {
  //   //     console.error('reportIssueEntry error', error);
  //   //     this.toasterService.showToasterWithAction(
  //   //       'Report Issue Entry Master Creation Failed',
  //   //       'Ok'
  //   //     );
  //   //     return false;
  //   //   });
  // }

  // get reportIssueEntry
  /**
   * Gets the data for Report Issue Entry
   * @returns Observable of Report Issue Entry
   * */
  getAllReportIssueEntry() {
    return this.backendService.isSampleMode.pipe(
      map(mode => mode.isSampleMode),
      switchMap(modeValue => {
        console.log(" Reactive LIST QUERY:", modeValue);
        const q = [
          where("isSampleMode", "in", [modeValue, 'both']),
          orderBy('refId', 'desc')
        ];
        return this.backendService.getCollection('vehicleIssueEntry', q);
      })
    );
  }

  getAllReportIssueEntryForReports() {
    // this.reportIssueEntry$ =
    const queries = [
      where("isSampleMode", "in", ["On", "both", "Off"])
    ];

    return this.backendService.getCollection('vehicleIssueEntry', queries);
    // .this.reportIssueEntry$;
  }

  // get reportIssueEntry
  /**
   * Gets the data for a report issue entry
   * @param id - The id of the report issue entry
   * @returns Observable of report issue entry
   * */
  getReportIssueEntry(id: string) {
    return this.backendService.getDocument('vehicleIssueEntry', id);
  }

  updateSpecificKeyDocument(collectionName: string, id: string, data: any) {
    return this.backendService
      .updateSpecificKeyDocument(collectionName, id, data)
      .then(() => true)
      .catch(() => false);
  }



  getReportIssueEntryByRefId(refId: string, selectedVehicle?: any) {
    const queries = [where('refId', '==', refId)];
    if (selectedVehicle) {
      queries.push(where('selectedVehicle', '==', selectedVehicle));
    }
    console.log('refId', refId, 'vehicle', selectedVehicle);
    return this.backendService.getDocumentsWithQuery(
      'vehicleIssueEntry',
      queries
    );
  }


  // update Report Issue Entry
  /**
   * Updates an existing Report Issue Entry
   * @param id - The id of Report Issue Entry to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   */
  async updateReportIssueEntry(formData: any, newactivityObjData?: any, currentactivityObjData?: any, id?: string) {
    console.log('updateReportIssueEntry', formData, id);
    console.log('updateReportIssueEntry', formData, id);
    this.toasterService.showLoader('Updating...');
    if (formData?.faultItemId) {
      id = formData?.faultItemId;
    }
    console.log('formData?.faultItemId', id);

    //check if duplicate Report Issue Entry name exists
    // const nameExists = await this.backendService.checkUniqueKeyWhileEdit(
    //   'serviceCategoryMaster',
    //   'categoryName',
    //   formData.categoryName,
    //   id
    // );
    // if (nameExists) {
    //   this.toasterService.showToasterWithAction(
    //     'Service Category Updation Failed: Duplicate Service Category Name',
    //     'Ok'
    //   );
    //   return false;
    // }
    if (!id) {
      const activityObj = {
        module: 'master',
        page: 'vehicleIssueEntry',
        action: 'create',
        title: formData.selectedVehicle,
      };
      return this.backendService
        .addDocumentNew('vehicleIssueEntry', formData, activityObj)
        .then((documentReference: DocumentReference) => {
          this.toasterService.closeLoader();
          this.saveDocIdInFileUpload(documentReference);
          return true;
        })
        .catch(error => {
          console.error('reportIssueEntry error', error);
          this.toasterService.showToasterWithAction(
            'Report Issue Entry Master Creation Failed',
            'Ok'
          );
          return false;
        });
    } else {
      const activityObj = {
        module: 'master',
        page: 'vehicleIssueEntry',
        action: 'update',
        title: formData.selectedVehicle,
        documentId: id,
      };

      let activityCompareData = {
        newactivityObjData,
        currentactivityObjData
      }

      return this.backendService
        .updateDocumentNew('vehicleIssueEntry', id, formData, activityObj, activityCompareData)
        .then(() => {
          console.log('reportIssueEntry success');
          this.toasterService.closeLoader();
          this.toasterService.success('Report Issue Entry Updated');
          return true;
        })
        .catch(error => {
          console.error('Report Issue Entry error', error);
          this.toasterService.showToasterWithAction(
            'Report Issue Entry Update Failed',
            'Ok'
          );
          return false;
        });
    }
  }

  //delete reportIssueEntry
  /**
   * Deletes an existing Report Issue Entry
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  deleteReportIssueEntry(id: string, name: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'master',
      page: 'vehicleIssueEntry',
      action: 'delete',
      title: name,
      documentId: id,
    };
    return this.backendService
      .deleteDocumentNew('vehicleIssueEntry', id, activityObj)
      .then(() => {
        console.log('deleteReportIssueEntry success');
        this.toasterService.closeLoader();
        this.toasterService.success('Report Issue Entry Deleted');
        return true;
      })
      .catch(error => {
        console.error('deleteReportIssueEntry error', error);
        this.toasterService.showToasterWithAction(
          error || 'Report Issue Entry Delete Failed',
          'Ok'
        );
        return false;
      });
  }

  saveDocIdInFileUpload(doc: any) {
    console.log("addDoc doc", doc);
    this.getReportIssueEntry(doc.id)
      .then((scm: DocumentData | any) => {
        console.log('vehicle issue entry record', scm);
        const tempArray: any = [];
        scm.afterFix.map(async (x: any) => {
          await tempArray.push(x);
        });
        scm.beforeFix.map(async (x: any) => {
          await tempArray.push(x);
        });
        console.log("tempArray", tempArray);
        this.backendService.updateMultiple('fileUpload', doc.id, tempArray);
      })
      .catch(error => {
        return error;
      });
  }

  updateTags(array: any[], values: any) {
    array.map(x => {
      this.backendService
        .getDocument('fileUpload', x)
        .then(async (docs: any) => {
          const tags = await (docs.tags || []).map((y: any) => {
            const replacement = values.find((rep: any) => rep.oldValue === y);
            return replacement ? replacement.newValue : y;
          });
          docs.tags = tags;
          this.backendService
            .updateDoc('fileUpload', x, docs)
            .then(result => {
              console.log('result', result);
            })
            .catch(err => {
              console.log('err', err);
            });
        })
        .catch(err => {
          console.log('errr', err);
        });
    });
  }

  getAllEmployees(): Observable<EmployeeMaster[]> {
    return this.backendService.getCollection<EmployeeMaster>('employeeMaster');
  }
}
