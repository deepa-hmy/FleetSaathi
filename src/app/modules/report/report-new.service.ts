import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class ReportNewService {
  constructor(private http: HttpClient) { }

  exportAsPDF(data: any) {
    return new Observable<any>(observer => {
      const headers = new HttpHeaders({
        'Content-Type': 'application/json',
      });
      return (
        this.http
          // .put('http://localhost:5000/apis/export',data,
          // 'https://us-central1-fs-dev2-d4cc3.cloudfunctions.net/apis/export',
          // .put('http://161.97.95.91:5000/apis/export', data,
            .put('https://fs-reportservice.hmydynamics.com/apis/export',data,
            { headers: headers }
          )
          .subscribe({
            next: res => {
              observer.next(res);
            },
            error: err => {
              console.log('ERROR ');
              observer.error(err);
            },
            complete: () => {
              observer.complete();
            },
          })
      );
    });
  }
}
