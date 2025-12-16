import { Injectable } from '@angular/core';
import { BackendService } from './backend.service';
import { ToasterService } from './toaster.service';
import { Observable } from 'rxjs';
import { DocumentData, orderBy, where } from '@angular/fire/firestore';

@Injectable({
  providedIn: 'root'
})
export class AddOptionService {

  optionsData$: Observable<DocumentData[]>

  constructor(private backendService: BackendService, private toasterService: ToasterService) { }

  getDataOfId(collection: string, id: string) {
    return this.backendService.getDocument(collection, id);
  }

  // getDataByValue(collection: string, value: string): Observable<DocumentData[]> {
  //   const queries = [where("value", "==", value)];
  //   return this.backendService.getCollection(collection, queries);
  // }
  getDataByValue(collection: string, value: string): Observable<DocumentData[]> {
    const queries =
      collection === 'faultItems'
        ? [where('faultType', '==', value)]
        : [where('value', '==', value)];

    return this.backendService.getCollection(collection, queries);
  }


  async getAllOptionData(params: any) {
    console.log("getAllOptionData", params);
    let queries;
    if (params?.faultType) {
      queries = [where("custom", "==", true), orderBy("faultType", 'asc'), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
    }
    else {
      queries = [where("custom", "==", true), orderBy("value", 'asc'), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
    }

    // Conditionally add queries based on the presence of ID fields
    // if (params.vehicleCategoryId) {
    //   queries.push(where('vehicleCategoryId', '==', params.vehicleCategoryId));
    // }
    // if (params.optionFaultId) {
    //   queries.push(where('optionFaultId', '==', params.optionFaultId));
    // }
    // if (params.makeId) {
    //   queries.push(where('makeId', '==', params.makeId));
    // }

    Object.entries(params).forEach(([key, value]) => {
      const normalizedKey = key.toLowerCase();
      if (normalizedKey.endsWith('id') && value !== undefined && value !== null) {
        queries.push(where(key, "==", value));
      }
    });

    if (params.type) {
      queries.push(where('type', '==', params.type));
    }

    console.log("queries 60", queries);


    this.optionsData$ = await this.backendService.getCollection(params.collection, queries);
    return this.optionsData$;
  }
  // const queries = [where('page', '==', Page),
  //   where('timestamp','>=',startDate ), 
  //   where('timestamp','<=',EndDate),
  //   orderBy('timestamp','desc')];
  // const queries = [
  //   where("custom", "==", true),
  //   orderBy("value", "asc")
  // ];

  async createNewOption(params: any) {
    console.log("createNewOption", params);
    if (params.liveData == true) {
      console.log("if part");

      params['isSampleMode'] = 'both';
    }
    else {
      console.log("else part");
      params['isSampleMode'] = this.backendService.isSampleMode.value.isSampleMode;
    }
    params['custom'] = true;
    console.log("createNewOption after", params);
    let queries;
    if (params?.value) {
      queries = [where("value", "==", params.value)];
    }
    else {
      queries = [where("faultType", "==", params.faultType)];
    }

    Object.entries(params).forEach(([key, value]) => {
      const normalizedKey = key.toLowerCase();
      if (normalizedKey.endsWith('id') && value !== undefined && value !== null) {
        queries.push(where(key, "==", value));
      }
    });

    if (params.isSampleMode == 'both') {
      let copyQueries = [...queries];
      copyQueries.push(where('isSampleMode', 'in', ['On', 'both']));
      const checkExists = await this.backendService.checkUniqueKeyWhileCreate(params.collection, '', '', copyQueries);
      console.log("checkExists", checkExists);
      if (checkExists) {
        this.toasterService.showToasterWithAction(
          'Document with Option Value already exists in collection',
          'Ok'
        );
        return false;
      }
      queries.push(where('isSampleMode', '==', 'Off'));
      const checkExists2 = await this.backendService.checkUniqueKeyWhileCreate(params.collection, '', '', queries);
      console.log("checkExists2", checkExists2);
      if (checkExists2) {
        // this.toasterService.showToasterWithAction(
        //   'Document with Option Value already exists in collection',
        //   'Ok'
        // );
        // return false;
        params['isSampleMode'] = "On";
      }

      const optionsSucess = await this.backendService.addOption(params.collection, params);
      if (optionsSucess) {
        this.toasterService.showToasterWithAction(
          'New Option Created',
          'Ok'
        );
        return true;
      }
      return false;

    }
    else {
      queries.push(where("isSampleMode", "in", [params.isSampleMode, 'both']));
    }

    const makeModelExists = await this.backendService.checkUniqueKeyWhileCreate(params.collection, '', '', queries);
    console.log("makeModelExists", makeModelExists)
    if (makeModelExists) {
      this.toasterService.showToasterWithAction(
        'Document with Option Value already exists in collection',
        'Ok'
      );
      return false;
    }
    const optionsSucess = await this.backendService.addOption(params.collection, params);
    if (optionsSucess) {
      this.toasterService.showToasterWithAction(
        'New Option Created',
        'Ok'
      );
      return true;
    }
    return false;
  }

  // async updateOption(collection:string,id:string, vehicleCategoryId:string, data:any, params:any) {
  async updateOption(params: any) {
    if (params.liveData) {
      params['isSampleMode'] = 'both';
    }
    else {
      params['isSampleMode'] = this.backendService.isSampleMode.value.isSampleMode;
    }
    params['custom'] = true;
    console.log("params service", params);
    const docId = params.id;
    delete params.id;
    params.collection === "reasonMaster" ? delete params.vehicleCategoryId : '';

    console.log("params", params, docId);


    this.backendService.updateDoc(params.collection, docId, params).then(() => {
      this.toasterService.showToasterWithAction(
        'Option Updated Successfully',
        'Ok'
      );
      return true;
    }, err => {
      this.toasterService.showToasterWithAction(
        'Something went wrong try again',
        'Ok'
      );
      return false
    })

  }

  async deleteOption(collection: string, id: string) {
    this.backendService.deleteDocument(collection, id).then(() => {
      this.toasterService.showToasterWithAction(
        'Option deleted Successfully',
        'Ok'
      );
      return true;
    }, err => {
      this.toasterService.showToasterWithAction(
        'Something went wrong try again',
        'Ok'
      );
      return false
    })

  }


}
