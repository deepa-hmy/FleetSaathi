import { Injectable } from '@angular/core';
import { BehaviorSubject, interval } from 'rxjs';
import { Trip, TripStop } from '../models/trip.model';
import { Vehicle, VehicleStatus, VehicleType } from '../models/vehicle.model';
import { Driver, DriverStatus } from '../models/driver.model';

@Injectable({
  providedIn: 'root'
})
export class MockDataService {
  private tripsSubject = new BehaviorSubject<Trip[]>([]);
  private vehiclesSubject = new BehaviorSubject<Vehicle[]>([]);
  private driversSubject = new BehaviorSubject<Driver[]>([]);
  
  private updateInterval = interval(5000); // Update every 5 seconds
  
  constructor() {
    this.generateInitialData();
    this.startLiveUpdates();
  }
  
  private generateInitialData() {
    // Generate trips
    const trips = this.generateTrips(5);
    this.tripsSubject.next(trips);
    
    // Generate vehicles
    const vehicles = this.generateVehicles(10);
    this.vehiclesSubject.next(vehicles);
    
    // Generate drivers
    const drivers = this.generateDrivers(8);
    this.driversSubject.next(drivers);
  }
  
  private startLiveUpdates() {
    this.updateInterval.subscribe(() => {
      this.updateVehicleLocations();
      this.updateTripProgress();
    });
  }
  
  private generateTrips(count: number): Trip[] {
    const trips: Trip[] = [];
    
    const cities = [
      { name: 'Mumbai', coords: { lat: 19.0760, lng: 72.8777 } },
      { name: 'Delhi', coords: { lat: 28.7041, lng: 77.1025 } },
      { name: 'Bangalore', coords: { lat: 12.9716, lng: 77.5946 } },
      { name: 'Hyderabad', coords: { lat: 17.3850, lng: 78.4867 } },
      { name: 'Chennai', coords: { lat: 13.0827, lng: 80.2707 } },
      { name: 'Kolkata', coords: { lat: 22.5726, lng: 88.3639 } },
      { name: 'Pune', coords: { lat: 18.5204, lng: 73.8567 } },
      { name: 'Ahmedabad', coords: { lat: 23.0225, lng: 72.5714 } }
    ];
    
    const statuses: Array<Trip['status']> = ['pending', 'assigned', 'in_progress', 'completed', 'cancelled'];
    
    for (let i = 1; i <= count; i++) {
      const origin = cities[Math.floor(Math.random() * cities.length)];
      const destination = cities.filter(c => c.name !== origin.name)[Math.floor(Math.random() * (cities.length - 1))];
      
      const startTime = new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000);
      const duration = Math.floor(Math.random() * 24) + 2; // 2-26 hours
      const estimatedEndTime = new Date(startTime.getTime() + duration * 60 * 60 * 1000);
      
      const trip: Trip = {
        id: `TR${i.toString().padStart(3, '0')}`,
        tripNumber: `TRIP-2024-${i.toString().padStart(4, '0')}`,
        vehicleId: `VH${Math.floor(Math.random() * 10 + 1).toString().padStart(3, '0')}`,
        driverId: `DR${Math.floor(Math.random() * 8 + 1).toString().padStart(3, '0')}`,
        origin: origin.name,
        destination: destination.name,
        originCoords: origin.coords,
        destinationCoords: destination.coords,
        distance: Math.floor(Math.random() * 1000) + 100,
        estimatedDuration: duration * 60,
        status: statuses[Math.floor(Math.random() * statuses.length)],
        startTime,
        estimatedEndTime,
        stops: this.generateStops(origin.coords, destination.coords, 3),
        createdAt: new Date(startTime.getTime() - 24 * 60 * 60 * 1000),
        updatedAt: new Date(),
        cargoDetails: {
          type: ['Electronics', 'Furniture', 'Clothing', 'Food', 'Machinery'][Math.floor(Math.random() * 5)],
          weight: Math.floor(Math.random() * 5000) + 500,
          units: Math.floor(Math.random() * 100) + 10
        },
        customerName: `Customer ${i}`
      };
      
      trips.push(trip);
    }
    
    return trips;
  }
  
  private generateStops(start: any, end: any, count: number): TripStop[] {
    const stops: TripStop[] = [];
    
    for (let i = 0; i < count; i++) {
      const t = (i + 1) / (count + 1);
      const lat = start.lat + (end.lat - start.lat) * t + (Math.random() - 0.5) * 0.5;
      const lng = start.lng + (end.lng - start.lng) * t + (Math.random() - 0.5) * 0.5;
      
      stops.push({
        name: `Stop ${i + 1}`,
        location: { lat, lng },
        type: ['stop', 'pickup', 'delivery'][Math.floor(Math.random() * 3)] as any,
        sequence: i + 1
      });
    }
    
    return stops;
  }
  
  private generateVehicles(count: number): Vehicle[] {
    const vehicles: Vehicle[] = [];
    
    const types: VehicleType[] = ['mini_truck', 'pickup', 'truck', 'van', 'car'];
    const statuses: VehicleStatus[] = ['available', 'on_trip', 'maintenance', 'offline'];
    const models = ['Tata Ace', 'Mahindra Bolero', 'Ashok Leyland', 'Eicher Pro', 'Maruti Eeco'];
    
    const cities = [
      { lat: 19.0760, lng: 72.8777 },
      { lat: 28.7041, lng: 77.1025 },
      { lat: 12.9716, lng: 77.5946 },
      { lat: 17.3850, lng: 78.4867 }
    ];
    
    for (let i = 1; i <= count; i++) {
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const city = cities[Math.floor(Math.random() * cities.length)];
      const isMoving = Math.random() > 0.5;
      
      const vehicle: Vehicle = {
        id: `VH${i.toString().padStart(3, '0')}`,
        registrationNumber: `MH${Math.floor(Math.random() * 50) + 10}AB${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`,
        model: models[Math.floor(Math.random() * models.length)],
        type: types[Math.floor(Math.random() * types.length)],
        capacity: Math.floor(Math.random() * 5000) + 1000, // Now this property exists
        year: 2018 + Math.floor(Math.random() * 6),
        fuelType: ['diesel', 'petrol', 'cng'][Math.floor(Math.random() * 3)] as any,
        odometer: Math.floor(Math.random() * 100000) + 50000,
        fuelLevel: Math.random() * 100,
        status,
        currentLocation: status !== 'offline' ? {
          lat: city.lat + (Math.random() - 0.5) * 0.1,
          lng: city.lng + (Math.random() - 0.5) * 0.1,
          accuracy: 10 + Math.random() * 20
        } : undefined,
        speed: isMoving ? Math.random() * 80 + 20 : Math.random() * 5,
        heading: Math.random() * 360,
        createdAt: new Date(),
        updatedAt: new Date(),
        lastUpdated: new Date()
      };
      
      vehicles.push(vehicle);
    }
    
    return vehicles;
  }
  
  private generateDrivers(count: number): Driver[] {
    const drivers: Driver[] = [];
    
    const firstNames = ['Rajesh', 'Suresh', 'Amit', 'Vikram', 'Sanjay', 'Deepak', 'Rahul', 'Ankit'];
    const lastNames = ['Kumar', 'Patel', 'Sharma', 'Singh', 'Verma', 'Yadav', 'Gupta', 'Joshi'];
    const statuses: DriverStatus[] = ['available', 'on_trip', 'off_duty', 'break'];
    
    for (let i = 1; i <= count; i++) {
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
      const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
      
      const driver: Driver = {
        id: `DR${i.toString().padStart(3, '0')}`,
        name: `${firstName} ${lastName}`,
        licenseNumber: `DL${Math.floor(Math.random() * 10) + 10}${Math.floor(Math.random() * 1000000).toString().padStart(6, '0')}`,
        contactNumber: `+91${Math.floor(Math.random() * 1000000000).toString().padStart(10, '0')}`,
        totalTrips: Math.floor(Math.random() * 100) + 10, // Now this property exists
        rating: 3 + Math.random() * 2,
        safetyScore: 70 + Math.random() * 30,
        status,
        currentLocation: status === 'on_trip' ? {
          lat: 19.0760 + (Math.random() - 0.5) * 0.1,
          lng: 72.8777 + (Math.random() - 0.5) * 0.1,
          accuracy: 15 + Math.random() * 10
        } : undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
        lastUpdated: new Date()
      };
      
      drivers.push(driver);
    }
    
    return drivers;
  }
  
  private updateVehicleLocations() {
    const vehicles = this.vehiclesSubject.value.map(vehicle => {
      if (vehicle.status === 'on_trip' && vehicle.currentLocation) {
        // Move vehicle slightly
        const speedKmh = vehicle.speed || 0;
        const speedDegreesPerHour = speedKmh / 111; // 1 degree ≈ 111 km
        const speedDegreesPer5Sec = speedDegreesPerHour / 720; // 5 seconds = 1/720 hour
        
        const headingRad = (vehicle.heading || 0) * Math.PI / 180;
        
        return {
          ...vehicle,
          currentLocation: {
            lat: vehicle.currentLocation.lat + Math.sin(headingRad) * speedDegreesPer5Sec,
            lng: vehicle.currentLocation.lng + Math.cos(headingRad) * speedDegreesPer5Sec,
            accuracy: vehicle.currentLocation.accuracy
          },
          lastUpdated: new Date()
        };
      }
      return vehicle;
    });
    
    this.vehiclesSubject.next(vehicles);
  }
  
  private updateTripProgress() {
    const trips = this.tripsSubject.value.map(trip => {
      if (trip.status === 'in_progress' && trip.startTime && trip.estimatedEndTime) {
        const now = new Date();
        const totalMs = trip.estimatedEndTime.getTime() - trip.startTime.getTime();
        const elapsedMs = now.getTime() - trip.startTime.getTime();
        const progress = Math.min(100, (elapsedMs / totalMs) * 100);
        
        // Check if trip should be completed
        if (progress >= 100) {
          return {
            ...trip,
            status: 'completed',
            endTime: now,
            updatedAt: now
          };
        }
        
        return {
          ...trip,
          progress,
          updatedAt: now
        };
      }
      return trip;
    });
    
    this.tripsSubject.next(trips);
  }
  
  // Public API
  getTripsObservable() {
    return this.tripsSubject.asObservable();
  }
  
  getVehiclesObservable() {
    return this.vehiclesSubject.asObservable();
  }
  
  getDriversObservable() {
    return this.driversSubject.asObservable();
  }
  
  getTrips() {
    return this.tripsSubject.value;
  }
  
  getVehicles() {
    return this.vehiclesSubject.value;
  }
  
  getDrivers() {
    return this.driversSubject.value;
  }
  
  // For testing purposes
  simulateVehicleEvent(vehicleId: string, eventType: string) {
    const vehicles = [...this.vehiclesSubject.value];
    const index = vehicles.findIndex(v => v.id === vehicleId);
    
    if (index !== -1) {
      switch (eventType) {
        case 'harsh_braking':
          vehicles[index] = {
            ...vehicles[index],
            speed: Math.max(0, (vehicles[index].speed || 0) - 30)
          };
          break;
          
        case 'speeding':
          vehicles[index] = {
            ...vehicles[index],
            speed: (vehicles[index].speed || 0) + 20
          };
          break;
          
        case 'maintenance':
          vehicles[index] = {
            ...vehicles[index],
            status: 'maintenance'
          };
          break;
      }
      
      this.vehiclesSubject.next(vehicles);
    }
  }
}