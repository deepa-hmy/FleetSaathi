import { Injectable } from '@angular/core';
import { DocumentData, DocumentReference } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { CompanyMaster } from 'src/app/shared/interfaces/company-master';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Injectable({
  providedIn: 'root',
})
export class CompanyMasterService {
  cityStateLists$: Observable<DocumentData[]>;
  stateLists$: Observable<DocumentData[]>;
  companyMaster$: Observable<DocumentData[]>;

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService
  ) {}

  // cityLists
  /**
   * Gets the data for city dropdown
   * @returns Observable of documents
   *
   * */
  getCityStateLists() {
    this.cityStateLists$ = this.backendService.getCollection('cityStateLists');
  }

  // create companyMaster
  /**
   * Creates a new company master
   * @param formData - The data to be added
   * @returns boolean - true if successful, false if failed
   *
   */
  createCompanyMaster(formData: CompanyMaster) {
    this.toasterService.showLoader('Creating...');
    const activityObj = {
      module: 'master',
      page: 'company',
      action: 'create',
      title: formData.companyName,
    };
    return this.backendService
      .addDocumentNew('companyMaster', formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        console.log('companyMaster success', documentReference);
        this.toasterService.closeLoader();
        this.toasterService.success('Company Master Created');
        return true;
      })
      .catch(error => {
        console.error('creatCompanyMaster error', error);
        this.toasterService.showToasterWithAction(
          'Company Master Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  //get companyMaster
  /**
   * Gets the data for company master
   * @returns Observable of company
   * @example
   * getcompanyMaster().subscribe((company) => {
   * console.log('getAllCompanyMaster', company);
   * });
   *
   * */
  getAllCompanyMaster() {
    this.companyMaster$ = this.backendService.getCollection('companyMaster');
    return this.companyMaster$;
  }


  //get companyMaster
  /**
   * Gets the data for company master
   * @returns Observable of company
   * @example
   * getcompanyMaster().subscribe((company) => {
   * console.log('getAllCompanyMaster', company);
   * });
   *
   * */
  getCompanyMasterData() {
    return this.backendService.getCollection('companyMaster');
   
  }

  // get companyMaster
  /**
   * Gets the data for a company master
   * @param id - The id of the company
   * @returns Observable of company
   * @example
   * getCompanyMaster('1234567890').subscribe((company) => {
   *  console.log('getCompanyMaster', company);
   * });
   * */
  getCompanyMaster(id: string) {
    return this.backendService.getDocument('companyMaster', id);
  }

  //update companyMaster
  /**
   * Updates an existing company master
   * @param id - The id of company to be updated
   * @param formData - The data to be updated
   * @returns boolean - true if successful, false if failed
   *
   */
  updateCompanyMaster(id: string, formData: CompanyMaster) {
    console.log('updateCompanyMaster', formData);
    this.toasterService.showLoader('Updating...');
    const activityObj = {
      module: 'master',
      page: 'company',
      action: 'update',
      title: formData.companyName,
      documentId: id,
    };
    return this.backendService
      .updateDocumentNew('companyMaster', id, formData, activityObj)
      .then(() => {
        console.log('updateCompanyMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Company Master Updated');
        return true;
      })
      .catch(error => {
        console.error('updateCompanyMaster error', error);
        this.toasterService.showToasterWithAction(
          'Company Master Update Failed',
          'Ok'
        );
        return false;
      });
  }

  //delete companyMaster
  /**
   * Deletes an existing company master
   * @param id - The id of document to be deleted
   * @returns boolean - true if successful, false if failed
   *
   */
  deleteCompanyMaster(id: string) {
    this.toasterService.showLoader('Deleting...');
    return this.backendService
      .deleteDocument('companyMaster', id)
      .then(() => {
        console.log('deleteCompanyMaster success');
        this.toasterService.closeLoader();
        this.toasterService.success('Company Master Deleted');
        return true;
      })
      .catch(error => {
        console.error('deleteCompanyMaster error', error);
        this.toasterService.showToasterWithAction(
          'Company Master Delete Failed',
          'Ok'
        );
        return false;
      });
  }
}
