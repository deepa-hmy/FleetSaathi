import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ValidationService } from 'src/app/shared/services/validation.service';

@Injectable({
  providedIn: 'root',
})
export class ReportNewService {
  constructor(private http: HttpClient, public loaderService: ValidationService) { }

  exportAsPDF(data: any) {
    return new Observable<any>(observer => {
      const headers = new HttpHeaders({
        'Content-Type': 'application/json',
      });
      return (
        this.http
          // 'https://us-central1-fs-dev2-d4cc3.cloudfunctions.net/apis/export',
          // .put('http://161.97.95.91:5000/apis/export', data,
          .put('http://localhost:5010/apis/export', data,
            // .put('https://fs-reportservice.hmydynamics.com/apis/export', data,
            { headers: headers }
          )
          .subscribe({
            next: res => {
              observer.next(res);
            },
            error: err => {
              this.loaderService.showLoader = false;
              console.log('ERROR ');
              observer.error(err);
            },
            complete: () => {
              this.loaderService.showLoader = false;
              observer.complete();
            },
          })
      );
    });
  }
}
