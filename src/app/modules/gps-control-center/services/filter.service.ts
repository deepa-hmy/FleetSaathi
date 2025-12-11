import { Injectable } from '@angular/core';
import { Trip, TripStatus } from '../models/trip.model';
import { Vehicle, VehicleStatus, VehicleType } from '../models/vehicle.model';
import { Driver, DriverStatus } from '../models/driver.model';

@Injectable({
  providedIn: 'root'
})
export class FilterService {
  
  /**
   * Filter trips by search term
   */
  filterTrips(trips: Trip[], searchTerm: string): Trip[] {
    if (!searchTerm || searchTerm.trim() === '') {
      return trips;
    }
    
    const term = searchTerm.toLowerCase().trim();
    
    return trips.filter(trip => {
      return (
        (trip.tripNumber && trip.tripNumber.toLowerCase().includes(term)) ||
        (trip.origin && trip.origin.toLowerCase().includes(term)) ||
        (trip.destination && trip.destination.toLowerCase().includes(term)) ||
        (trip.customerName && trip.customerName.toLowerCase().includes(term)) ||
        (trip.status && trip.status.toLowerCase().includes(term))
      );
    });
  }
  
  /**
   * Filter vehicles by search term
   */
  filterVehicles(vehicles: Vehicle[], searchTerm: string): Vehicle[] {
    if (!searchTerm || searchTerm.trim() === '') {
      return vehicles;
    }
    
    const term = searchTerm.toLowerCase().trim();
    
    return vehicles.filter(vehicle => {
      return (
        (vehicle.registrationNumber && vehicle.registrationNumber.toLowerCase().includes(term)) ||
        (vehicle.model && vehicle.model.toLowerCase().includes(term)) ||
        (vehicle.type && vehicle.type.toLowerCase().includes(term)) ||
        (vehicle.status && vehicle.status.toLowerCase().includes(term)) ||
        (vehicle.vin && vehicle.vin.toLowerCase().includes(term)) ||
        (vehicle.make && vehicle.make.toLowerCase().includes(term))
      );
    });
  }
  
  /**
   * Filter drivers by search term
   */
  filterDrivers(drivers: Driver[], searchTerm: string): Driver[] {
    if (!searchTerm || searchTerm.trim() === '') {
      return drivers;
    }
    
    const term = searchTerm.toLowerCase().trim();
    
    return drivers.filter(driver => {
      return (
        (driver.name && driver.name.toLowerCase().includes(term)) ||
        (driver.license?.number && driver.license.number.toLowerCase().includes(term)) ||
        (driver.contactNumber && driver.contactNumber.toLowerCase().includes(term)) ||
        (driver.email && driver.email.toLowerCase().includes(term)) ||
        (driver.employeeId && driver.employeeId.toLowerCase().includes(term)) ||
        (driver.status && driver.status.toLowerCase().includes(term))
      );
    });
  }
  
  /**
   * Filter by status
   */
  
  filterByStatus<T extends { status: string }>(items: T[], status: string): T[] {
    if (!status || status === 'all') {
      return items;
    }
    
    return items.filter(item => item.status === status);
  }
  
  /**
   * Filter vehicles by type
   */
  filterVehiclesByType(vehicles: Vehicle[], type: string): Vehicle[] {
    if (!type || type === 'all') {
      return vehicles;
    }
    
    return vehicles.filter(vehicle => vehicle.type === type);
  }
  
  /**
   * Sort trips by field
   */
  sortTrips(trips: Trip[], field: keyof Trip, direction: 'asc' | 'desc' = 'asc'): Trip[] {
    const sorted = [...trips];
    
    sorted.sort((a, b) => {
      let aValue: any = a[field];
      let bValue: any = b[field];
      
      // Handle undefined values
      if (aValue === undefined || aValue === null) aValue = '';
      if (bValue === undefined || bValue === null) bValue = '';
      
      // Handle nested fields for cargo weight
      if (field === 'cargoDetails' as any) {
        aValue = a.cargoDetails?.weight || 0;
        bValue = b.cargoDetails?.weight || 0;
      }
      
      // Handle dates
      if (field === 'startTime' || field === 'estimatedEndTime' || field === 'createdAt' || 
          field === 'updatedAt' || field === 'scheduledStartTime' || field === 'endTime') {
        const aDate = aValue ? new Date(aValue).getTime() : 0;
        const bDate = bValue ? new Date(bValue).getTime() : 0;
        
        if (aDate < bDate) return direction === 'asc' ? -1 : 1;
        if (aDate > bDate) return direction === 'asc' ? 1 : -1;
        return 0;
      }
      
      // Handle numbers
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        if (aValue < bValue) return direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return direction === 'asc' ? 1 : -1;
        return 0;
      }
      
      // Handle distance and duration fields
      if (field === 'distance' || field === 'estimatedDuration' || field === 'actualDuration') {
        aValue = aValue || 0;
        bValue = bValue || 0;
        
        if (aValue < bValue) return direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return direction === 'asc' ? 1 : -1;
        return 0;
      }
      
      // Handle strings - ensure they're strings
      aValue = String(aValue || '');
      bValue = String(bValue || '');
      
      if (aValue < bValue) return direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return direction === 'asc' ? 1 : -1;
      return 0;
    });
    
    return sorted;
  }
  
  /**
   * Sort vehicles by field
   */
  sortVehicles(vehicles: Vehicle[], field: keyof Vehicle, direction: 'asc' | 'desc' = 'asc'): Vehicle[] {
    const sorted = [...vehicles];
    
    sorted.sort((a, b) => {
      let aValue: any = a[field];
      let bValue: any = b[field];
      
      // Handle undefined values
      if (aValue === undefined || aValue === null) aValue = '';
      if (bValue === undefined || bValue === null) bValue = '';
      
      // Handle nested fields for specifications
      if (field === 'specifications' as any) {
        aValue = a.specifications?.capacity || 0;
        bValue = b.specifications?.capacity || 0;
      }
      
      // Handle dates
      if (field === 'lastUpdated' || field === 'createdAt' || field === 'updatedAt' || 
          field === 'lastServiceDate' || field === 'nextServiceDate') {
        const aDate = aValue ? new Date(aValue).getTime() : 0;
        const bDate = bValue ? new Date(bValue).getTime() : 0;
        
        if (aDate < bDate) return direction === 'asc' ? -1 : 1;
        if (aDate > bDate) return direction === 'asc' ? 1 : -1;
        return 0;
      }
      
      // Handle numbers - including nested specifications
      if (field === 'odometer' || field === 'fuelLevel' || field === 'speed' || 
          field === 'heading' || field === 'altitude' || field === 'fuelCapacity' ||
          field === 'fuelEfficiency') {
        aValue = aValue || 0;
        bValue = bValue || 0;
        
        if (aValue < bValue) return direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return direction === 'asc' ? 1 : -1;
        return 0;
      }
      
      // Handle strings - ensure they're strings
      aValue = String(aValue || '');
      bValue = String(bValue || '');
      
      if (aValue < bValue) return direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return direction === 'asc' ? 1 : -1;
      return 0;
    });
    
    return sorted;
  }
  
  /**
   * Get unique statuses from trips
   */
  getTripStatuses(trips: Trip[]): string[] {
    const statuses = new Set(trips.map(trip => trip.status));
    return Array.from(statuses);
  }
  
  /**
   * Get unique vehicle types
   */
  getVehicleTypes(vehicles: Vehicle[]): string[] {
    const types = new Set(vehicles.map(vehicle => vehicle.type));
    return Array.from(types);
  }
  
  /**
   * Get unique driver statuses
   */
  getDriverStatuses(drivers: Driver[]): string[] {
    const statuses = new Set(drivers.map(driver => driver.status));
    return Array.from(statuses);
  }
  
  /**
   * Filter by date range
   */
  filterByDateRange<T extends { startTime: Date | string }>(items: T[], startDate: Date, endDate: Date): T[] {
    return items.filter(item => {
      const itemDate = new Date(item.startTime);
      return itemDate >= startDate && itemDate <= endDate;
    });
  }
  
  /**
   * Search across all entities
   */
  globalSearch(
    trips: Trip[], 
    vehicles: Vehicle[], 
    drivers: Driver[], 
    searchTerm: string
  ): { trips: Trip[], vehicles: Vehicle[], drivers: Driver[] } {
    if (!searchTerm || searchTerm.trim() === '') {
      return { trips, vehicles, drivers };
    }
    
    const term = searchTerm.toLowerCase().trim();
    
    const filteredTrips = this.filterTrips(trips, term);
    const filteredVehicles = this.filterVehicles(vehicles, term);
    const filteredDrivers = this.filterDrivers(drivers, term);
    
    return {
      trips: filteredTrips,
      vehicles: filteredVehicles,
      drivers: filteredDrivers
    };
  }
  
  /**
   * Sort drivers by field
   */
  sortDrivers(drivers: Driver[], field: keyof Driver, direction: 'asc' | 'desc' = 'asc'): Driver[] {
    const sorted = [...drivers];
    
    sorted.sort((a, b) => {
      let aValue: any = a[field];
      let bValue: any = b[field];
      
      // Handle undefined values
      if (aValue === undefined || aValue === null) aValue = '';
      if (bValue === undefined || bValue === null) bValue = '';
      
      // Handle nested fields for metrics
      if (field === 'metrics' as any) {
        aValue = a.metrics?.totalTrips || 0;
        bValue = b.metrics?.totalTrips || 0;
      }
      
      // Handle dates
      if (field === 'lastUpdated' || field === 'createdAt' || field === 'updatedAt' || 
          field === 'joiningDate' || field === 'dateOfBirth' || 
          field === 'license' && a.license?.expiryDate) {
        // Handle license expiry date
        if (field === 'license') {
          aValue = a.license?.expiryDate ? new Date(a.license.expiryDate).getTime() : 0;
          bValue = b.license?.expiryDate ? new Date(b.license.expiryDate).getTime() : 0;
        } else {
          const aDate = aValue ? new Date(aValue).getTime() : 0;
          const bDate = bValue ? new Date(bValue).getTime() : 0;
          
          if (aDate < bDate) return direction === 'asc' ? -1 : 1;
          if (aDate > bDate) return direction === 'asc' ? 1 : -1;
          return 0;
        }
      }
      
      // Handle numbers - including nested metrics
      if (field === 'rating') {
        aValue = aValue || 0;
        bValue = bValue || 0;
        
        if (aValue < bValue) return direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return direction === 'asc' ? 1 : -1;
        return 0;
      }
      
      // Handle metrics fields
      if (a.metrics && b.metrics) {
        if (field === 'totalTrips' as any) {
          aValue = a.metrics.totalTrips || 0;
          bValue = b.metrics.totalTrips || 0;
        } else if (field === 'safetyScore' as any) {
          aValue = a.metrics.safetyScore || 0;
          bValue = b.metrics.safetyScore || 0;
        } else if (field === 'totalDistance' as any) {
          aValue = a.metrics.totalDistance || 0;
          bValue = b.metrics.totalDistance || 0;
        }
      }
      
      // Handle strings - ensure they're strings
      aValue = String(aValue || '');
      bValue = String(bValue || '');
      
      if (aValue < bValue) return direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return direction === 'asc' ? 1 : -1;
      return 0;
    });
    
    return sorted;
  }
  
  /**
   * Advanced vehicle filtering with multiple criteria
   */
  filterVehiclesAdvanced(vehicles: Vehicle[], filters: {
    type?: VehicleType | string;
    status?: VehicleStatus | string;
    minCapacity?: number;
    maxCapacity?: number;
    minOdometer?: number;
    maxOdometer?: number;
    fuelType?: string;
    fleetId?: string;
  }): Vehicle[] {
    return vehicles.filter(vehicle => {
      // Type filter
      if (filters.type && vehicle.type !== filters.type) {
        return false;
      }
      
      // Status filter
      if (filters.status && vehicle.status !== filters.status) {
        return false;
      }
      
      // Capacity filter
      if (filters.minCapacity !== undefined && 
          vehicle.specifications?.capacity !== undefined &&
          vehicle.specifications.capacity < filters.minCapacity) {
        return false;
      }
      
      if (filters.maxCapacity !== undefined && 
          vehicle.specifications?.capacity !== undefined &&
          vehicle.specifications.capacity > filters.maxCapacity) {
        return false;
      }
      
      // Odometer filter
      if (filters.minOdometer !== undefined && 
          vehicle.odometer !== undefined &&
          vehicle.odometer < filters.minOdometer) {
        return false;
      }
      
      if (filters.maxOdometer !== undefined && 
          vehicle.odometer !== undefined &&
          vehicle.odometer > filters.maxOdometer) {
        return false;
      }
      
      // Fuel type filter
      if (filters.fuelType && vehicle.fuelType !== filters.fuelType) {
        return false;
      }
      
      // Fleet filter
      if (filters.fleetId && vehicle.fleetId !== filters.fleetId) {
        return false;
      }
      
      return true;
    });
  }
  
  /**
   * Advanced driver filtering with multiple criteria
   */
  filterDriversAdvanced(drivers: Driver[], filters: {
    status?: DriverStatus | string;
    minRating?: number;
    maxRating?: number;
    minSafetyScore?: number;
    maxSafetyScore?: number;
    licenseType?: string;
    isActive?: boolean;
  }): Driver[] {
    return drivers.filter(driver => {
      // Status filter
      if (filters.status && driver.status !== filters.status) {
        return false;
      }
      
      // Rating filter
      if (filters.minRating !== undefined && 
          driver.rating !== undefined &&
          driver.rating < filters.minRating) {
        return false;
      }
      
      if (filters.maxRating !== undefined && 
          driver.rating !== undefined &&
          driver.rating > filters.maxRating) {
        return false;
      }
      
      // Safety score filter
      if (filters.minSafetyScore !== undefined && 
          driver.metrics?.safetyScore !== undefined &&
          driver.metrics.safetyScore < filters.minSafetyScore) {
        return false;
      }
      
      if (filters.maxSafetyScore !== undefined && 
          driver.metrics?.safetyScore !== undefined &&
          driver.metrics.safetyScore > filters.maxSafetyScore) {
        return false;
      }
      
      // License type filter
      if (filters.licenseType && 
          driver.license?.type && 
          !driver.license.type.includes(filters.licenseType as any)) {
        return false;
      }
      
      // Active status filter
      if (filters.isActive !== undefined && driver.isActive !== filters.isActive) {
        return false;
      }
      
      return true;
    });
  }
  
  /**
   * Get available vehicles (not on trip or maintenance)
   */
  getAvailableVehicles(vehicles: Vehicle[]): Vehicle[] {
    return vehicles.filter(vehicle => 
      vehicle.status === VehicleStatus.AVAILABLE
    );
  }
  
  /**
   * Get available drivers (not on trip or on leave)
   */
  getAvailableDrivers(drivers: Driver[]): Driver[] {
    return drivers.filter(driver => 
      driver.status === DriverStatus.AVAILABLE
    );
  }

  
}