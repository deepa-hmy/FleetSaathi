// Enums
export enum DriverStatus {
  AVAILABLE = 'available',
  ON_TRIP = 'on_trip',
  OFF_DUTY = 'off_duty',
  BREAK = 'break',
  LEAVE = 'leave',
  TRAINING = 'training',
  SUSPENDED = 'suspended'
}

export enum LicenseType {
  LMV = 'lmv', // Light Motor Vehicle
  MCWG = 'mcwg', // Motor Cycle With Gear
  HMV = 'hmv', // Heavy Motor Vehicle
  TRUCK = 'truck',
  TRAILER = 'trailer',
  PICKUP = 'pickup',
  VAN = 'van'
}

export interface DriverLocation {
  lat: number;
  lng: number;
  accuracy?: number;
  timestamp: Date | string;
  speed?: number;
  heading?: number;
}

export interface LicenseInfo {
  number: string;
  type: LicenseType[];
  expiryDate: Date | string;
  issueDate?: Date | string;
  issuingAuthority?: string;
  verified?: boolean;
}

export interface EmergencyContact {
  name: string;
  relationship: string;
  phone: string;
  email?: string;
  address?: string;
}

export interface DriverMetrics {
  totalTrips: number;
  totalDistance: number; // in km
  totalHours: number;
  safetyScore: number; // 0-100
  efficiencyScore: number; // 0-100
  onTimeDeliveryRate: number; // percentage
  fuelEfficiency?: number; // km/l average
  incidents?: number;
}

export interface Shift {
  startTime: string; // Format: "HH:mm"
  endTime: string;
  days: number[]; // 0-6 (Sunday-Saturday)
  timezone?: string;
}

export interface Driver {
  licenseNumber: any;
  id: string;
  employeeId: string;
  name: string;
  
  // Personal information
  dateOfBirth?: Date | string;
  gender?: 'male' | 'female' | 'other';
  
  // Contact information
  contactNumber: string;
  email: string;
  address: {
    street: string;
    city: string;
    state: string;
    country: string;
    pincode: string;
  };
  alternatePhone?: string;
  
  // License and documents
  license: LicenseInfo;
  aadharNumber?: string;
  panNumber?: string;
  
  // Employment details
  joiningDate: Date | string;
  department: string;
  designation: string;
  reportingManager?: string;
  employmentType: 'permanent' | 'contract' | 'freelance';
  
  // Shift and availability
  shift?: Shift;
  status: DriverStatus;
  currentVehicleId?: string;
  currentTripId?: string;
  
  // Location tracking
  currentLocation?: DriverLocation;
  
  // Performance metrics
  metrics: DriverMetrics;
  rating?: number; // 1-5
  badges?: string[]; // e.g., ['safe_driver', 'on_time', 'efficient']
  
  // Documents
  documents?: {
    profilePhoto?: string;
    licenseCopy?: string;
    aadharCopy?: string;
    panCopy?: string;
    medicalCertificate?: {
      expiryDate: Date | string;
      fileUrl?: string;
    };
  };
  
  // Emergency contact
  emergencyContact: EmergencyContact;
  
  // Bank details (optional, for payroll)
  bankDetails?: {
    accountNumber: string;
    bankName: string;
    ifscCode: string;
    accountHolderName: string;
  };
  
  // Metadata
  isActive: boolean;
  tags?: string[];
  
  // Audit
  createdAt: Date | string;
  updatedAt: Date | string;
  lastUpdated: Date | string;
  
  // Computed properties (client-side)
  isOnline?: boolean;
  workingHoursThisWeek?: number;
  workingHoursToday?: number;
  lastTripDate?: Date;
  nextAvailable?: Date;
}

// Helper types
export type CreateDriverDto = Omit<Driver, 'id' | 'createdAt' | 'updatedAt' | 'lastUpdated' | 'metrics'> & {
  metrics?: Partial<DriverMetrics>;
};

export type UpdateDriverDto = Partial<Omit<Driver, 'id' | 'createdAt'>>;