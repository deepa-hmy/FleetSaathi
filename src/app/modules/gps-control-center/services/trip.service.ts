import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { environment } from '../../../../environments/environment';

import { Trip } from '../models/trip.model';
import { Vehicle } from '../models/vehicle.model';
import { Driver } from '../models/driver.model';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  count?: number;
  error?: string;
  details?: string;
}

@Injectable({
  providedIn: 'root'
})
export class TripService {
  private apiUrl = environment.apiUrl;
  
  // Cache for frequently accessed data
  private tripsCache = new Map<string, Trip>();
  private vehiclesCache = new Map<string, Vehicle>();
  private driversCache = new Map<string, Driver>();
  
  // Subjects for real-time updates
  private tripsSubject = new BehaviorSubject<Trip[]>([]);
  private vehiclesSubject = new BehaviorSubject<Vehicle[]>([]);
  private driversSubject = new BehaviorSubject<Driver[]>([]);
  
  constructor(private http: HttpClient) {
    // Initialize with empty arrays
    this.tripsSubject.next([]);
    this.vehiclesSubject.next([]);
    this.driversSubject.next([]);
  }
  
  // Trips
  getActiveTrips(): Observable<Trip[]> {
    // For now, return demo data
    return new Observable(observer => {
      const demoTrips: Trip[] = [
        {
          id: 'TR001',
          tripNumber: 'TRIP-2024-001',
          vehicleId: 'VH001',
          driverId: 'DR001',
          origin: 'Mumbai Warehouse',
          destination: 'Pune Distribution Center',
          distance: 150,
          estimatedDuration: 180,
          status: 'in_progress',
          startTime: new Date(Date.now() - 2 * 60 * 60 * 1000),
          estimatedEndTime: new Date(Date.now() + 1 * 60 * 60 * 1000),
          stops: [],
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];
      
      observer.next(demoTrips);
      observer.complete();
    });
  }
  
  // Vehicles
  getAllVehicles(): Observable<Vehicle[]> {
    return new Observable(observer => {
      const demoVehicles: Vehicle[] = [
        {
          id: 'VH001',
          registrationNumber: 'MH12AB1234',
          model: 'Tata Ace',
          type: 'mini_truck',
          status: 'on_trip',
          currentLocation: { lat: 19.0760, lng: 72.8777 },
          lastUpdated: new Date(),
          speed: 65,
          heading: 120
        }
      ];
      
      observer.next(demoVehicles);
      observer.complete();
    });
  }
  
  // Drivers
  getAllDrivers(): Observable<Driver[]> {
    return new Observable(observer => {
      const demoDrivers: Driver[] = [
        {
          id: 'DR001',
          name: 'Rajesh Kumar',
          licenseNumber: 'DL0420180034567',
          contactNumber: '+919876543210',
          status: 'on_trip',
          currentLocation: { lat: 19.0760, lng: 72.8777 },
          lastUpdated: new Date()
        }
      ];
      
      observer.next(demoDrivers);
      observer.complete();
    });
  }
  
  // Helper methods
  getVehicleName(vehicleId: string): string {
    const vehicle = this.vehiclesCache.get(vehicleId);
    return vehicle ? vehicle.registrationNumber : 'Unknown Vehicle';
  }
  
  getDriverName(driverId: string): string {
    const driver = this.driversCache.get(driverId);
    return driver ? driver.name : 'Unknown Driver';
  }
}