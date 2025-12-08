import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class TelemetryService {
  private apiUrl = environment.apiUrl + '/telemetry';
  private telemetrySubject = new Subject<any>();
  
  constructor(private http: HttpClient) {}
  
  getRealTimeTelemetry(): Observable<any> {
    return this.telemetrySubject.asObservable();
  }
  
  getVehicleHistory(vehicleId: string, startTime: Date, endTime: Date) {
    return this.http.get(`${this.apiUrl}/history/${vehicleId}`, {
      params: {
        start: startTime.toISOString(),
        end: endTime.toISOString()
      }
    });
  }
}