import { inject, Injectable } from '@angular/core';
import {
  collection,
  doc,
  DocumentData,
  DocumentReference,
  Firestore,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  getFirestore,
  Timestamp
} from '@angular/fire/firestore';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { where } from '@angular/fire/firestore';
import { Functions } from '@angular/fire/functions';
import { from, Observable } from 'rxjs';
import { DocAllocationService } from 'src/app/shared/services/doc-allocation.service';

@Injectable({
  providedIn: 'root',
})
export class StockOutwardEntryService {
  stockOutward$: Observable<DocumentData[]>;
  partMake$: Observable<DocumentData[]>;
  partModel$: Observable<DocumentData[]>;
  db: Firestore = inject(Firestore);
  functions: Functions = inject(Functions);
  partStockSerialNumber$: Observable<DocumentData[]>;

  constructor(
    private docService: DocAllocationService,
    public toasterService: ToasterService,
    public backendService: BackendService
  ) {
    this.getAllStockOutward();
    // this.getAvailableStock();
  }

  checkSerialNumbers(
    newSerialNumbers: any = []
  ): Observable<DocumentData[] | null> {
    if (newSerialNumbers && newSerialNumbers.length > 0) {
      const q = [where('serialNumber', 'in', newSerialNumbers)];
      return this.backendService.getCollection('partStockSerialNumber', q);
    }
    return new Observable<DocumentData[] | null>();
  }

  async getAvailableStockSid(
    warehouseId: string,
    partId: string,
    makeId: string,
    modelId: string
  ): Promise<any | null> {
    try {
      const AID = localStorage.getItem('AID');
      const availableStockRef = collection(
        this.db,
        `accounts/${AID}/availableStock/${warehouseId}/stockItems`
      );
      const querySnapshot = await getDocs(availableStockRef);
      const doc = querySnapshot.docs.filter(doc => {
        const data: any = doc.data();
        return (
          data.part === partId &&
          (makeId ? data.make === makeId : true) &&
          (modelId ? data.model === modelId : true)
        );
      });
      return doc ? doc : null;
    } catch (error) {
      console.error('Error fetching available stock SID:', error);
      return null;
    }
  }

  getExistingSerialNumbers() {
    this.partStockSerialNumber$ = this.backendService.getCollection(
      'partStockSerialNumber'
    );
    return this.partStockSerialNumber$;
  }

  getSerialNumberByDynamic(
    warehouseId: string,
    partId: string,
    makeId?: string,
    modelId?: string
  ): Observable<DocumentData[] | null> {
    if (!warehouseId || !partId) {
      return new Observable<DocumentData[] | null>();
    }

    const q: any[] = [];

    q.push(where('warehouse', '==', warehouseId));
    q.push(where('partId', '==', partId));

    if (makeId) {
      q.push(where('makeId', '==', makeId));
    }

    if (modelId) {
      q.push(where('modelId', '==', modelId));
    }

    console.log("query 109", q);


    return this.backendService.getCollection('partStockSerialNumber', q);
  }
  async getAvailableStock(warehouseId: string) {
    try {
      const AID = localStorage.getItem('AID');
      const stockItemsRef = collection(
        this.db,
        `accounts/${AID}/availableStock/${warehouseId}/stockItems`
      );
      const querySnapshot = await getDocs(stockItemsRef);
      const stockItems: any[] = [];
      querySnapshot.forEach(doc => {
        stockItems.push({ id: doc.id, ...doc.data() });
      });
      console.log('stockItems', stockItems);
      return stockItems;
    } catch (error: any) {
      console.log('Error getting stock items:', error);
      return [];
    }
  }

  getAllMake() {
    this.partMake$ = this.backendService.getCollection('partMake');
    return this.partMake$;
  }

  getModel(makeId: any = null) {
    if (makeId) {
      const q = [where('makeId', '==', makeId)];
      this.partModel$ = this.backendService.getCollection('partModel', q);
      return this.partModel$;
    } else {
      this.partModel$ = this.backendService.getCollection('partModel');
      return this.partModel$;
    }
  }

  getAllStockOutward(vehicleId: any = null) {
    let query = [where('isSampleMode', 'in', [this.backendService.isSampleMode.value.isSampleMode, 'both'])]
    if (vehicleId) {
      query.push(where('vehicle', '==', vehicleId));
      query.push(where('stockIssueId', '==', null));
    }
    this.stockOutward$ = this.backendService.getCollection('stockOutwardEntry', query);
    return this.stockOutward$;
  }

  getInventoryById(id: any) {
    return this.backendService.getDocument('stockOutwardEntry', id);
  }

  private removeUndefined(obj: any): any {
    if (
      obj instanceof Date ||
      obj instanceof File ||
      obj instanceof Blob
    ) {
      return obj;
    }

    if (Array.isArray(obj)) {
      return obj
        .map(v => this.removeUndefined(v))
        .filter(v => v !== undefined);
    }

    if (obj !== null && typeof obj === 'object') {
      const cleaned = Object.keys(obj).reduce((acc: any, key) => {
        const value = this.removeUndefined(obj[key]);

        if (value !== undefined) {
          acc[key] = value;
        }

        return acc;
      }, {});

      return Object.keys(cleaned).length ? cleaned : undefined;
    }

    return obj === undefined ? undefined : obj;
  }
  async createOutwardEntry(formData: any) {
    this.toasterService.showLoader('Creating...');
    console.log("formData", formData);
    try {
      console.log('data', formData.refDate);
      const data = await this.docService.docAllocation(
        'stockOutward',
        formData.refDate
      );
      console.log('data', data);
      if (data) {
        formData.refId = data;
        const q = query(
          collection(this.db, 'stockOutwardEntry'),
          orderBy('refDate', 'desc'),
          limit(1)
        );
        const querySnapshot = await getDocs(q);
        const lastRecord: any =
          querySnapshot && querySnapshot.docs && querySnapshot.docs.length > 0
            ? querySnapshot.docs[0].data()
            : null;
      }
      if (formData?.parts) {
        formData.parts = await this.checkAvailableStock(formData);

        // Ensure numeric safety
        formData.parts = formData.parts.map((part: any) => ({
          ...part,
          issuedQty: part?.issuedQty ?? 0,
          qtyReceived: part?.qtyReceived ?? 0,
          cost: part?.cost ?? 0,
          taxPer: part?.taxPer ?? 0,
          partSerialNumberIds: part?.partSerialNumberIds ?? [],
        }));
      }
      if (formData.outwardDate instanceof Date) {
        formData.outwardDate = Timestamp.fromDate(formData.outwardDate);
      }
      //  REMOVE UNDEFINED FIELDS BEFORE SAVE
      formData = this.removeUndefined(formData);

      const activityObj = {
        module: 'inventory',
        page: 'stockOutwardEntry',
        action: 'create',
        title: 'Stock Outward Entry',
      };

      return this.backendService
        .addDocumentNew('stockOutwardEntry', formData, activityObj)
        .then((documentReference: DocumentReference) => {
          console.log('stockOutwardEntry success', documentReference);
          this.toasterService.closeLoader();
          this.toasterService.success('Stock Outward Entry Created');
          getDoc(documentReference).then(async docSnapshot => {
            if (docSnapshot.exists()) {
              const dataWithId: any = {
                id: docSnapshot.id,
                ...docSnapshot.data(),
              };
              console.log("dataWithId", dataWithId);
              console.log("dataWithId", dataWithId.parts);
              // for (const part of dataWithId.parts) {
              //   for (const srNo of part.partSerialNumberIds) {
              //     console.log("srNo", srNo);
              //     const updateData = {
              //       outwardEntryRefId: dataWithId.id,
              //       vehicleId: dataWithId.vehicle,
              //     };
              //     await this.backendService.updateSpecificKeyDocument('partStockSerialNumber', srNo, updateData);
              //   }
              // }
              this.addPartStockSerialNumbers(formData?.parts, dataWithId);
              this.addPartLedger(dataWithId, 'create');
            }
          });
          return {
            success: true,
            refId: formData.refId,
            id: documentReference.id
          };
        })
        .catch(error => {
          console.error('stockOutwardEntry error', error);
          this.toasterService.showToasterWithAction(
            'stockOutwardEntry creation Failed',
            'Ok'
          );
          return false;
        });
    } catch (error) {
      console.log('error', error);
      return false;
    }
  }

  async updateOutwardEntry(id: string, formData: any, currentData: any) {
    // console.log('updateOutwardEntry', formData);
    // console.log('currentData', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'inventory',
      page: 'stockOutwardEntry',
      action: 'update',
      title: 'Stock Outward Entry',
      documentId: id,
    };
    if (formData?.parts) {
      formData.parts = await this.checkAvailableStock(formData);

      formData.parts = formData.parts.map((part: any) => ({
        ...part,
        issuedQty: part?.issuedQty ?? 0,
        qtyReceived: part?.qtyReceived ?? 0,
        cost: part?.cost ?? 0,
        taxPer: part?.taxPer ?? 0,
        partSerialNumberIds: part?.partSerialNumberIds ?? [],
      }));
    }

    if (formData.outwardDate instanceof Date) {
      formData.outwardDate = Timestamp.fromDate(formData.outwardDate);
    }
    // 🔥 REMOVE UNDEFINED FIELDS
    formData = this.removeUndefined(formData);

    return this.backendService
      .updateDocumentNew('stockOutwardEntry', id, formData, activityObj)
      .then((documentReference: DocumentReference) => {
        console.log('stockOutwardEntry success');
        this.toasterService.closeLoader();
        this.toasterService.success('Stock Outward Entry Updated');
        getDoc(documentReference).then(async docSnapshot => {
          console.log('docSnapshot', docSnapshot);
          if (docSnapshot.exists()) {
            const dataWithId: any = {
              id: docSnapshot.id,
              ...docSnapshot.data(),
            };
            console.log("dataWithId", dataWithId);
            console.log("dataWithId", dataWithId.parts);
            const oldParts = currentData.parts || [];
            const newParts = dataWithId.parts || [];

            // Extract all serial number IDs from parts
            const oldSerialIds: string[] = oldParts.flatMap((part: any) => part.partSerialNumberIds || []);
            const newSerialIds: string[] = newParts.flatMap((part: any) => part.partSerialNumberIds || []);

            // Convert to Sets for efficient comparison
            const oldSet = new Set(oldSerialIds);
            const newSet = new Set(newSerialIds);

            // 🔻 Serial numbers removed from latest data (were in old, not in new)
            const removedSerials = [...oldSet].filter(sr => !newSet.has(sr));

            // 🔺 Serial numbers newly added (in new, not in old)
            const addedSerials = [...newSet].filter(sr => !oldSet.has(sr));

            console.log('❌ Removed Serial Numbers:', removedSerials);
            console.log('✅ Added Serial Numbers:', addedSerials);

            // 🔁 Unassign removed serials
            for (const srNo of removedSerials) {
              await this.backendService.updateSpecificKeyDocument('partStockSerialNumber', srNo, {
                outwardEntryRefId: '',
                vehicleId: null,
              });
            }

            // 🔁 Assign added serials
            for (const srNo of addedSerials) {
              await this.backendService.updateSpecificKeyDocument('partStockSerialNumber', srNo, {
                outwardEntryRefId: dataWithId.id,
                vehicleId: dataWithId.vehicle,
              });
            }

            // for (const part of dataWithId.parts) {
            //   for (const srNo of part.partSerialNumberIds) {
            //     console.log("srNo", srNo);
            //     const updateData = {
            //       outwardEntryRefId: dataWithId.id,
            //       vehicleId: dataWithId.vehicle,
            //     };
            //     await this.backendService.updateSpecificKeyDocument('partStockSerialNumber', srNo, updateData);
            //   }
            // }
            // this.addPartStockSerialNumbers(dataWithId?.parts, dataWithId);
            this.addPartLedger(dataWithId, 'update');
          }
        });
        return true;
      })
      .catch(error => {
        console.error('Stock Outward Entry error', error);
        this.toasterService.showToasterWithAction(
          'Stock Outward Entry Update Failed',
          'Ok'
        );
        return false;
      });
  }

  async addPartLedger(data: any, action: any) {
    try {
      for (let i = 0; i < data.parts.length; i++) {
        const part = data.parts[i];
        const obj = {
          type: 'Stock Outward Entry',
          documentId: data.id,
          sid: part.sid,
          receivedQty: part?.qtyReceived ?? 0,
          issuedQty: part?.issuedQty ?? 0,
          warehouse: data.warehouse,
        };
        const activityObj = {
          module: 'inventory',
          page: 'partLedger',
          action: action,
          title: 'Part Ledger',
          documentId: data.id ?? null,
        };
        if (action === 'update') {
          const partLedgerDoc = await this.backendService.getDocumentWithQuery(
            'partLedger',
            [where('documentId', '==', data.id), where('sid', '==', part.sid)]
          );
          console.log('partLedgerDoc', partLedgerDoc, data.id, part.sid);
          if (partLedgerDoc) {
            await this.backendService.updateDocumentNew(
              'partLedger',
              partLedgerDoc.id,
              obj,
              activityObj
            );
          } else {
            await this.backendService.addDocumentNew(
              'partLedger',
              obj,
              activityObj
            );
          }
        } else if (action === 'delete') {
          const partLedgerDoc = await this.backendService.getDocumentWithQuery(
            'partLedger',
            [where('documentId', '==', data.id), where('sid', '==', part.sid)]
          );
          console.log('partLedgerDoc', partLedgerDoc);
          console.log('data.id', data.id, 'part.sid', part.sid);
          if (partLedgerDoc) {
            await this.backendService.deleteDocumentNew(
              'partLedger',
              partLedgerDoc.id,
              activityObj
            );
          }
        } else if (action === 'create') {
          await this.backendService.addDocumentNew(
            'partLedger',
            obj,
            activityObj
          );
        }
      }
      if (
        action === 'update' &&
        data.deletedParts &&
        data.deletedParts.length
      ) {
        for (let i = 0; i < data.deletedParts.length; i++) {
          const part = data.deletedParts[i];
          const activityObj = {
            module: 'inventory',
            page: 'partLedger',
            action: action,
            title: 'Part Ledger',
            documentId: data.id ?? null,
          };
          const partLedgerDoc = await this.backendService.getDocumentWithQuery(
            'partLedger',
            [where('documentId', '==', data.id), where('sid', '==', part.sid)]
          );
          console.log('partLedgerDoc', partLedgerDoc);
          console.log('data.id', data.id, 'part.sid', part.sid);
          if (partLedgerDoc) {
            await this.backendService.deleteDocumentNew(
              'partLedger',
              partLedgerDoc.id,
              activityObj
            );
          }
        }
      }
    } catch (error) {
      console.error('Error adding part ledger', error);
    }
  }

  // async addPartStockSerialNumbers(parts: any, partDetails: any) {
  //   console.log('parts', parts, partDetails);
  //   for (let i = 0; i < parts.length; i++) {
  //     const part = parts[i];
  //     console.log('part', part);
  //     if (part.partSerialNumber && part.partSerialNumber.length > 0) {
  //       for (const serialNumber of part.partSerialNumber) {
  //         const obj = {
  //           sid: part.sid,
  //           serialNumber: serialNumber,
  //           status: 'Issued',
  //           warehouse: null, // it will be update for other outward type
  //           vehicleId: partDetails.vehicle,
  //           warrantyPeriod: null,
  //           warrantyStartDate: null,
  //           warrantyEndDate: null,
  //         };
  //         const activityObj = {
  //           module: 'inventory',
  //           page: 'partStockSerialNumber',
  //           action: 'update',
  //           title: 'Part Stock Serial Number',
  //           documentId: part.sid ?? null,
  //         };
  //         const serialNumberDoc =
  //           await this.backendService.getDocumentWithQuery(
  //             'partStockSerialNumber',
  //             [where('serialNumber', '==', serialNumber)]
  //           );
  //         if (serialNumberDoc) {
  //           await this.backendService.updateDocumentNew(
  //             'partStockSerialNumber',
  //             serialNumberDoc.id,
  //             obj,
  //             activityObj
  //           );
  //         }
  //       }
  //     }
  //   }
  // }
  async addPartStockSerialNumbers(parts: any, partDetails: any) {
    console.log('parts', parts, partDetails);
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      console.log('part', part);
      if (part?.partSerialNumber && part.partSerialNumberIds?.length > 0) {
        for (const serialNumber of part.partSerialNumberIds) {
          const obj = {
            vehicleId: partDetails.vehicle ?? null,
            outwardEntryRefId: partDetails.id ?? null,
          };
          const activityObj = {
            module: 'inventory',
            page: 'partStockSerialNumber',
            action: 'update',
            title: 'Part Stock Serial Number',
            documentId: part.sid ?? null,
          };
          // const serialNumberDoc =
          //   await this.backendService.getDocumentWithQuery(
          //     'partStockSerialNumber',
          //     [where('serialNumber', '==', serialNumber)]
          //   );
          // if (serialNumberDoc) {
          await this.backendService.updateSpecificKeyDocument(
            'partStockSerialNumber',
            serialNumber,
            obj,
            activityObj
          );
          // }
        }
      }
    }
  }
  async checkAvailableStock(data: any) {
    try {
      const subCollectionPath = `availableStock/${data.warehouse}/stockItems`;
      for (let i = 0; i < data.parts.length; i++) {
        const part = data.parts[i];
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
            module: 'inventory',
            page: 'availableStock',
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
        delete part.make;
        delete part.model;
        delete part.part;
      }
      return data.parts.map((part: any) => this.removeUndefined(part));
    } catch (error) {
      console.error('Error in checkAvailableStock:', error);
      throw error;
    }
  }

  // async getSidPopulateDocument(id: string): Promise<any | null> {
  //   try {
  //     const AID = localStorage.getItem('AID');
  //     const data: any = await this.backendService.getDocument(
  //       'stockOutwardEntry',
  //       id
  //     );
  //     const observables = data.parts.map((item: any) => {
  //       const sid = item.sid;
  //       const docRef = doc(
  //         this.db,
  //         `accounts/${AID}/availableStock/${data.warehouse}/stockItems`,
  //         sid
  //       );
  //       return getDoc(docRef);
  //     });

  //     const resolvedObservables = await Promise.all(observables);

  //     const populatedData: any = { ...data };
  //     resolvedObservables.forEach((issueDoc, index: number) => {
  //       populatedData.parts[index] = {
  //         ...populatedData.parts[index],
  //         data: issueDoc.exists() ? issueDoc.data() : null,
  //       };
  //     });

  //     return populatedData;
  //   } catch (error: any) {
  //     console.log('Error fetching documents:', error);
  //     return null;
  //   }
  // }
  async getSidPopulateDocument(id: string): Promise<any | null> {
    try {
      const AID = localStorage.getItem('AID');

      const docRef = doc(
        this.db,
        `accounts/${AID}/stockOutwardEntry`,
        id
      );

      const snapshot = await getDoc(docRef);

      if (!snapshot.exists()) return null;

      const data: any = {
        id: snapshot.id,
        ...snapshot.data(),
      };

      const observables = data.parts.map((item: any) => {
        const sid = item.sid;

        const sidRef = doc(
          this.db,
          `accounts/${AID}/availableStock/${data.warehouse}/stockItems`,
          sid
        );

        return getDoc(sidRef);
      });

      const resolved = await Promise.all(observables);

      resolved.forEach((issueDoc, index) => {
        data.parts[index] = {
          ...data.parts[index],
          data: issueDoc.exists() ? issueDoc.data() : null,
        };
      });

      return data;

    } catch (error) {
      console.log('Error fetching documents:', error);
      return null;
    }
  }

  // deleteStockOutwardEntry(id: string, element: any) {
  //   this.toasterService.showLoader('Deleting...');
  //   const activityObj = {
  //     module: 'inventory',
  //     page: 'stockOutwardEntry',
  //     action: 'delete',
  //     title: element.refId,
  //     documentId: id,
  //   };

  //   const AID = localStorage.getItem('AID');
  //   let collectionPath = `accounts/${AID}/'stockOutwardEntry'`;
  //   getDoc(doc(this.db, collectionPath, id)).then(async docSnapshot => {
  //     if (docSnapshot.exists()) {
  //       const dataWithId: any = {
  //         id: docSnapshot.id,
  //         ...docSnapshot.data(),
  //       };
  //       console.log("dataWithId", dataWithId);
  //       for (let i = 0; i < dataWithId?.parts?.length; i++) {
  //         const part = dataWithId?.parts[i];
  //         if (part?.partSerialNumber && part?.partSerialNumberIds?.length > 0) {
  //           for (const serialNumber of part.partSerialNumberIds) {
  //               await this.backendService.updateSpecificKeyDocument('partStockSerialNumber', serialNumber, {
  //                 outwardEntryRefId: null,
  //                 vehicleId: null,
  //               });
  //           }
  //         }
  //       }
  //       await this.addPartLedger(dataWithId, 'delete');
  //     }
  //     return this.backendService
  //       .deleteDocumentNew('stockOutwardEntry', id, activityObj)
  //       .then(() => {
  //         console.log('deleteStockOutwardEntry success');
  //         this.toasterService.closeLoader();
  //         this.toasterService.success('Stock Outward Entry Deleted');
  //         return true;
  //       })
  //       .catch(error => {
  //         console.error('deleteStockOutwardEntry error', error);
  //         this.toasterService.showToasterWithAction(
  //           'Stock Outward Entry Delete Failed',
  //           'Ok'
  //         );
  //         return false;
  //       });
  //   });
  // }

  async deleteStockOutwardEntry(id: string, element: any) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'inventory',
      page: 'stockOutwardEntry',
      action: 'delete',
      title: element.refId,
      documentId: id,
    };

    try {
      const AID = localStorage.getItem('AID');
      const collectionPath = `accounts/${AID}/stockOutwardEntry`;
      const docSnapshot = await getDoc(doc(this.db, collectionPath, id));

      if (docSnapshot.exists()) {
        const dataWithId: any = {
          id: docSnapshot.id,
          ...docSnapshot.data(),
        };
        console.log("dataWithId", dataWithId);

        for (let i = 0; i < dataWithId?.parts?.length; i++) {
          const part = dataWithId.parts[i];
          if (part?.partSerialNumber && part?.partSerialNumberIds?.length > 0) {
            for (const serialNumber of part.partSerialNumberIds) {
              await this.backendService.updateSpecificKeyDocument(
                'partStockSerialNumber',
                serialNumber,
                {
                  outwardEntryRefId: null,
                  vehicleId: null,
                }
              );
            }
          }
        }

        await this.addPartLedger(dataWithId, 'delete');
      }

      await this.backendService.deleteDocumentNew('stockOutwardEntry', id, activityObj);
      console.log('deleteStockOutwardEntry success');
      this.toasterService.closeLoader();
      this.toasterService.success('Stock Outward Entry Deleted');
      return true;

    } catch (error) {
      console.error('deleteStockOutwardEntry error', error);
      this.toasterService.showToasterWithAction(
        'Stock Outward Entry Delete Failed',
        'Ok'
      );
      return false;
    }
  }


  getPartsBreakUpById(partId: string, warehouseId: any) {
    let query = [where('isSampleMode', 'in', [this.backendService.isSampleMode.value.isSampleMode, 'both']), where('part', '==', partId)]
    let collectionName = `availableStock/${warehouseId}/stockItems`
    return this.backendService.getCollection(collectionName, query);
  }

}
