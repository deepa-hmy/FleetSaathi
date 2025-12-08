import { Injectable } from '@angular/core';
import { Observable, Subject, timer, Subscription } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface WebSocketMessage {
  type: string;
  [key: string]: any;
}

@Injectable({
  providedIn: 'root'
})
export class WebSocketService {
  private connectionStatus$ = new Subject<boolean>();
  private messages$ = new Subject<WebSocketMessage>();
  
  constructor() {
    // For demo purposes, simulate WebSocket connection
    this.simulateConnection();
  }
  
  private simulateConnection() {
    console.log('Simulating WebSocket connection for GPS Control Center');
    this.connectionStatus$.next(true);
    
    // Simulate vehicle updates every 3 seconds
    setInterval(() => {
      this.messages$.next({
        type: 'vehicle_update',
        vehicleId: 'VH001',
        data: {
          location: {
            lat: 19.0760 + (Math.random() - 0.5) * 0.01,
            lng: 72.8777 + (Math.random() - 0.5) * 0.01
          },
          speed: 60 + Math.random() * 20,
          heading: Math.random() * 360,
          timestamp: new Date().toISOString(),
          status: 'moving'
        }
      });
    }, 3000);
  }
  
  getMessages(): Observable<WebSocketMessage> {
    return this.messages$.asObservable();
  }
  
  getConnectionStatus(): Observable<boolean> {
    return this.connectionStatus$.asObservable();
  }
  
  // For demo purposes
  subscribeToVehicle(vehicleId: string) {
    console.log(`Subscribed to vehicle ${vehicleId}`);
  }
  
  unsubscribeFromVehicle(vehicleId: string) {
    console.log(`Unsubscribed from vehicle ${vehicleId}`);
  }
  
  disconnect() {
    console.log('WebSocket disconnected');
    this.connectionStatus$.next(false);
  }
}