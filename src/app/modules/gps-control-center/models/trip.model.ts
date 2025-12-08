// Make sure this file is properly structured:
export interface TripStop {
  name: string;
  location: {
    lat: number;
    lng: number;
  };
  type: 'pickup' | 'delivery' | 'stop' | 'checkpoint';
  sequence: number;
  arrivedAt?: Date;
  departedAt?: Date;
  status?: 'pending' | 'arrived' | 'departed';
}

export interface CargoDetails {
  type: string;
  weight: number; // in kg
  units: number;
  description?: string;
  value?: number;
  hazardous?: boolean;
  temperatureControl?: boolean;
}

export interface Trip {
  id: string;
  tripNumber: string;
  vehicleId: string;
  driverId: string;
  
  origin: string;
  destination: string;
  originCoords?: {
    lat: number;
    lng: number;
  };
  destinationCoords?: {
    lat: number;
    lng: number;
  };
  
  route?: {
    lat: number;
    lng: number;
  }[];
  
  distance: number; // in kilometers
  estimatedDuration: number; // in minutes
  actualDuration?: number;
  
  status: 'pending' | 'assigned' | 'in_progress' | 'completed' | 'cancelled' | 'delayed';
  
  startTime: Date;
  endTime?: Date;
  estimatedEndTime?: Date;
  
  stops: TripStop[];
  cargoDetails?: CargoDetails;
  
  customerName?: string;
  customerContact?: string;
  
  notes?: string;
  
  createdAt: Date;
  updatedAt: Date;
  
  // Computed properties (client-side)
  progress?: number; // 0-100
  currentLocation?: {
    lat: number;
    lng: number;
  };
  currentSpeed?: number;
  eta?: Date;
  isDelayed?: boolean;
  delayMinutes?: number;
}

// Add an export statement if you want to export multiple interfaces together
export type { Trip as ITrip };