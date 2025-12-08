export type VehicleType = 
  | 'mini_truck' 
  | 'pickup' 
  | 'truck' 
  | 'van' 
  | 'car';

export type VehicleStatus = 
  | 'available' 
  | 'on_trip' 
  | 'maintenance' 
  | 'offline';

export interface Vehicle {
  id: string;
  registrationNumber: string;
  model: string;
  type: VehicleType;
  
  // Specifications
  capacity?: number; // in kg
  dimensions?: {
    length: number; // in meters
    width: number;
    height: number;
  };
  fuelType?: 'diesel' | 'petrol' | 'cng' | 'electric';
  fuelCapacity?: number; // in liters
  year?: number;
  color?: string;
  
  // Tracking
  currentLocation?: {
    lat: number;
    lng: number;
    accuracy?: number;
    timestamp?: Date;
  };
  speed?: number; // km/h
  heading?: number; // degrees
  altitude?: number; // meters
  
  // Status
  status: VehicleStatus;
  currentDriverId?: string;
  currentTripId?: string;
  
  // Maintenance
  lastServiceDate?: Date;
  nextServiceDate?: Date;
  odometer?: number; // in km
  fuelLevel?: number; // percentage
  
  // Metadata
  assignedFleet?: string;
  insuranceExpiry?: Date;
  permitExpiry?: Date;
  
  createdAt: Date;
  updatedAt: Date;
  lastUpdated: Date;
  
  // Computed properties
  isMoving?: boolean;
  lastUpdateAge?: number; // seconds since last update
  distanceFromBase?: number;
}