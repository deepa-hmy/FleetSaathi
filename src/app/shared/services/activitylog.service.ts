import { Injectable } from '@angular/core';
import { BackendService } from '../../shared/services/backend.service';
import { documentId} from 'firebase/firestore'
import {
  CollectionReference,
  DocumentReference,
  Query,
  QueryCompositeFilterConstraint,
  QueryConstraint,
  QueryFieldFilterConstraint,
  collection,
  getDocs,
  or,
  query,
  where,
  orderBy,
  Timestamp,
  limit,
} from '@angular/fire/firestore';
import { ToasterService } from '../../shared/services/toaster.service';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';
import { DocumentData } from '@angular/fire/firestore';
import { ActivityLog } from 'src/app/shared/interfaces/activitylog';
import { Time } from '@angular/common';


@Injectable({
  providedIn: 'root'
})
export class ActivityLogService {
 activityLog$: Observable<DocumentData[]>;
 employeeMaster$: Observable<DocumentData[]>;


  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {
    this.getAllActivityLog();
   }


  //get activityLog
  /**
   * Gets the data for Activity Log
   * @returns Observable of documents
   * @example
   * getAllActivityLog().subscribe((document) => {
   * console.log('getAllActivityLog', document);
   * });
   *
   * */
  getAllActivityLog() {
    // this.activityLog$ = this.backendService.getCollection('activityLog'); 
    this.activityLog$ = this.backendService.getCollection('logHistory');   
    return this.activityLog$;
  }


 


  
   // get ActivityLog
  /**
   * Gets the data for a Activity Log
   * @param Page- The collection value of the document
   * @returns Observable of document
   * @example
   * getActivityLogUsingCollection('vehicleMaster').subscribe((document) => {
   *  console.log('getActivityLogUsingCollection', document);
   * });
   * */
  getActivityLog(startDate :Date |null,EndDate:Date|null) {    
    const queries = [where('timestamp','>=',startDate ), 
                     where('timestamp','<=',EndDate),
                     orderBy('timestamp','desc')];
    return this.backendService.getCollection(
      // 'activityLog',
      'logHistory',
      queries
    );

    
  }
   // get ActivityLog
  /**
   * Gets the data for a Activity Log
   * @param Page- The collection value of the document
   * @returns Observable of document
   * @example
   * getActivityLogUsingCollection('vehicleMaster').subscribe((document) => {
   *  console.log('getActivityLogUsingCollection', document);
   * });
   * */
    getActivityLogUsingCollection(Page: string,startDate :Date |null,EndDate:Date|null) {
    // let end=new Date();
    // let start= new Date(new Date().setDate(new Date().getDate()-7));  

    console.log('getActivityLog', Page,startDate,EndDate);
    // console.log('getActivityLog', collection);
    const queries = [where('page', '==', Page),

                     where('timestamp','>=',startDate ), 
                     where('timestamp','<=',EndDate),
                     where('isSampleMode','==',this.backendService.isSampleMode.value.isSampleMode),
                     orderBy('timestamp','desc')];
    return this.backendService.getCollection(
      // 'activityLog',
      'logHistory',
      queries
    );

    
  }

   // get ActivityLog
  /**
   * Gets the data for a Activity Log
   * @param Page- The collection value of the document
   * @returns Observable of document
   * @example
   * getActivityLogUsingCollection('vehicleMaster').subscribe((document) => {
   *  console.log('getActivityLogUsingCollection', document);
   * });
   * */
  // getActivityLogUsingIdandCollection(id: string,Page:string) {
  //   let end=new Date();
  //   let start= new Date(new Date().setDate(new Date().getDate()-7));  
  //   console.log('getActivityLog', id);
  // const queries = [where('documentId', '==', id),
  //                  where('page','==',Page) , 
  //                  where('timestamp','>=',start ), 
  //                  where('timestamp','<=',end),
  //                  where('isSampleMode','==',this.backendService.isSampleMode.value),
  //                  orderBy('timestamp','desc')] ;

  //   return this.backendService.getCollection(
  //     // 'activityLog',
  //     'logHistory',
  //     queries
  //   );

    
  // }



  
  getActivityLogUsingIdandCollection(id: string, page: string,start :Date |null,end:Date|null): Observable<any[]> {
  //  const end = new Date();
  //  const start = new Date(new Date().setDate(new Date().getDate() - 7));
   const sampleMode = this.backendService.isSampleMode.value;
  
   // Case: Parent-child collection
   if (page === 'fuelStatementEntry') {
    return this.backendService.getCollection('fuelStatement', [
     where('fuelStatementEntryId', '==', id)
    ]).pipe(
     switchMap((fuelStatements: any[]) => {
      const childIds = fuelStatements.map(f => f.id);
      if (childIds.length === 0) return of([]);
  
    
      const chunks = this.chunkArray(childIds, 30);
  
      const logRequests = chunks.map(chunk =>
       this.backendService.getCollection('logHistory', [
        where('documentId', 'in', chunk),
        where('page', '==', page),
        where('timestamp', '>=', start),
        where('timestamp', '<=', end),
        where('isSampleMode', '==', sampleMode),
        orderBy('timestamp', 'desc')
       ])
      );
  
      // Combine all logHistory observables
      return forkJoin(logRequests).pipe(
       map((results: any[][]) => results.flat())
      );
     })
    );
   }
  
 
   return this.backendService.getCollection('logHistory', [
    where('documentId', '==', id),
    where('page', '==', page),
    where('timestamp', '>=', start),
    where('timestamp', '<=', end),
    where('isSampleMode', '==', sampleMode),
    orderBy('timestamp', 'desc')
   ]);
  }
  
  // Utility: chunk array
  private chunkArray(arr: any[], size: number): any[][] {
   const result = [];
   for (let i = 0; i < arr.length; i += size) {
    result.push(arr.slice(i, i + size));
   }
   return result;
  }


   // get ActivityLog
  /**
   * Gets the data for a Activity Log
   * @param Page- The collection value of the document
   * @returns Observable of document
   * @example
   * getActivityLogUsingCollection('vehicleMaster').subscribe((document) => {
   *  console.log('getActivityLogUsingCollection', document);
   * });
   * */
  getActivityLogUsingDocId(id: string) {   
    console.log('getActivityLog', id);
  const queries = [where(documentId(), '==', id)] ;

    return this.backendService.getCollection(
      // 'activityLog',
      'logHistory',
      queries
    );

    
  }


}
