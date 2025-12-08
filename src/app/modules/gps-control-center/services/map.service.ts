import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class MapService {
  private apiUrl = environment.apiUrl + '/maps';
  
  constructor(private http: HttpClient) {}
  
  getRoute(origin: string, destination: string, waypoints?: string[]) {
    return this.http.post(`${this.apiUrl}/route`, {
      origin,
      destination,
      waypoints,
      mode: 'driving'
    });
  }
  
  reverseGeocode(lat: number, lng: number) {
    return this.http.get(`${this.apiUrl}/reverse-geocode`, {
      params: { lat: lat.toString(), lng: lng.toString() }
    });
  }
  
  searchPlaces(query: string, location?: { lat: number; lng: number }) {
    const params: any = { query };
    if (location) {
      params.lat = location.lat;
      params.lng = location.lng;
    }
    
    return this.http.get(`${this.apiUrl}/places`, { params });
  }
}