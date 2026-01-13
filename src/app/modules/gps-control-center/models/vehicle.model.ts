// Enums
export enum VehicleType {
  MINI_TRUCK = 'mini_truck',
  PICKUP = 'pickup',
  TRUCK = 'truck',
  VAN = 'van',
  CAR = 'car',
  TRAILER = 'trailer',
  CONTAINER = 'container'
}

export enum VehicleStatus {
  AVAILABLE = 'available',
  ON_TRIP = 'on_trip',
  MAINTENANCE = 'maintenance',
  OFFLINE = 'offline',
  RESERVED = 'reserved'
}

export enum FuelType {
  DIESEL = 'diesel',
  PETROL = 'petrol',
  CNG = 'cng',
  ELECTRIC = 'electric',
  HYBRID = 'hybrid'
}

export interface VehicleLocation {
  lat: number;
  lng: number;
  accuracy?: number;
  timestamp: Date | string;
  speed?: number;
  heading?: number;
  altitude?: number;
}

export interface VehicleSpecifications {
  capacity: number; // in kg
  dimensions: {
    length: number; // in meters
    width: number;
    height: number;
  };
  payloadVolume?: number; // cubic meters
  maxLoad?: number; // kg
  axleCount?: number;
}

export interface MaintenanceRecord {
  date: Date | string;
  type: 'service' | 'repair' | 'inspection';
  description: string;
  cost?: number;
  odometer: number;
  nextDueOdometer?: number;
  nextDueDate?: Date | string;
}

export interface Vehicle {
  id: string;
  registrationNumber: string;
  vin?: string; // Vehicle Identification Number
  model: string;
  make: string;
  type: VehicleType;

  hasDashcam?: boolean;
  
  // Specifications
  specifications: VehicleSpecifications;
  
  // Fuel and engine
  fuelType: FuelType;
  fuelCapacity?: number; // in liters
  fuelEfficiency?: number; // km/l or km/kWh
  year?: number;
  color?: string;
  engineNumber?: string;
  
  // Tracking
  currentLocation?: VehicleLocation;
  speed?: number; // km/h
  heading?: number; // degrees
  altitude?: number; // meters
  
  // Status
  status: VehicleStatus;
  currentDriverId?: string;
  currentTripId?: string;
  
  // Maintenance
  maintenanceRecords: MaintenanceRecord[];
  lastServiceDate?: Date | string;
  nextServiceDate?: Date | string;
  serviceInterval?: number; // km between services
  odometer: number; // in km
  fuelLevel?: number; // percentage
  engineHours?: number;
  
  // Fleet management
  fleetId?: string;
  fleetName?: string;
  baseLocation?: {
    lat: number;
    lng: number;
  };
  
  // Compliance
  insurance?: {
    provider: string;
    policyNumber: string;
    expiryDate: Date | string;
    coverageAmount?: number;
  };
  
  permit?: {
    type: string;
    number: string;
    expiryDate: Date | string;
  };
  
  fitnessCertificate?: {
    expiryDate: Date | string;
  };
  
  // Metadata
  purchaseDate?: Date | string;
  purchasePrice?: number;
  currentValue?: number;
  isOwned?: boolean;
  
  // Audit
  createdAt: Date | string;
  updatedAt: Date | string;
  lastUpdated: Date | string;
  
  // Computed properties (client-side)
  isMoving?: boolean;
  lastUpdateAge?: number; // seconds since last update
  distanceFromBase?: number;
  maintenanceDue?: boolean;
  daysUntilNextService?: number;
}

// Helper types
export type CreateVehicleDto = Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt' | 'lastUpdated'>;
export type UpdateVehicleDto = Partial<Omit<Vehicle, 'id' | 'createdAt'>>;