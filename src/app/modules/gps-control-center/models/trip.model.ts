// Enums for better type safety
export enum TripStopType {
  PICKUP = 'pickup',
  DELIVERY = 'delivery',
  STOP = 'stop',
  CHECKPOINT = 'checkpoint'
}

export enum TripStatus {
  PENDING = 'pending',
  ASSIGNED = 'assigned',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  DELAYED = 'delayed'
}

export enum StopStatus {
  PENDING = 'pending',
  ARRIVED = 'arrived',
  DEPARTED = 'departed'
}

export interface TripStop {
  id?: string;
  name: string;
  address?: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  type: TripStopType;
  sequence: number;
  arrivedAt?: Date | string;
  departedAt?: Date | string;
  status?: StopStatus;
  plannedArrivalTime?: Date | string;
  plannedDepartureTime?: Date | string;
  notes?: string;
  contactPerson?: string;
  contactPhone?: string;
  proofOfDelivery?: {
    signature?: string;
    photo?: string;
    timestamp?: Date;
  };
}

export interface CargoDetails {
  type: string;
  weight: number; // in kg
  units: number;
  volume?: number; // in cubic meters
  description?: string;
  value?: number;
  currency?: string;
  hazardous?: boolean;
  temperatureControl?: boolean;
  minTemperature?: number;
  maxTemperature?: number;
  handlingInstructions?: string;
  requiredDocuments?: string[];
}

export interface TripMetrics {
  distanceTravelled?: number;
  fuelConsumed?: number;
  idleTime?: number; // in minutes
  stopsMade?: number;
  averageSpeed?: number;
  maxSpeed?: number;
}

export interface Trip {
  id: string;
  tripNumber: string;
  vehicleId: string;
  driverId: string;
  
  // Route information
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
  
  // Route geometry
  routePolyline?: string; // Encoded polyline for efficiency


  waypoints?: Array<{
    lat: number;
    lng: number;
    name?: string;
  }>;
  
  // Trip metrics
  distance: number; // in kilometers
  estimatedDuration: number; // in minutes
  actualDuration?: number;
  
  // Status
  status: TripStatus;
  subStatus?: 'loading' | 'unloading' | 'waiting' | 'in_transit';
  
  // Timing
  scheduledStartTime: Date | string;
  scheduledEndTime?: Date | string;
  startTime?: Date | string;
  endTime?: Date | string;
  estimatedEndTime?: Date | string;
  
  // Stops and cargo
  stops: TripStop[];
  cargoDetails?: CargoDetails;
  
  // Customer information
  customerId?: string;
  customerName?: string;
  customerContact?: string;
  customerEmail?: string;
  
  // Documents
  tripDocuments?: {
    waybill?: string;
    invoice?: string;
    pod?: string; // Proof of Delivery
  };
  
  // Notes and metadata
  notes?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  
  // Trip metrics
  metrics?: TripMetrics;
  
  // Audit fields
  createdBy?: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  completedAt?: Date | string;
  
  // Computed properties (client-side)
  progress?: number; // 0-100
  currentLocation?: {
    lat: number;
    lng: number;
    timestamp?: Date;
    accuracy?: number;
  };
  currentSpeed?: number;
  eta?: Date | string;
  isDelayed?: boolean;
  delayMinutes?: number;
  delayReason?: string;
}

// Helper type for creating new trips
export type CreateTripDto = Omit<Trip, 'id' | 'createdAt' | 'updatedAt' | 'tripNumber'> & {
  tripNumber?: string;
};

// Type for updating trips
export type UpdateTripDto = Partial<Omit<Trip, 'id' | 'createdAt' | 'updatedAt'>>;

// Type for trip filters
export interface TripFilters {
  status?: TripStatus | TripStatus[];
  driverId?: string;
  vehicleId?: string;
  startDate?: Date;
  endDate?: Date;
  customerId?: string;
}