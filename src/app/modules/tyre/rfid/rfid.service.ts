import { Injectable } from '@angular/core';
import * as moment from 'moment';

import { DocumentReference, where,  documentId } from '@angular/fire/firestore';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { DocAllocationService } from 'src/app/shared/services/doc-allocation.service';

@Injectable({
  providedIn: 'root'
})
export class RFIDService {
  constructor(private backendService: BackendService,
    private toasterService: ToasterService, 
   private docService: DocAllocationService) { }
 


  async createUpdateRFID(action: any, formData: any, id: any, activityCompareData: any) {
    let activityObj: any = [];
    if (action === 'create' && id === null) {
      activityObj = {
        module: 'tyre',
        page: 'RFID Master',
        action: 'create',
        title: `${formData.rfIdNo.toString()}'RFID Created`,
      };     
      return this.backendService
        .addDocumentNew('RFIDMaster', formData, activityObj)
        .then((documentReference: DocumentReference) => {
          let isRFIDAssign:boolean=false;
          if(formData.status==='Active'){
            isRFIDAssign=true ;
          
          }        
           this.backendService.updateSpecificKey('tyreEntry',formData.tyreId,{ isRFIDAssign :isRFIDAssign});
          return true;
        })
        .catch(error => {
          console.error('Error', error);
          this.toasterService.showToasterWithAction(
            'RFID Creation Failed',
            'Ok'
          );
          return false;
        });
    }
    else {
      activityObj = {
        module: 'tyre',
        page: 'RFID Master',
        action: 'update',
        title: `${formData.rfIdNo.toString()}'RFID Updated`,
        documentId: formData.id,
      }
      return this.backendService
        .updateDocumentNew('RFIDMaster', id, formData, activityObj, activityCompareData)
        .then(() => {
          this.toasterService.closeLoader();
          this.toasterService.success('RFID Updated');
          let isRFIDAssign:boolean=false;
          if(formData.status==='Active'){
            isRFIDAssign=true ;
          
          }
        
           this.backendService.updateSpecificKey('tyreEntry',formData.tyreId,{ isRFIDAssign :isRFIDAssign});
          return true;
        })
        .catch(error => {
          console.error('RFID error', error);
          this.toasterService.showToasterWithAction(
            'RFID Update Failed',
            'Ok'
          );
          return false;
        });
    }

  } 

  // get RFID by id
  getRFIDbyId(id: any) {
    let data: any = []
    const queries = [where(documentId(), '==', id),
    where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)
    ];
    data = this.backendService.getCollection(
      'RFIDMaster',
      queries
    );
    return data;

  }

// Get all rfid data
  getAllRFIDs() {
    let data: any = []
    const queries = [where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)
    ];
    data = this.backendService.getCollection(
      'RFIDMaster',
      queries
    );
    return data;

  }

  // Get All active RFIDs

  getAllActiveRFIDs() {
    let data: any = []
    const queries = [where('status','==','Active'),
    where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)
    ];
    data = this.backendService.getCollection(
      'RFIDMaster',
      queries
    );
    return data;

  }

 async deleteRFIDMaster(id:any,data:any){  

    this.toasterService.showLoader('Deleting...');

    const activityObj = {
      module: 'tyre',
      page: 'RFID Master',
      action: 'delete',
      title: data?.rfIdNo,
      documentId: id,
    };

    try {
      await this.backendService.deleteDocumentNew('RFIDMaster', id, activityObj);     
    
       this.backendService.updateSpecificKey('tyreEntry',data.tyreId,{ isRFIDAssign :false});
      console.log('RFID Delete');
      this.toasterService.success('RFID Deleted');
      return true;

    } catch (error) {
      console.error('RFID error', error);
      this.toasterService.showToasterWithAction('RFID Delete Failed', 'Ok');
      this.toasterService.closeLoader();
      return false;
    } 
  }

  
}

