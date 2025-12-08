export type DriverStatus = 
  | 'available' 
  | 'on_trip' 
  | 'off_duty' 
  | 'break' 
  | 'leave' 
  | 'training';

export interface Driver {
  id: string;
  name: string;
  
  // Identification
  licenseNumber: string;
  licenseExpiry?: Date;
  contactNumber: string;
  email?: string;
  address?: string;
  
  // Tracking
  currentLocation?: {
    lat: number;
    lng: number;
    accuracy?: number;
    timestamp?: Date;
  };
  
  // Status
  status: DriverStatus;
  currentVehicleId?: string;
  currentTripId?: string;
  
  // Employment
  employeeId?: string;
  joiningDate?: Date;
  department?: string;
  designation?: string;
  
  // Performance
  totalTrips?: number;
  totalDistance?: number; // in km
  rating?: number; // 1-5
  safetyScore?: number; // 0-100
  
  // Documents
  aadharNumber?: string;
  panNumber?: string;
  
  // Metadata
  emergencyContact?: {
    name: string;
    relationship: string;
    phone: string;
  };
  
  createdAt: Date;
  updatedAt: Date;
  lastUpdated: Date;
  
  // Computed properties
  isActive?: boolean;
  shiftTiming?: {
    start: string;
    end: string;
  };
  workingHoursThisWeek?: number;
}