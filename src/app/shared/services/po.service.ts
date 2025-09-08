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

@Injectable({
  providedIn: 'root',
})
export class POService {
  availableStock$: Observable<DocumentData[] | null> = new Observable<
    DocumentData[] | null
  >();
  poEntry$: Observable<DocumentData[]>;
  partMake$: Observable<DocumentData[]>;
  partStockSerialNumber$: Observable<DocumentData[]>;
  partModel$: Observable<DocumentData[]>;
  partstockTransfer$: Observable<DocumentData[]>;
  db: Firestore = inject(Firestore);
  functions: Functions = inject(Functions);

  constructor(
    private docService: DocAllocationService,
    public toasterService: ToasterService,
    public backendService: BackendService
  ) {
   this.getAllPOEntryData();
  } 


  getAllPOEntryData() {
    this.poEntry$ = this.backendService.getCollection('poEntry');
    return this.poEntry$;
  }

    ///get poEntry Data By ID
     getPOEntryDataByID(id: string) {
      try {    
        let data: any = []
    
        const queries = [where(documentId(), '==',id),  
        where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)
        ];
        data = this.backendService.getCollection(
          'poEntry',
          queries
        );
        return data;
      } catch (error: any) {
        console.log('Error fetching documents:', error);
        return null;
      }
    }

   ///get poEntry Data By ID
   async getPOEntryDataBySupplierId(supplierId: string) {
    try {    
      let data: any = []
  
      const queries = [where('supplierId', '==',supplierId),  
      where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)
      ];
      data = this.backendService.getCollection(
        'poEntry',
        queries
      );
      const poEntriesData:any= await firstValueFrom(data);
      const flterEntries = poEntriesData.filter((item: any) =>
        Array.isArray(item.parts) && item.parts.some((res: any) => res.isStockInEntryDone !== true)
      ) 
      return flterEntries;
    } catch (error: any) {
      console.log('Error fetching documents:', error);
      return null;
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

  async createPoEntry(formData: any) {
    this.toasterService.showLoader('Creating...');
    try {
      console.log('data', formData.refDate);
      const data = await this.docService.docAllocation(
        'poEntry',
        formData.refDate
      );
      console.log('create PO Entry data', formData);
      if (data) {
        formData.refNo = data;
        const q = query(
          collection(this.db, 'poEntry'),
          orderBy('refDate', 'desc'),
          limit(1)
        );
        const querySnapshot = await getDocs(q);
        const lastRecord: any =
          querySnapshot && querySnapshot.docs && querySnapshot.docs.length > 0
            ? querySnapshot.docs[0].data()
            : null;
      }  
      console.log('after formData parts', formData);

      const activityObj = {
        module: 'inventory',
        page: 'poEntry',
        action: 'create',
        title: 'PO Entry',
      };
      return this.backendService
        .addDocumentNew('poEntry', formData, activityObj)
        .then((documentReference: DocumentReference) => {
          console.log('PO Entry success', documentReference);
          this.toasterService.closeLoader();
          this.toasterService.success('PO Entry Created');         
          return documentReference;
        })
        .catch(error => {
          console.error('error while adding po entry', error);
          this.toasterService.showToasterWithAction(
            'PO Enrty creation Failed',
            'Ok'
          );
          return false;
        });
    } catch (error) {
      console.log('error', error);
      return false;
    }
  }


  async updatePOEntry(id: string, formData: any, currentData: any) {
    console.log('Update PO Entry', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'inventory',
      page: 'poEntry',
      action: 'update',
      title: 'PO Entry',
      documentId: id,
    };  
    if (formData?.parts) {
      Object.keys(formData.parts).forEach(key => {
        if (formData.parts[key].data !== undefined) {
          delete formData.parts[key].data;
        }
      });
    }
    return this.backendService
      .updateDocumentNew('poEntry', id, formData, activityObj)
      .then((documentReference: DocumentReference) => {
        console.log('PO Entry success');
        this.toasterService.closeLoader();
        this.toasterService.success('PO Entry Entry Updated');
      
        return documentReference;
      })
      .catch(error => {
        console.error('PO Entry error', error);
        this.toasterService.showToasterWithAction(
          'PO Entry Update Failed',
          'Ok'
        );
        return false;
      });
  }



  async deletePOEntry(id: string, element: any) {
    this.toasterService.showLoader('Deleting...');
    const activityObj = {
      module: 'inventory',
      page: 'poEntry',
      action: 'delete',
      title: element.refId,
      documentId: id,
    };

    try {    

      await this.backendService.deleteDocumentNew('poEntry', id, activityObj);
       console.log('PO Enrty Success');
      this.toasterService.closeLoader();
      this.toasterService.success('PO Entry Deleted');
      return true;

    } catch (error) {
      console.error('error while deleting po entry', error);
      this.toasterService.showToasterWithAction(
        'PO Enrty Delete Failed',
        'Ok'
      );
      return false;
    }
  }

}

