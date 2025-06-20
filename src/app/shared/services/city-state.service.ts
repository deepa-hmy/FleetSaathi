import { Injectable } from '@angular/core';
import { BackendService } from './backend.service';
import { DocumentData, where } from '@firebase/firestore';
import { ToasterService } from './toaster.service';
import { firstValueFrom, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CityStateService {
  cityState$ : Observable<DocumentData[]>;
  stateList$ : Observable<DocumentData[]>;

  constructor(private backendService: BackendService, private toasterService: ToasterService) { }


  getAllState() {
    this.stateList$ = this.backendService.getCollection('stateList')
    return this.stateList$;
  }

  getAllCityStateList() {
    let query = [where("isSampleMode", "==", this.backendService.isSampleMode.value.isSampleMode)]
    this.cityState$ = this.backendService.getCollection('cityStateLists',query)
    return this.cityState$;
  }

  async createNewCity(formData: any) {
    let activityObj = {
      module: 'cityState',
      page: 'cityStateLists',
      action: 'add',
      title: 'city',
    }
    console.log("this.cityStateForm.value", formData);
    let query = [where('city', '==', formData.city), where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode,'both'])]
    const checkExist = await firstValueFrom(this.backendService.getCollection('cityStateLists', query))
    console.log('checkExist', checkExist)
    if (checkExist?.length > 0) {
      this.toasterService.showToasterWithAction(
        'Document with Option Value already exists in collection',
        'Ok'
      );
      return false;
    }
    else {
      await this.backendService.addDocumentNew('cityStateLists', formData, activityObj).then((result) => {
          this.toasterService.showToasterWithAction(
            'City Created',
            'Ok'
          );
          return true;
      }).catch(()=>{
        this.toasterService.showToasterWithAction(
          'City Creation Failed',
          'Ok'
        );
        return false;
      })
    }
    return false;

  }

  async updateCity(formData: any,id:string) {
    let activityObj = {
      module: 'cityState',
      page: 'cityStateLists',
      action: 'update',
      title: 'city',
    }
    console.log("this.cityStateForm.value", formData,id);
      await this.backendService.updateDocumentNew('cityStateLists',id,formData,activityObj).then((result) => {
          this.toasterService.showToasterWithAction(
            'City Updated',
            'Ok'
          );
          return true;
      }).catch(()=>{
        this.toasterService.showToasterWithAction(
          'City Updation Failed',
          'Ok'
        );
        return false;
      })
    return false;
  }


  async deleteCity(id:string){
    this.backendService.deleteDocument('cityStateLists', id).then(() => {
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
