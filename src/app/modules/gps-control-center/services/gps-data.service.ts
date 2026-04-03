import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of, BehaviorSubject, throwError, forkJoin } from 'rxjs';
import { map, catchError, tap, shareReplay } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';

import { Trip, TripStatus } from '../models/trip.model';
import { Vehicle, VehicleType, VehicleStatus, VehicleLocation, FuelType } from '../models/vehicle.model';
import { Driver, DriverStatus, DriverLocation, LicenseType } from '../models/driver.model';
import { object } from '@angular/fire/database';
import { BackendService } from '@app/shared/services/backend.service';
import { DocumentData } from '@angular/fire/firestore';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  count?: number;
  timestamp?: string;
  message?: string;
  error?: string;
}

@Injectable({
  providedIn: 'root'
})
export class GpsDataService {
  private apiUrl = environment.apiUrl;
  
  // Subjects for real-time updates
  private tripsSubject = new BehaviorSubject<Trip[]>([]);
  private vehiclesSubject = new BehaviorSubject<Vehicle[]>([]);
  private driversSubject = new BehaviorSubject<Driver[]>([]);
  
  // Cache for frequently accessed data
  private tripsCache = new Map<string, Trip>();
  private vehiclesCache = new Map<string, Vehicle>();
  private driversCache = new Map<string, Driver>();
  
  // Cache for observables
  private activeTrips$: Observable<Trip[]> | null = null;
  private allVehicles$: Observable<Vehicle[]> | null = null;
  private allDrivers$: Observable<Driver[]> | null = null;
  allGPSDevices$:Observable<DocumentData[]>
  
  constructor(private http: HttpClient,private backendService:BackendService) {
    console.log('GPS Data Service initialized with API URL:', this.apiUrl);
  }



  getAllGPSDevices(){
   return this.allGPSDevices$=this.backendService.getCollection('gps_devices');

  }
  
  // ===================== TRIPS =====================
  
  /**
   * Get all active trips
   */
  getActiveTrips(refresh: boolean = false): Observable<Trip[]> {
    if (!refresh && this.activeTrips$) {
      return this.activeTrips$;
    }
    const AID= localStorage.getItem('AID');
    const isSampleMode=this.backendService.isSampleMode.value.isSampleMode;
    this.activeTrips$ = this.http.get<ApiResponse<Trip[]>>(`${this.apiUrl}/gps/trips/active?AID=${AID}&isSampleMode=${isSampleMode}`).pipe(
      map(response => { 
        if (response.success) {
          // Update cache
          response.data.forEach(trip => {
            this.tripsCache.set(trip.id, trip);
          });
          
          // Update subject
          this.tripsSubject.next(response.data);
          return response.data;
        } else {
          throw new Error(response.error || 'Failed to fetch trips');
        }
      }),
      catchError(error => {
        console.error('Error fetching active trips:', error);
        // Return demo data if API fails
        return [];
      }),
      shareReplay(1)
    );
    
    return this.activeTrips$;
  }
  
  /**
   * Get trip by ID
   */
  getTripById(tripId: string): Observable<Trip> {
    // Check cache first
    const cachedTrip = this.tripsCache.get(tripId);
    if (cachedTrip) {
      return of(cachedTrip);
    }
    
    return this.http.get<ApiResponse<Trip>>(`${this.apiUrl}/gps/trips/${tripId}`).pipe(
      map(response => {
        if (response.success) {
          this.tripsCache.set(tripId, response.data);
          return response.data;
        } else {
          throw new Error(response.error || 'Trip not found');
        }
      }),
      catchError(error => {
        console.error(`Error fetching trip ${tripId}:`, error);
        return this.getDemoTrip(tripId);
      })
    );
  }
  
  // ===================== VEHICLES =====================
  
  /**
   * Get all vehicles
   */

 

 
  getAllVehicles(refresh: boolean = false): Observable<Vehicle[]> {
    if (!refresh && this.allVehicles$) {
      return this.allVehicles$;
    }
    const AID= localStorage.getItem('AID');
    this.allVehicles$ = this.http.get<ApiResponse<Vehicle[]>>(`${this.apiUrl}/gps/vehicles?AID=${AID}`).pipe(
      map(response => {
        if (response.success) {       
        
          // Update cache
          response.data.forEach(vehicle => {
            this.vehiclesCache.set(vehicle.id, vehicle);
          });
          
          // Update subject
          this.vehiclesSubject.next( response.data);
          return  response.data;
        } else {
          throw new Error(response.error || 'Failed to fetch vehicles');
        }
      }),
      catchError(error => {
        console.error('Error fetching vehicles:', error);
        // Return demo data if API fails
        return of([] as Vehicle[]);
        //this.getDemoVehicles();
      }),
      shareReplay(1)
    );
    
    return this.allVehicles$;
  } 
  
  /**
   * Get vehicles by IDs
   */
  getVehiclesByIds(vehicleIds: string[]): Observable<Vehicle[]> {
    // Filter cached vehicles first
    const cachedVehicles: Vehicle[] = [];
    const uncachedIds: string[] = [];
    
    vehicleIds.forEach(id => {
      const cached = this.vehiclesCache.get(id);
      if (cached) {
        cachedVehicles.push(cached);
      } else {
        uncachedIds.push(id);
      }
    });
    
    if (uncachedIds.length === 0) {
      return of(cachedVehicles);
    }
    
    return this.http.post<ApiResponse<Vehicle[]>>(
      `${this.apiUrl}/gps/vehicles/by-ids`,
      { vehicleIds: uncachedIds }
    ).pipe(
      map(response => {
        if (response.success) {
          // Update cache
          response.data.forEach(vehicle => {
            this.vehiclesCache.set(vehicle.id, vehicle);
          });
          
          // Combine cached and new vehicles
          const allVehicles = [...cachedVehicles, ...response.data];
          
          // Update subject
          this.vehiclesSubject.next(allVehicles);
          return allVehicles;
        } else {
          throw new Error(response.error || 'Failed to fetch vehicles');
        }
      }),
      catchError(error => {
        console.error('Error fetching vehicles by IDs:', error);
        // Return cached vehicles only
        return of(cachedVehicles);
      })
    );
  }
  
  // ===================== DRIVERS =====================
  
  /**
   * Get all drivers
   */
  getAllDrivers(refresh: boolean = false): Observable<Driver[]> {
    if (!refresh && this.allDrivers$) {
      return this.allDrivers$;
    }
    const AID= localStorage.getItem('AID');
    this.allDrivers$ = this.http.get<ApiResponse<Driver[]>>(`${this.apiUrl}/gps/drivers?AID=${AID}`).pipe(
      map(response => {
        if (response.success) {
          // Update cache
          response.data.forEach(driver => {
            this.driversCache.set(driver.id, driver);
          });
          
          // Update subject
          this.driversSubject.next(response.data);
          return response.data;
        } else {
          throw new Error(response.error || 'Failed to fetch drivers');
        }
      }),
      catchError(error => {
        console.error('Error fetching drivers:', error);
        // Return demo data if API fails
        return of([] as Driver[]);
        //getDemoDrivers
      }),
      shareReplay(1)
    );
    
    return this.allDrivers$;
  }
  
  // ===================== OBSERVABLES =====================
  
  /**
   * Get trips observable for real-time updates
   */
  getTripsObservable(): Observable<Trip[]> {
    return this.tripsSubject.asObservable();
  }
  
  /**
   * Get vehicles observable for real-time updates
   */
  getVehiclesObservable(): Observable<Vehicle[]> {
    return this.vehiclesSubject.asObservable();
  }
  
  /**
   * Get drivers observable for real-time updates
   */
  getDriversObservable(): Observable<Driver[]> {
    return this.driversSubject.asObservable();
  }
  
  // ===================== HELPER METHODS =====================
  
  /**
   * Get vehicle name by ID
   */
  getVehicleName(vehicleId: string): string {
    const vehicle = this.vehiclesCache.get(vehicleId);
    return vehicle ? vehicle.registrationNumber : `Vehicle ${vehicleId}`;
  }
  
  /**
   * Get driver name by ID
   */
  getDriverName(driverId: string): string {
    const driver = this.driversCache.get(driverId);
    return driver ? driver.name : `Driver ${driverId}`;
  }
  
  /**
   * Get trip number by ID
   */
  getTripNumber(tripId: string): string {
    const trip = this.tripsCache.get(tripId);
    return trip ? trip.tripNumber : `Trip ${tripId}`;
  }
  
  /**
   * Update vehicle location (for real-time updates)
   */
  updateVehicleLocation(vehicleId: string, location: { lat: number, lng: number }, speed?: number): void {
    const vehicle = this.vehiclesCache.get(vehicleId);
    if (vehicle) {
      const vehicleLocation: VehicleLocation = {
        lat: location.lat,
        lng: location.lng,
        timestamp: new Date(),
        accuracy: 10
      };
      
      vehicle.currentLocation = vehicleLocation;
      if (speed !== undefined) vehicle.speed = speed;
      vehicle.lastUpdated = new Date();
      this.vehiclesCache.set(vehicleId, vehicle);
      
      // Update subject
      const currentVehicles = this.vehiclesSubject.value;
      const index = currentVehicles.findIndex(v => v.id === vehicleId);
      if (index !== -1) {
        currentVehicles[index] = { ...vehicle };
        this.vehiclesSubject.next([...currentVehicles]);
      }
    }
  }
  
  /**
   * Refresh all data
   */
  refreshAll(): Observable<[Trip[], Vehicle[], Driver[]]> {
    // Clear cache
    this.activeTrips$ = null;
    this.allVehicles$ = null;
    this.allDrivers$ = null;
    
    // Use forkJoin to fetch all data in parallel
    return forkJoin({
      trips: this.getActiveTrips(true),
      vehicles: this.getAllVehicles(true),
      drivers: this.getAllDrivers(true)
    }).pipe(
      map(({ trips, vehicles, drivers }) => [trips, vehicles, drivers] as [Trip[], Vehicle[], Driver[]])
    );
  }
  
  /**
   * Clear all cache
   */
  clearCache(): void {
    this.tripsCache.clear();
    this.vehiclesCache.clear();
    this.driversCache.clear();
    this.activeTrips$ = null;
    this.allVehicles$ = null;
    this.allDrivers$ = null;
    this.tripsSubject.next([]);
    this.vehiclesSubject.next([]);
    this.driversSubject.next([]);
  }
  
  // ===================== DEMO DATA (Fallback) =====================
  
  private getDemoTrips(): Observable<Trip[]> {
    const demoTrips: Trip[] = [
      {
        id: 'TR001',
        tripNumber: 'TRP2024001',
        vehicleId: 'VH002',
        driverId: 'DR001',
        origin: 'Mumbai Warehouse',
        destination: 'Pune Distribution Center',
        distance: 150,
        estimatedDuration: 180,
        status: TripStatus.IN_PROGRESS,
        scheduledStartTime: new Date(Date.now() - 2 * 60 * 60 * 1000),
        startTime: new Date(Date.now() - 2 * 60 * 60 * 1000),
        estimatedEndTime: new Date(Date.now() + 1 * 60 * 60 * 1000),
        stops: [],
        createdAt: new Date(),
        updatedAt: new Date(),
        cargoDetails: {
          type: 'Electronics',
          weight: 500,
          units: 10,
          description: 'Mobile phones and accessories'
        },
        customerName: 'TechMart India',
        customerContact: '+919876543210'
      },
      {
        id: 'TR002',
        tripNumber: 'TRP2024002',
        vehicleId: 'VH005',
        driverId: 'DR002',
        origin: 'Pune Manufacturing Unit',
        destination: 'Bangalore Tech Park',
        distance: 840,
        estimatedDuration: 960,
        status: TripStatus.IN_PROGRESS,
        scheduledStartTime: new Date(Date.now() - 8 * 60 * 60 * 1000),
        startTime: new Date(Date.now() - 8 * 60 * 60 * 1000),
        estimatedEndTime: new Date(Date.now() + 8 * 60 * 60 * 1000),
        stops: [],
        createdAt: new Date(),
        updatedAt: new Date(),
        cargoDetails: {
          type: 'Machinery Parts',
          weight: 2000,
          units: 5,
          description: 'Industrial machinery components'
        },
        customerName: 'Precision Engineering Ltd',
        customerContact: '+919876543211'
      }
    ];
    
    // Update cache
    demoTrips.forEach(trip => {
      this.tripsCache.set(trip.id, trip);
    });
    
    this.tripsSubject.next(demoTrips);
    return of(demoTrips);
  }
  
  private getDemoTrip(tripId: string): Observable<Trip> {
    const demoTrip: Trip = {
      id: tripId,
      tripNumber: `TRP2024${tripId.substring(2)}`,
      vehicleId: 'VH001',
      driverId: 'DR001',
      origin: 'Demo Origin',
      destination: 'Demo Destination',
      distance: 100,
      estimatedDuration: 120,
      status: TripStatus.IN_PROGRESS,
      scheduledStartTime: new Date(),
      startTime: new Date(),
      estimatedEndTime: new Date(Date.now() + 2 * 60 * 60 * 1000),
      stops: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      cargoDetails: {
        type: 'General Goods',
        weight: 300,
        units: 15,
        description: 'Sample cargo for demo'
      }
    };
    
    this.tripsCache.set(tripId, demoTrip);
    return of(demoTrip);
  }
  
  private getDemoVehicles(): Observable<Vehicle[]> {
    const demoVehicles: Vehicle[] = [
      // {
      //   id: 'VH001',
      //   registrationNumber: 'MH12AB1234',
      //   vin: '1HGCM82633A123456',
      //   model: 'Tata Ace',
      //   make: 'Tata Motors',
      //   type: VehicleType.MINI_TRUCK,
      //   specifications: {
      //     capacity: 750,
      //     dimensions: {
      //       length: 3.5,
      //       width: 1.6,
      //       height: 1.8
      //     }
      //   },
      //   fuelType: FuelType.DIESEL,
      //   status: VehicleStatus.AVAILABLE,
      //   odometer: 45000,
      //   currentLocation: {
      //     lat: 19.0760,
      //     lng: 72.8777,
      //     timestamp: new Date(),
      //     accuracy: 15
      //   },
      //   lastUpdated: new Date(),
      //   createdAt: new Date(),
      //   updatedAt: new Date(),
      //   maintenanceRecords: []
      // },
      // {
      //   id: 'VH002',
      //   registrationNumber: 'MH12CD5678',
      //   vin: '2FMDK48C98BA98765',
      //   model: 'Bolero',
      //   make: 'Mahindra',
      //   type: VehicleType.PICKUP,
      //   specifications: {
      //     capacity: 1200,
      //     dimensions: {
      //       length: 4.2,
      //       width: 1.8,
      //       height: 1.9
      //     }
      //   },
      //   fuelType: FuelType.DIESEL,
      //   status: VehicleStatus.ON_TRIP,
      //   odometer: 75000,
      //   currentLocation: {
      //     lat: 18.7543,
      //     lng: 73.4065,
      //     timestamp: new Date(),
      //     accuracy: 10,
      //     speed: 65,
      //     heading: 120
      //   },
      //   speed: 65,
      //   heading: 120,
      //   lastUpdated: new Date(),
      //   createdAt: new Date(),
      //   updatedAt: new Date(),
      //   maintenanceRecords: []
      // },
      // {
      //   id: 'VH003',
      //   registrationNumber: 'MH12EF9012',
      //   vin: '3GSCL53798S123789',
      //   model: 'Dost',
      //   make: 'Ashok Leyland',
      //   type: VehicleType.TRUCK,
      //   specifications: {
      //     capacity: 2500,
      //     dimensions: {
      //       length: 5.8,
      //       width: 2.1,
      //       height: 2.3
      //     }
      //   },
      //   fuelType: FuelType.DIESEL,
      //   status: VehicleStatus.MAINTENANCE,
      //   odometer: 120000,
      //   lastUpdated: new Date(),
      //   createdAt: new Date(),
      //   updatedAt: new Date(),
      //   maintenanceRecords: []
      // },
      // {
      //   id: 'VH004',
      //   registrationNumber: 'MH12GH3456',
      //   vin: '4T1BE46K68U567890',
      //   model: 'Eeco',
      //   make: 'Maruti Suzuki',
      //   type: VehicleType.VAN,
      //   specifications: {
      //     capacity: 600,
      //     dimensions: {
      //       length: 3.6,
      //       width: 1.5,
      //       height: 1.8
      //     }
      //   },
      //   fuelType: FuelType.PETROL,
      //   status: VehicleStatus.AVAILABLE,
      //   odometer: 35000,
      //   currentLocation: {
      //     lat: 19.0760,
      //     lng: 72.8777,
      //     timestamp: new Date(),
      //     accuracy: 20
      //   },
      //   lastUpdated: new Date(),
      //   createdAt: new Date(),
      //   updatedAt: new Date(),
      //   maintenanceRecords: []
      // },
      // {
      //   id: 'VH005',
      //   registrationNumber: 'MH12IJ7890',
      //   vin: '5FNRL386X7B456123',
      //   model: 'Innova',
      //   make: 'Toyota',
      //   type: VehicleType.CAR,
      //   specifications: {
      //     capacity: 300,
      //     dimensions: {
      //       length: 4.6,
      //       width: 1.8,
      //       height: 1.8
      //     }
      //   },
      //   fuelType: FuelType.PETROL,
      //   status: VehicleStatus.ON_TRIP,
      //   odometer: 55000,
      //   currentLocation: {
      //     lat: 15.3647,
      //     lng: 75.1240,
      //     timestamp: new Date(),
      //     accuracy: 12,
      //     speed: 75,
      //     heading: 45
      //   },
      //   speed: 75,
      //   heading: 45,
      //   lastUpdated: new Date(),
      //   createdAt: new Date(),
      //   updatedAt: new Date(),
      //   maintenanceRecords: []
      // }
    ];
    
    // Update cache
    demoVehicles.forEach(vehicle => {
      this.vehiclesCache.set(vehicle.id, vehicle);
    });
    
    this.vehiclesSubject.next(demoVehicles);
    return of(demoVehicles);
  }
  
  private getDemoDrivers(): Observable<Driver[]> {
  const demoDrivers: Driver[] = [
    {
      id: 'DR001',
      employeeId: 'EMP001',
      name: 'Rajesh Kumar',
      contactNumber: '+919876543210',
      licenseNumber: 'DL0420180034567', // Added
      email: 'rajesh.kumar@fleetsaathi.com',
      address: {
        street: '123 MG Road',
        city: 'Mumbai',
        state: 'Maharashtra',
        country: 'India',
        pincode: '400001'
      },
      license: {
        number: 'DL0420180034567',
        type: [LicenseType.LMV, LicenseType.HMV],
        expiryDate: new Date('2025-12-31'),
        verified: true
      },
      joiningDate: new Date('2020-01-15'),
      department: 'Operations',
      designation: 'Senior Driver',
      employmentType: 'permanent',
      status: DriverStatus.ON_TRIP,
      metrics: {
        totalTrips: 156,
        totalDistance: 45200,
        totalHours: 3200,
        safetyScore: 92,
        efficiencyScore: 88,
        onTimeDeliveryRate: 95
      },
      rating: 4.5,
      emergencyContact: {
        name: 'Sunita Kumar',
        relationship: 'Wife',
        phone: '+919876543211'
      },
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastUpdated: new Date()
    },
    {
      id: 'DR002',
      employeeId: 'EMP002',
      name: 'Suresh Patel',
      contactNumber: '+919876543211',
      licenseNumber: 'MH0120190056789', // Added
      email: 'suresh.patel@fleetsaathi.com',
      address: {
        street: '456 Shivaji Nagar',
        city: 'Pune',
        state: 'Maharashtra',
        country: 'India',
        pincode: '411005'
      },
      license: {
        number: 'MH0120190056789',
        type: [LicenseType.LMV, LicenseType.TRUCK],
        expiryDate: new Date('2024-11-30'),
        verified: true
      },
      joiningDate: new Date('2021-03-20'),
      department: 'Operations',
      designation: 'Driver',
      employmentType: 'permanent',
      status: DriverStatus.ON_TRIP,
      currentLocation: {
        lat: 15.3647,
        lng: 75.1240,
        timestamp: new Date(),
        accuracy: 15
      },
      metrics: {
        totalTrips: 89,
        totalDistance: 28700,
        totalHours: 1850,
        safetyScore: 88,
        efficiencyScore: 85,
        onTimeDeliveryRate: 92
      },
      rating: 4.2,
      emergencyContact: {
        name: 'Meena Patel',
        relationship: 'Wife',
        phone: '+919876543212'
      },
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastUpdated: new Date()
    },
    {
      id: 'DR003',
      employeeId: 'EMP003',
      name: 'Amit Sharma',
      contactNumber: '+919876543212',
      licenseNumber: 'KA0220170043210', // Added
      email: 'amit.sharma@fleetsaathi.com',
      address: {
        street: '789 Koramangala',
        city: 'Bangalore',
        state: 'Karnataka',
        country: 'India',
        pincode: '560034'
      },
      license: {
        number: 'KA0220170043210',
        type: [LicenseType.LMV, LicenseType.HMV, LicenseType.TRAILER],
        expiryDate: new Date('2026-05-15'),
        verified: true
      },
      joiningDate: new Date('2019-08-10'),
      department: 'Operations',
      designation: 'Lead Driver',
      employmentType: 'permanent',
      status: DriverStatus.AVAILABLE,
      currentLocation: {
        lat: 12.9716,
        lng: 77.5946,
        timestamp: new Date(),
        accuracy: 10
      },
      metrics: {
        totalTrips: 234,
        totalDistance: 68500,
        totalHours: 5200,
        safetyScore: 96,
        efficiencyScore: 94,
        onTimeDeliveryRate: 98
      },
      rating: 4.8,
      badges: ['safe_driver', 'on_time', 'efficient'],
      emergencyContact: {
        name: 'Priya Sharma',
        relationship: 'Wife',
        phone: '+919876543213'
      },
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastUpdated: new Date()
    },
    {
      id: 'DR004',
      employeeId: 'EMP004',
      name: 'Vikram Singh',
      contactNumber: '+919876543213',
      licenseNumber: 'DL0320160078901', // Added
      email: 'vikram.singh@fleetsaathi.com',
      address: {
        street: '321 Connaught Place',
        city: 'Delhi',
        state: 'Delhi',
        country: 'India',
        pincode: '110001'
      },
      license: {
        number: 'DL0320160078901',
        type: [LicenseType.LMV],
        expiryDate: new Date('2024-09-30'),
        verified: true
      },
      joiningDate: new Date('2022-06-15'),
      department: 'Operations',
      designation: 'Trainee Driver',
      employmentType: 'contract',
      status: DriverStatus.TRAINING,
      metrics: {
        totalTrips: 23,
        totalDistance: 4500,
        totalHours: 380,
        safetyScore: 82,
        efficiencyScore: 78,
        onTimeDeliveryRate: 85
      },
      rating: 3.8,
      emergencyContact: {
        name: 'Rekha Singh',
        relationship: 'Mother',
        phone: '+919876543214'
      },
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastUpdated: new Date()
    },
    {
      id: 'DR005',
      employeeId: 'EMP005',
      name: 'Ramesh Iyer',
      contactNumber: '+919876543214',
      licenseNumber: 'TN0520150089012', // Added
      email: 'ramesh.iyer@fleetsaathi.com',
      address: {
        street: '654 T Nagar',
        city: 'Chennai',
        state: 'Tamil Nadu',
        country: 'India',
        pincode: '600017'
      },
      license: {
        number: 'TN0520150089012',
        type: [LicenseType.LMV],
        expiryDate: new Date('2025-08-20'),
        verified: true
      },
      joiningDate: new Date('2020-11-05'),
      department: 'Operations',
      designation: 'Driver',
      employmentType: 'permanent',
      status: DriverStatus.OFF_DUTY,
      metrics: {
        totalTrips: 112,
        totalDistance: 32500,
        totalHours: 2450,
        safetyScore: 90,
        efficiencyScore: 86,
        onTimeDeliveryRate: 91
      },
      rating: 4.3,
      emergencyContact: {
        name: 'Lakshmi Iyer',
        relationship: 'Sister',
        phone: '+919876543215'
      },
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastUpdated: new Date()
    }
  ];
  
  // Update cache
  demoDrivers.forEach(driver => {
    this.driversCache.set(driver.id, driver);
  });
  
  this.driversSubject.next(demoDrivers);
  return of(demoDrivers);
}
  
  // ===================== ERROR HANDLING =====================
  
  /**
   * Handle API errors
   */
  private handleError<T>(operation = 'operation', result?: T) {
    return (error: any): Observable<T> => {
      console.error(`${operation} failed:`, error);
      // Return a safe result
      return of(result as T);
    };
  }
  
  /**
   * Check if service is ready
   */
  isReady(): boolean {
    return this.apiUrl !== null && this.apiUrl !== undefined;
  }
  
  /**
   * Get service status
   */
  getServiceStatus(): { trips: number, vehicles: number, drivers: number, apiUrl: string } {
    return {
      trips: this.tripsSubject.value.length,
      vehicles: this.vehiclesSubject.value.length,
      drivers: this.driversSubject.value.length,
      apiUrl: this.apiUrl
    };
  }
  
  /**
   * Get vehicle by ID from cache
   */
  getVehicleFromCache(vehicleId: string): Vehicle | undefined {
    return this.vehiclesCache.get(vehicleId);
  }
  
  /**
   * Get driver by ID from cache
   */
  getDriverFromCache(driverId: string): Driver | undefined {
    return this.driversCache.get(driverId);
  }
  
  /**
   * Get trip by ID from cache
   */
  getTripFromCache(tripId: string): Trip | undefined {
    return this.tripsCache.get(tripId);
  }
}