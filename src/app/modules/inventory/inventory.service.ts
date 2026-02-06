import { inject, Injectable } from '@angular/core';
import {
  collection,
  doc,
  DocumentData,
  documentId,
  DocumentReference,
  Firestore,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
} from '@angular/fire/firestore';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { where } from '@angular/fire/firestore';
import { Functions } from '@angular/fire/functions';
import { firstValueFrom, Observable, of } from 'rxjs';
import { DocAllocationService } from 'src/app/shared/services/doc-allocation.service';
import { Model } from 'echarts';
import { TripScheduleFormComponent } from '../trip/trip-schedule/trip-schedule-form/trip-schedule-form.component';
import { POService } from 'src/app/shared/services/po.service';

@Injectable({
  providedIn: 'root',
})
export class StockInwardEntryService {
  availableStock$: Observable<DocumentData[] | null> = new Observable<
    DocumentData[] | null
  >();
  stockInward$: Observable<DocumentData[]>;
  partMake$: Observable<DocumentData[]>;
  partStockSerialNumber$: Observable<DocumentData[]>;
  partModel$: Observable<DocumentData[]>;
  partstockTransfer$: Observable<DocumentData[]>;
  db: Firestore = inject(Firestore);
  functions: Functions = inject(Functions);
  sort: any;

  constructor(
    private docService: DocAllocationService,
    public toasterService: ToasterService,
    public backendService: BackendService,
    public poService:POService,
  ) {
    this.getAllStockInward();
  }

  checkSerialNumbersInExisting(id: string,collectionName:string) {
    const q = [where(documentId(), '==', id)];
    if (id) {
      return this.backendService.getCollection(collectionName, q);
    } else {
      return of([]);
    }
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

  // By serial Numer , Warehouse , Part, Make, Model , check Serial Number
  checkSerialNumberByDynamic(
    newSerialNumbers: any[] = [],
    warehouseId: string,
    partId: string,
    makeId?: string,
    modelId?: string
  ): Observable<DocumentData[] | null> {
    if (!newSerialNumbers?.length || !warehouseId || !partId) {
      return new Observable<DocumentData[] | null>();
    }

    const q: any[] = [];

    q.push(where('warehouse', '==', warehouseId));
    q.push(where('partId', '==', partId));
    q.push(where('serialNumber', 'in', newSerialNumbers));

    if (makeId) {
      q.push(where('makeId', '==', makeId));
    }

    if (modelId) {
      q.push(where('modelId', '==', modelId));
    }

    return this.backendService.getCollection('partStockSerialNumber', q);
  }


  getExistingSerialNumbers() {
    this.partStockSerialNumber$ = this.backendService.getCollection(
      'partStockSerialNumber'
    );
    return this.partStockSerialNumber$;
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

  getAllMake(partId: any = null) {
    let query = [where('isSampleMode', 'in', [this.backendService.isSampleMode.value.isSampleMode, 'both'])]
    if (partId) {
      query.push(where('partId', '==', partId))
    }
    this.partMake$ = this.backendService.getCollection('partMake', query);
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

  getStockTransfer() {
    const q = [where('isSampleMode', 'in', [this.backendService.isSampleMode.value.isSampleMode, 'both']), where('stockTransferStatus', '==', 'stockTransfer')];
    this.partstockTransfer$ = this.backendService.getCollection('stockOutwardEntry', q);
    return this.partstockTransfer$;
  }



  getAllStockInward() {
    this.stockInward$ = this.backendService.getCollection('stockInwardEntry');
    return this.stockInward$;
  }

  getInventoryById(id: any) {
    return this.backendService.getDocument('stockInwardEntry', id);
  }

  async createInwardEntry(formData: any) {
    this.toasterService.showLoader('Creating...');
    try {
      console.log('data', formData.refDate);
      const data = await this.docService.docAllocation(
        'stockInward',
        formData.refDate
      );
      console.log('createInwardEntry data', formData);
      if (data) {
        formData.refId = data;
        const q = query(
          collection(this.db, 'stockInwardEntry'),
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
        console.log("formData.parts", formData.parts);
      }

      console.log('after formData parts', formData);

      const activityObj = {
        module: 'inventory',
        page: 'stockInwardEntry',
        action: 'create',
        title: 'Stock Inward Entry',
      };
      return this.backendService
        .addDocumentNew('stockInwardEntry', formData, activityObj)
        .then((documentReference: DocumentReference) => {
          console.log('stockInwardEntry success', documentReference);
          this.toasterService.closeLoader();
          this.toasterService.success('Stock Inward Entry Created');
          getDoc(documentReference).then(docSnapshot => {
            console.log('docSnapshot', docSnapshot, docSnapshot.data());
            if (docSnapshot.exists()) {
              const dataWithId: any = {
                id: docSnapshot.id,
                ...docSnapshot.data(),
              };
              console.log("dataWithId", dataWithId);

              this.addPartStockSerialNumberWithoutCondition(
                dataWithId?.parts,
                dataWithId?.warehouse,
                'create'
              );
              this.addPartLedger(dataWithId, 'create');

              this.updatePOPartsFlag(formData.parts,[]);
            }
          });
          return true;
        })
        .catch(error => {
          console.error('stockInwardEntry error', error);
          this.toasterService.showToasterWithAction(
            'stockInwardEntry creation Failed',
            'Ok'
          );
          return false;
        });
    } catch (error) {
      console.log('error', error);
      return false;
    }
  }

  async addPartStockSerialNumbers(parts: any, warehouse: any, action: string) {
    let success = true;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (part.partSerialNumber && part.partSerialNumber.length > 0) {
        for (const serialNumber of part.partSerialNumber) {
          const obj: any = {
            sid: part.sid,
            serialNumber: serialNumber,
            status: 'InStock',
            warehouse: warehouse || null,
            vehicleId: null,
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
            title: 'Part Stock Serial Number',
            documentId: part.sid ?? null,
          };
          const nameExists =
            await this.backendService.checkUniqueKeyWhileCreate(
              'partStockSerialNumber',
              'serialNumber',
              obj.serialNumber
            );
          if (nameExists) {
            const existingDoc: any =
              await this.backendService.getDocumentWithQuery(
                'partStockSerialNumber',
                [where('serialNumber', '==', obj.serialNumber)]
              );
            if (existingDoc && existingDoc.sid === part.sid && action == 'create') {
              this.toasterService.showToasterWithAction(
                'Serial Number Creation Failed: Duplicate Serial Number',
                'Ok'
              );
              success = false;
            }
          } else {
            this.backendService.addDocumentNew(
              'partStockSerialNumber',
              obj,
              activityObj
            );
          }
        }
      }
    }
    return success;
  }


  async addPartStockSerialNumberWithoutCondition(parts: any, warehouse: any, action: string) {
    let success = true;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (part.partSerialNumber && part.partSerialNumber.length > 0) {
        for (const serialNumber of part.partSerialNumber) {
          const obj: any = {
            sid: part.sid,
            serialNumber: serialNumber,
            status: 'InStock',
            warehouse: warehouse || null,
            vehicleId: null,
            warrantyPeriod:
              part.warrantyPeriod + part.warrantyPeriodType || null,
            warrantyStartDate: part.warrantyStartDate || null,
            warrantyEndDate: part.warrantyExpiryDate || null,
            outwardEntryRefId: '',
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
          this.backendService.addDocumentNew(
            'partStockSerialNumber',
            obj,
            activityObj
          );
        }
      }
    }
    return success;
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

  comparePartData(oldPartData: any, newPartData: any) {
    const toDelete = [];
    const toCreate = [];

    // Check for deletes
    for (const oldItem of oldPartData) {
      const matchingNew = newPartData.filter((newItem: any) => this.isStrictMatch(oldItem, newItem));
      const foundMatch = matchingNew.some((match: any) =>
        oldItem.partSerialNumber.every((sn: any) => match.partSerialNumber.includes(sn))
      );
      if (!foundMatch) {
        toDelete.push(oldItem);
      }
    }

    // Check for creates
    for (const newItem of newPartData) {
      const matchingOld = oldPartData.filter((oldItem: any) => this.isStrictMatch(oldItem, newItem));
      const foundMatch = matchingOld.some((match: any) =>
        newItem.partSerialNumber.every((sn: any) => match.partSerialNumber.includes(sn))
      );
      if (!foundMatch) {
        toCreate.push(newItem);
      }
    }

    return { toDelete, toCreate };
  }


  async addPartStockSerialNumberWithCondition(parts: any, warehouse: any, oldData: any, action: string) {
    let success = true;
    let newDataParts = parts;
    let oldDataParts = oldData.parts;
    console.log("oldDataParts", oldDataParts);
    console.log("newDataParts", newDataParts); //latest data
    console.log("warehouse", warehouse);

    const result = this.comparePartData(oldDataParts, newDataParts);
    console.log("To Delete:", result.toDelete);
    console.log("To Create:", result.toCreate);
    let toDelete = result.toDelete;
    let toCreate = result.toCreate;

    for (let i = 0; i < toCreate.length; i++) {
      const part = toCreate[i];
      if (part.partSerialNumber && part.partSerialNumber.length > 0) {
        for (const serialNumber of part.partSerialNumber) {
          const obj: any = {
            sid: part.sid ?? null,
            serialNumber: serialNumber,
            status: 'InStock',
            warehouse: warehouse || null,
            vehicleId: null,
            warrantyPeriod: part.warrantyPeriod + part.warrantyPeriodType || null,
            warrantyStartDate: part.warrantyStartDate || null,
            warrantyEndDate: part.warrantyExpiryDate || null,
            outwardEntryRefId : '',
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
    }

    for (let i = 0; i < toDelete.length; i++) {
      const part = toDelete[i];
      if (part.partSerialNumber && part.partSerialNumber.length > 0) {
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
    }

    return success;
  }

  async updateInwardEntry(id: string, formData: any, currentData: any) {  
    console.log('updateInwardEntry', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'inventory',
      page: 'stockInwardEntry',
      action: 'update',
      title: 'Stock Inward Entry',
      documentId: id,
    };
    if (formData?.parts) {
      formData.parts = await this.checkAvailableStock(formData);
    }
    if (formData?.parts) {
      Object.keys(formData.parts).forEach(key => {
        if (formData.parts[key].data !== undefined) {
          delete formData.parts[key].data;
        }
      });
    }
    return this.backendService
      .updateDocumentNew('stockInwardEntry', id, formData, activityObj)
      .then((documentReference: DocumentReference) => {
        console.log('stockInwardEntry success');
        this.toasterService.closeLoader();
        this.toasterService.success('Stock Inward Entry Updated');
        getDoc(documentReference).then(docSnapshot => {
          console.log('docSnapshot', docSnapshot);
          if (docSnapshot.exists()) {
            const dataWithId: any = {
              id: docSnapshot.id,
              ...docSnapshot.data(),
            };
            this.addPartStockSerialNumberWithCondition(
              dataWithId?.parts,
              dataWithId?.warehouse,
              currentData,
              'update'
            );
            this.addPartLedger(dataWithId, 'update');
            this.updatePOPartsFlag(formData.parts,formData.deletedParts  );
          }
        });
        return true;
      })
      .catch(error => {
        console.error('Stock Inward Entry error', error);
        this.toasterService.showToasterWithAction(
          'Stock Inward Entry Update Failed',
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
          type: 'Stock Inward Entry',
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
            [where('documentId', '==', data.id)]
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

  async checkAvailableStock(data: any) {
    try {
      console.log("checkAvailableStock", data);

      const subCollectionPath = `availableStock/${data.warehouse}/stockItems`;
      for (let i = 0; i < data.parts.length; i++) {
        const part = data.parts[i];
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
        if (part?.part) {
          part['partId'] = part.part;
        }
        if (part?.make) {
          part['makeId'] = part.make;
        }
        if (part?.model) {
          part['modelId'] = part.model;
        }
        // delete part.make;
        // delete part.model;
        // delete part.part;
        
      }
      return data.parts;
    } catch (error) {
      console.error('Error in checkAvailableStock:', error);
      throw error;
    }
    
  }

  async getSidPopulateDocument(id: string): Promise<any | null> {
    try {
      const AID = localStorage.getItem('AID');
      const data: any = await this.backendService.getDocument(
        'stockInwardEntry',
        id
      );
      const observables = data.parts.map((item: any) => {
        const sid = item.sid;
        const docRef = doc(
          this.db,
          `accounts/${AID}/availableStock/${data.warehouse}/stockItems`,
          sid
        );
        return getDoc(docRef);
      });

      const resolvedObservables = await Promise.all(observables);

      const populatedData: any = { ...data };
      resolvedObservables.forEach((issueDoc, index: number) => {
        populatedData.parts[index] = {
          ...populatedData.parts[index],
          data: issueDoc.exists() ? issueDoc.data() : null,
        };
      });

      return populatedData;
    } catch (error: any) {
      console.log('Error fetching documents:', error);
      return null;
    }
  }

  // deleteStockInwardEntry(id: string, element: any) {
  //   this.toasterService.showLoader('Deleting...');
  //   const activityObj = {
  //     module: 'inventory',
  //     page: 'stockInwardEntry',
  //     action: 'delete',
  //     title: element.refId,
  //     documentId: id,
  //   };

  //   const AID = localStorage.getItem('AID');
  //   let collectionPath = `accounts/${AID}/'stockInwardEntry'`;
  //   getDoc(doc(this.db, collectionPath, id)).then(docSnapshot => {
  //     if (docSnapshot.exists()) {
  //       const dataWithId : any = {
  //         id: docSnapshot.id,
  //         ...docSnapshot.data(),
  //       };
  //       this.deleteSerialNumberWithCondition(dataWithId?.parts);
  //       this.addPartLedger(dataWithId, 'delete');
  //     }
  //     return this.backendService
  //       .deleteDocumentNew('stockInwardEntry', id, activityObj)
  //       .then(() => {
  //         console.log('deleteStockInwardEntry success');
  //         this.toasterService.closeLoader();
  //         this.toasterService.success('Stock Inward Entry Deleted');
  //         return true;
  //       })
  //       .catch(error => {
  //         console.error('deleteStockInwardEntry error', error);
  //         this.toasterService.showToasterWithAction(
  //           'Stock Inward Entry Delete Failed',
  //           'Ok'
  //         );
  //         return false;
  //       });
  //   });
  // }


  async deleteStockInwardEntry(id: string, element: any) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'inventory',
      page: 'stockInwardEntry',
      action: 'delete',
      title: element.refId,
      documentId: id,
    };

    try {
      const AID = localStorage.getItem('AID');
      const collectionPath = `accounts/${AID}/stockInwardEntry`; // ✅ removed extra quotes
      const docSnapshot = await getDoc(doc(this.db, collectionPath, id));

      if (docSnapshot.exists()) {
        const dataWithId: any = {
          id: docSnapshot.id,
          ...docSnapshot.data(),
        };

        console.log("dataWithId", dataWithId);
        
        await this.deleteSerialNumberWithCondition(dataWithId?.parts); // ✅ make sure this is `async`
        await this.addPartLedger(dataWithId, 'delete');
        // update isStockInEntryDone flag in Po Entry
        this.updatePOPartsFlag([],dataWithId?.parts)
      }

      await this.backendService.deleteDocumentNew('stockInwardEntry', id, activityObj);

      console.log('deleteStockInwardEntry success');
      this.toasterService.closeLoader();
      this.toasterService.success('Stock Inward Entry Deleted');
      return true;

    } catch (error) {
      console.error('deleteStockInwardEntry error', error);
      this.toasterService.showToasterWithAction(
        'Stock Inward Entry Delete Failed',
        'Ok'
      );
      return false;
    }
  }



  async deleteSerialNumberWithCondition(parts: any) {
    try {
      for (let i = 0; i < parts?.length; i++) {
        const part = parts[i];
        if (part?.partSerialNumber && part?.partSerialNumber?.length > 0) {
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
        // return true;
      }
    } catch (error) {
      console.log("error", error);
      // return false;
    }
  }

  getPartsBreakUpById(partId: string, warehouseId: any) {
    let query = [where('isSampleMode', 'in', [this.backendService.isSampleMode.value.isSampleMode, 'both']), where('part', '==', partId)]
    let collectionName = `availableStock/${warehouseId}/stockItems`
    return this.backendService.getCollection(collectionName, query);
  }

  getAllParts() {
    return this.backendService.getCollection('partMaterialMaster');
  }

  getAllMakes() {
    return this.backendService.getCollection('partMake');
  }

  getAllModels() {
    return this.backendService.getCollection('partModel');
  }


  // private async updatePOPartsFlag(partsData: any[],deleteParts:any[]) {
  //   // Step 1: Group parts by POId
  //   const partsGroupedByPO: { [POId: string]: string[] } = {};
  
  //   for (const part of partsData) {
  //     const { POId, poPartsEntryId } = part;
  //     if (!partsGroupedByPO[POId]) {
  //       partsGroupedByPO[POId] = [];
  //     }
  //     partsGroupedByPO[POId].push(poPartsEntryId);
  //   }
  
  //   // Step 2: Process each PO entry
  //   for (const POId of Object.keys(partsGroupedByPO)) {
  //     try {
  //       // Fetch the PO document      
  //        const poSnapshot = await this.poService.getPOEntryDataByID(POId); 
  //        const poData:any= await firstValueFrom(poSnapshot)??[];
  //       if (!poData || poData.length === 0) {
  //         continue;
  //       }
  //        let poPartsData=poData[0];
  //       const existingParts = poPartsData['parts'] || [];
  //       const partsToUpdate = partsGroupedByPO[POId];
  
  //       // Step 3: Update only matching parts and add flag isStockInEntryDone:true
  //       const updatedParts = existingParts.map((part: any) => {
  //         if (partsToUpdate.includes(part.poPartsEntryId)) {
  //           return {
  //             ...part,
  //             isStockInEntryDone: true
  //           };
  //         }
  //         return part;
  //       });
  
  //      // Step 4: Update the updateSpecificKey
  //       await this.backendService.updateSpecificKey('poEntry', POId, {
  //         parts: updatedParts
  //       });
  
  //       console.log(`PO Entry ${POId} updated successfully`);
  //     } catch (error) {
  //       console.error(` Failed to update PO Entry ${POId}`, error);
  //     }
  //   }
  // }

   async updatePOPartsFlag(partsData: any[], deleteParts: any[]) {
    // Step 1: Group partsData by POId
    const partsGroupedByPO: { [POId: string]: string[] } = {};
    for (const part of partsData) {
      const { POId, poPartsEntryId } = part;
      if (!partsGroupedByPO[POId]) {
        partsGroupedByPO[POId] = [];
      }
      partsGroupedByPO[POId].push(poPartsEntryId);
    }
  
    // Step 2: Group deleteParts by POId
    const deletedPartsGroupedByPO: { [POId: string]: string[] } = {};
    for (const part of deleteParts) {
      const { POId, poPartsEntryId } = part;
      if (!deletedPartsGroupedByPO[POId]) {
        deletedPartsGroupedByPO[POId] = [];
      }
      deletedPartsGroupedByPO[POId].push(poPartsEntryId);
    }
  
    // Step 3: Get all unique POIds from both groups
    const allPOIds = new Set([
      ...Object.keys(partsGroupedByPO),
      ...Object.keys(deletedPartsGroupedByPO)
    ]);
  
    // Step 4: Process each PO entry
    for (const POId of allPOIds) {
      try {
        // Fetch the PO document
        const poSnapshot = await this.poService.getPOEntryDataByID(POId);
        const poData: any = await firstValueFrom(poSnapshot) ?? [];
        if (!poData || poData.length === 0) {
          continue;
        }
  
        let poPartsData = poData[0];
        const existingParts = poPartsData['parts'] || [];
  
        const partsToUpdate = partsGroupedByPO[POId] || [];
        const partsToUnset = deletedPartsGroupedByPO[POId] || [];
  
        // Step 5: Update flags accordingly
        const updatedParts = existingParts.map((part: any) => {
          if (partsToUpdate.includes(part.poPartsEntryId)) {
            return { ...part, isStockInEntryDone: true };
          } else if (partsToUnset.includes(part.poPartsEntryId)) {
            return { ...part, isStockInEntryDone: false };
          }
          return part;
        });
  
        // Step 6: Update PO entry
        await this.backendService.updateSpecificKey('poEntry', POId, {
          parts: updatedParts
        });
  
        console.log(`PO Entry ${POId} updated successfully`);
      } catch (error) {
        console.error(`Failed to update PO Entry ${POId}`, error);
      }
    }
  }

}
