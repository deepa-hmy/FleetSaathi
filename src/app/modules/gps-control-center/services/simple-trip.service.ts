import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { Trip } from '../models/trip.model';
import { Vehicle } from '../models/vehicle.model';
import { Driver } from '../models/driver.model';

@Injectable({
  providedIn: 'root'
})
export class SimpleTripService {
  
  getActiveTrips(): Observable<Trip[]> {
    const trips: Trip[] = [
      {
        id: 'TR001',
        tripNumber: 'TRP2024001',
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
      },
      {
        id: 'TR002',
        tripNumber: 'TRP2024002',
        vehicleId: 'VH002',
        driverId: 'DR002',
        origin: 'Delhi Depot',
        destination: 'Jaipur Hub',
        distance: 280,
        estimatedDuration: 320,
        status: 'in_progress',
        startTime: new Date(Date.now() - 4 * 60 * 60 * 1000),
        estimatedEndTime: new Date(Date.now() + 2 * 60 * 60 * 1000),
        stops: [],
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
    
    return of(trips);
  }
  
  getAllVehicles(): Observable<Vehicle[]> {
    const vehicles: Vehicle[] = [
      {
        id: 'VH001',
        registrationNumber: 'MH12AB1234',
        model: 'Tata Ace',
        type: 'mini_truck',
        status: 'on_trip',
        currentLocation: { lat: 19.0760, lng: 72.8777 },
        speed: 65,
        heading: 120,
        lastUpdated: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'VH002',
        registrationNumber: 'DL05CD5678',
        model: 'Mahindra Bolero',
        type: 'pickup',
        status: 'on_trip',
        currentLocation: { lat: 28.7041, lng: 77.1025 },
        speed: 72,
        heading: 45,
        lastUpdated: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'VH003',
        registrationNumber: 'KA01EF9012',
        model: 'Ashok Leyland',
        type: 'truck',
        status: 'available',
        currentLocation: { lat: 12.9716, lng: 77.5946 },
        lastUpdated: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
    
    return of(vehicles);
  }
  
  getAllDrivers(): Observable<Driver[]> {
    const drivers: Driver[] = [
      {
        id: 'DR001',
        name: 'Rajesh Kumar',
        licenseNumber: 'DL0420180034567',
        contactNumber: '+919876543210',
        status: 'on_trip',
        currentLocation: { lat: 19.0760, lng: 72.8777 },
        lastUpdated: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'DR002',
        name: 'Suresh Patel',
        licenseNumber: 'MH0120190056789',
        contactNumber: '+919876543211',
        status: 'on_trip',
        currentLocation: { lat: 28.7041, lng: 77.1025 },
        lastUpdated: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'DR003',
        name: 'Amit Sharma',
        licenseNumber: 'KA0220170043210',
        contactNumber: '+919876543212',
        status: 'available',
        currentLocation: { lat: 12.9716, lng: 77.5946 },
        lastUpdated: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
    
    return of(drivers);
  }
  
  getVehicleName(vehicleId: string): string {
    const vehicles = this.getAllVehicles().subscribe();
    return vehicles[0]?.registrationNumber || 'Unknown Vehicle';
  }
  
  getDriverName(driverId: string): string {
    const drivers = this.getAllDrivers().subscribe();
    return drivers[0]?.name || 'Unknown Driver';
  }
}