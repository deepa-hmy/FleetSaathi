import { Injectable } from '@angular/core';
import { BackendService } from './backend.service';
import { ToasterService } from './toaster.service';
import { DocumentReference, Timestamp, where } from '@angular/fire/firestore';
import * as moment from 'moment';
import { firstValueFrom } from 'rxjs';
import { FuelEntryService } from 'src/app/modules/fuel-entry/fuel-entry.service';

@Injectable({
  providedIn: 'root'
})
export class FuelStatementUploadService {

  constructor(  private backendService: BackendService,
    private toasterService: ToasterService,private fuelEntryService:FuelEntryService) { }

 

  async findExistingFuelStatements(
    keys: { vehicleId: string, fuelDate: any }[]
  ): Promise<any[]> {
    const queries = keys.map(async (k) => {  
  
      const filters = [
        where('vehicleId', '==', k.vehicleId),
        where('fuelDate', '==',  Timestamp.fromDate(new Date(k.fuelDate))),
        where(
          'isSampleMode',
          '==',
          this.backendService.isSampleMode.value.isSampleMode
        ),
      ];
  
    const observableData= this.backendService.getCollection('fuelStatement', filters);
  const  result =await firstValueFrom(observableData)  ;
  return result||[]
  });
  

    const resultsArray = await Promise.all(queries);
    console.log(resultsArray.flat());
 
    return resultsArray.flat();
  }
  
  async uploadFuelStatement(data: any) {
    let allSuccess = true;
    const savePromises: Promise<boolean>[] = [];  
   
    const uniqueKeys = data.map((row: any) => ({
      vehicleId: row.vehicleId,
      fuelDate: row.fuelDate
    }));  
 
    const existingRecords = await this.findExistingFuelStatements(uniqueKeys);  
    const existingKeySet = new Set(
      existingRecords.map((rec: any) =>
        `${rec.vehicleId}-${( new Date((rec.fuelDate as Timestamp).toDate()))}`
      )
    );
    const saveEntries=new Set<string>;
  
    for (const row of data) {
      const fuelKey = `${row.vehicleId}-${(row.fuelDate)}`;
     
      if (existingKeySet.has(fuelKey) ||saveEntries.has(fuelKey)) {
        console.log(`Duplicate found, skipping: ${fuelKey}`);
        continue;
      }
  
      const importData = { ...row };
      const activityObj = {
        module: 'fuel',
        page: 'fuelStatement',
        action: 'create',
        title:  'Fuel Statement for '+ `${importData.vehicleNo} -${moment(importData.fuelDate).format('DD/MM/YYYY HH:mm:ss')}`
      };
      saveEntries.add(fuelKey);
      savePromises.push(
        this.bulkImportSave(importData, activityObj, 'fuelStatement')
          .then(success => {
            if (!success) {
              allSuccess = false;
              saveEntries.delete(fuelKey);
            }
            return success;
          })
          .catch(err => {
            console.error("Save failed:", err);
            allSuccess = false;
            saveEntries.delete(fuelKey);
            return false;
          })
      );
    }
  
    await Promise.all(savePromises);
    return allSuccess;
  }

    async bulkImportSave(formData: any, activityObj: any, collectionName: string) {
      console.log('ImportData', formData); 
  
      return this.backendService
        .addDocumentNew(collectionName, formData, activityObj)
        .then((documentReference: DocumentReference) => {         
          console.log('Data Import Success', documentReference);        
          return true;
        })
        .catch(error => {
          console.error('Error while importing data error', error);
          this.toasterService.showToasterWithAction(
            'Data Import Failed',
            'Ok'
          );
          return false;
        });
    }



    convertToTimestamp(dateInput: string | Date): Timestamp {
      let parsedDate: Date;
  
      if (typeof dateInput === 'string') {
        // Try to parse "dd/mm/yyyy"
        if (dateInput.includes('/')) {
          const [day, month, year] = dateInput.split('/');
          parsedDate = new Date(`${year}-${month}-${day}`);
        } else {
          // Try parsing it as a full date string
          parsedDate = new Date(dateInput);
        }
      } else if (dateInput instanceof Date) {
        parsedDate = dateInput;
      } else {
        throw new Error('Invalid date format');
      }
  
      if (isNaN(parsedDate.getTime())) {
        throw new Error('Invalid date value');
      }
  
      return Timestamp.fromDate(parsedDate);
    }


 

  getPendingForVerificationEntries(startDate: any, endDate: any, vehicleId: any) {
    let data: any = []
    if (vehicleId === 0 || vehicleId==='') {

      const queries = [where('fuelDate', '>=', Timestamp.fromDate(new Date(startDate))),
      where('fuelDate', '<=', Timestamp.fromDate(new Date(endDate))), 
      where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode),where('IsVerified','==',false)

      ];
      data = this.backendService.getCollection(
        'fuelStatement',
        queries
      );

    }
    else {

      const queries = [where('fuelDate', '>=', Timestamp.fromDate(new Date(startDate))),
      where('fuelDate', '<=', Timestamp.fromDate(new Date(endDate))), where('vehicleId', '==', vehicleId) 
      ,where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode),where('IsVerified','==',false)

      ];
      data = this.backendService.getCollection(
        'fuelStatement',
        queries
      );


    }
    return data;

  }
 

  async deletePendingVerificationDieselEntry(formData: any[]) {
   const deletePromises: Promise<boolean>[] = [];
    
   this.toasterService.showLoader('Deleting...');

   for (const row of formData) {
   const newDate= new Date((row.fuelDate as Timestamp).toDate());
   const fuelDate=  moment(newDate).format('DD/MM/YYYY HH:mm:ss')
    const activityObj = {
     module: 'fuel',
     page: 'fuelStatement',
     action: 'delete',
     title: `Fuel Statement for ${row.vehicleNo} - ${fuelDate}`,
     documentId: row.id,
    };
    
    deletePromises.push(
     this.backendService.deleteDocumentNew('fuelStatement', row.id, activityObj)
      .then(() => true)
      .catch(err => {
      //  console.error(`Delete failed for ID ${row.id}:`, err);
       return false;
      })
    );
   }
    
   const results = await Promise.all(deletePromises);
   const allSuccess = results.every(res => res === true);
    
   this.toasterService.closeLoader();
    
   if (allSuccess) {
    this.toasterService.success('All fuel statements deleted successfully');
   } else {
    this.toasterService.showToasterWithAction('Some deletions failed', 'OK');
   }
    
   return allSuccess;
    }



  

  async savefuelEntries(data: any,selectedIds:any) {
    let allSuccess = true;
    const savePromises: Promise<boolean>[] = []; 

      savePromises.push(
        this.fuelEntryService.createfuelEntry(data)
          .then((res) => { 
            if(res){
            this.updateFuelStatementVerificationFlag(selectedIds)
            }       
           return res?true:false;
          }
          )
          .catch(err => {
            return false;
          })
      );
   

    await Promise.all(savePromises);
    return allSuccess;
  } 


  async updateFuelStatementVerificationFlag(selectedIds:any) {
    let allverifySuccess = true;
    const verifyPromises: Promise<boolean>[] = [];

    for (const id of selectedIds) {    

      verifyPromises.push(
        this.backendService.updateSpecificKey('fuelStatement',id,{IsVerified:true})
          .then(() => {              
           return true;
          }
          )
          .catch(err => {;
            allverifySuccess=false
            return false;
          })
      );
    }

    await Promise.all(verifyPromises);
    return allverifySuccess;
  } 
 

}
