import { Injectable } from '@angular/core';
import { Trip } from '../models/trip.model';
import { Vehicle } from '../models/vehicle.model';
import { Driver } from '../models/driver.model';

@Injectable({
  providedIn: 'root'
})
export class FilterService {
  filterTrips(trips: Trip[], searchTerm: string): Trip[] {
    if (!searchTerm) return trips;
    
    const term = searchTerm.toLowerCase();
    return trips.filter(trip =>
      trip.tripNumber.toLowerCase().includes(term) ||
      trip.origin.toLowerCase().includes(term) ||
      trip.destination.toLowerCase().includes(term) ||
      trip.status.toLowerCase().includes(term)
    );
  }
  
  filterVehicles(vehicles: Vehicle[], searchTerm: string): Vehicle[] {
    if (!searchTerm) return vehicles;
    
    const term = searchTerm.toLowerCase();
    return vehicles.filter(vehicle =>
      vehicle.registrationNumber.toLowerCase().includes(term) ||
      vehicle.model.toLowerCase().includes(term) ||
      vehicle.type.toLowerCase().includes(term) ||
      vehicle.status.toLowerCase().includes(term)
    );
  }
  
  filterDrivers(drivers: Driver[], searchTerm: string): Driver[] {
    if (!searchTerm) return drivers;
    
    const term = searchTerm.toLowerCase();
    return drivers.filter(driver =>
      driver.name.toLowerCase().includes(term) ||
      driver.licenseNumber.toLowerCase().includes(term) ||
      driver.contactNumber.toLowerCase().includes(term) ||
      driver.status.toLowerCase().includes(term)
    );
  }
}