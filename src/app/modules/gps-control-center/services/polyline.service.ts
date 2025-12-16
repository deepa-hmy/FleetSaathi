import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class PolylineService {
  // Decode polyline string to coordinates
  decodePolyline(encoded: string): { lat: number; lng: number }[] {
    const points: { lat: number; lng: number }[] = [];
    let index = 0, lat = 0, lng = 0;
    
    while (index < encoded.length) {
      let b, shift = 0, result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlat = ((result & 1) ? ~(result >> 1) : (result >> 1));
      lat += dlat;
      
      shift = 0;
      result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlng = ((result & 1) ? ~(result >> 1) : (result >> 1));
      lng += dlng;
      
      points.push({ lat: lat / 1e5, lng: lng / 1e5 });
    }
    
    return points;
  }
  
  // Encode coordinates to polyline string
  encodePolyline(points: { lat: number; lng: number }[]): string {
    let encoded = '';
    
    let prevLat = 0;
    let prevLng = 0;
    
    points.forEach(point => {
      const lat = Math.round(point.lat * 1e5);
      const lng = Math.round(point.lng * 1e5);
      
      encoded += this.encodeNumber(lat - prevLat);
      encoded += this.encodeNumber(lng - prevLng);
      
      prevLat = lat;
      prevLng = lng;
    });
    
    return encoded;
  }
  
  private encodeNumber(num: number): string {
    let encoded = '';
    num = num < 0 ? ~(num << 1) : (num << 1);
    
    while (num >= 0x20) {
      encoded += String.fromCharCode((0x20 | (num & 0x1f)) + 63);
      num >>= 5;
    }
    
    encoded += String.fromCharCode(num + 63);
    return encoded;
  }
}