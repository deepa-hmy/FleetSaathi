import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BackendService } from './backend.service';
import { CompanyMaster } from '../interfaces/company-master';
import { ValidationService } from './validation.service';
import { ToasterService } from './toaster.service';

@Injectable({
  providedIn: 'root',
})
export class ReportService {
  companyDetails: any;
  constructor(
    private backendService: BackendService,
    private http: HttpClient,
    public validationServices: ValidationService,
    public toasterServices: ToasterService
  ) {
    this.getCompanyDetails();
  }

  exportAsPDF(data: any) {
    return new Observable<any>(observer => {
      return this.http
         .put('https://fs-reportservice.hmydynamics.com/apis/export', data)
        //.put('http://localhost:5010/apis/export', data)
        .subscribe({
          next: res => {
            console.log("res", res);

            observer.next(res);
          },
          error: err => {
            console.log('ERROR ');
            this.validationServices.showLoader = false
            this.toasterServices.error('Error generating pdf...');
            observer.error(err);
            return err;
          },
          complete: () => {
            observer.complete();
          },
        });
    });
  }


  getCompanyDetails() {
    this.backendService.getCollection('companyMaster').subscribe(data => {
      this.companyDetails = data;
      console.log("this.sharedReportService.companyDetails", this.companyDetails);
    });
  }


}
