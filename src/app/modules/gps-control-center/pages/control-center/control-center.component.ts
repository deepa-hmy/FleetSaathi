import { 
  Component, 
  OnInit, 
  OnDestroy, 
  ViewChild, 
  AfterViewInit,
  ChangeDetectorRef,
  HostListener,
  ElementRef,
  Inject,
  Optional,
  SimpleChanges
} from '@angular/core';
import { Subscription, BehaviorSubject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { DatePipe } from '@angular/common';

import { Trip, TripStatus } from '../../models/trip.model';
import { Vehicle, VehicleStatus, VehicleType } from '../../models/vehicle.model';
import { Driver, DriverStatus } from '../../models/driver.model';
import { MapViewerComponent, Dashcam } from '../../components/map-viewer/map-viewer.component';
import { GpsDataService } from '../../services/gps-data.service';
import { SocketService } from '../../services/websocket.service';
import { FilterService } from '../../services/filter.service';
import { NotificationService } from '../../services/notification.service';
import { AnalyticsService } from '../../services/analytics.service';
import { ExportService } from '../../services/export.service';

interface Selection {
  type: 'trip' | 'vehicle' | 'driver' | 'all' | 'none';
  id?: string;
  data?: any;
  timestamp?: Date;
}

interface DashboardStats {
  totalTrips: number;
  activeTrips: number;
  completedToday: number;
  totalVehicles: number;
  availableVehicles: number;
  activeVehicles: number;
  totalDrivers: number;
  availableDrivers: number;
  activeDrivers: number;
  vehiclesMoving: number;
  vehiclesIdle: number;
  delayedTrips: number;
  maintenanceVehicles: number;
  avgSpeed: number;
  totalDistance: number;
  fuelEfficiency: number;
}

interface Alert {
  id: string;
  type: 'vehicle' | 'driver' | 'trip' | 'system';
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  timestamp: Date;
  acknowledged: boolean;
  data?: any;
}

@Component({
  selector: 'app-control-center',
  templateUrl: './control-center.component.html',
  styleUrls: ['./control-center.component.scss'],
  providers: [DatePipe]
})
export class ControlCenterComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild(MapViewerComponent) mapViewer!: MapViewerComponent;
  @ViewChild('searchInput') searchInput!: ElementRef;

   @ViewChild('container') container!: ElementRef;  // ← NEW: for fullscreen
@ViewChild('notificationWrapper') notificationWrapper!: ElementRef;


  // NEW: Fullscreen state

  isFullscreen = false;



  // NEW: Active tab for left rail

  activeTab: 'trips' | 'vehicles' | 'drivers' = 'trips';
  
  // Data stores
  trips: Trip[] = [];
  vehicles: Vehicle[] = [];
  drivers: Driver[] = [];
  
  // Filtered data
  filteredTrips: Trip[] = [];
  filteredVehicles: Vehicle[] = [];
  filteredDrivers: Driver[] = [];
  
  // Selection state
  selection: Selection = { type: 'all' };
  previousSelection?: Selection;
  
  // Search & filters
  globalSearchTerm: string = '';
  tripStatusFilter: TripStatus | 'all' = 'all';
  vehicleTypeFilter: VehicleType | 'all' = 'all';
  driverStatusFilter: DriverStatus | 'all' = 'all';

  // Advanced filters
  showAdvancedFilters = false;
  dateRangeFilter = 'today';
  regionFilter = 'all';
  fleetFilter = 'all';
  
  // UI state
  sidebarCollapsed = false;
  showNotifications = false;
showProfile = false; // Set to true when you implement profile
recentAlerts: Alert[] = [];
  showAlerts = false;
  showTimeline = false;
  isRefreshing = false;
  isWebSocketConnected = true;
  isWebSocketDisconnected = false;
  isLoading = {
    initial: true,
    trips: false,
    vehicles: false,
    drivers: false,
    map: false
  };
  
  // Dashboard statistics
  stats: DashboardStats = {
    totalTrips: 0,
    activeTrips: 0,
    completedToday: 0,
    totalVehicles: 0,
    availableVehicles: 0,
    activeVehicles: 0,
    totalDrivers: 0,
    availableDrivers: 0,
    activeDrivers: 0,
    vehiclesMoving: 0,
    vehiclesIdle: 0,
    delayedTrips: 0,
    maintenanceVehicles: 0,
    avgSpeed: 0,
    totalDistance: 0,
    fuelEfficiency: 0
  };
  
  // Alerts
  alerts: Alert[] = [];
  unreadAlerts = 0;
  criticalAlerts = 0;
  
  // Real-time metrics
  lastUpdateTime = new Date();
  wsConnectionTime = new Date();
  dataUpdateCount = 0;
  
  // Notifications
  unreadNotifications = 0;
  notificationSettings = {
    soundEnabled: true,
    popupEnabled: true,
    alertTypes: {
      critical: true,
      warning: true,
      info: false
    }
  };
  
  // Map settings
  mapSettings = {
    trafficLayer: false,
    satelliteView: false,
    heatmapMode: false,
    clustering: true,
    autoZoom: true,
    darkMode: false
  };
  
  // Time-based data
  timeFilter = 'realtime';
  historicalData: any[] = [];

  
  
  // Search subjects
  private globalSearchSubject = new BehaviorSubject<string>('');
  private tripFilterSubject = new BehaviorSubject<string>('');
  private vehicleFilterSubject = new BehaviorSubject<string>('');
  private driverFilterSubject = new BehaviorSubject<string>('');
  
  // Subscriptions
  private subscriptions = new Subscription();
  private wsSubscription?: Subscription;
  private dataUpdateSubscription?: Subscription;
  
  // Screen state
  isMobileView = false;
  screenWidth = window.innerWidth;
  
  // Enum references for template
  TripStatus = TripStatus;
  VehicleStatus = VehicleStatus;
  DriverStatus = DriverStatus;
  VehicleType = VehicleType;
  
  // Chart data (for mini charts)
  tripTrendData: number[] = [65, 59, 80, 81, 56, 55, 40];
  vehicleUtilizationData: number[] = [75, 85, 60, 90, 45, 80, 95];
  showAllVehicles=false;
  previousTab:any='';
  allGPSDevices:any=[];
  constructor(
  private gpsDataService: GpsDataService,
  private webSocketService: SocketService,
  @Inject(FilterService) private filterService: FilterService,
  private notificationService: NotificationService,
  private datePipe: DatePipe,
  private cdr: ChangeDetectorRef,
  private elementRef: ElementRef,
  @Optional() private analyticsService?: AnalyticsService,
  @Optional() private exportService?: ExportService
) {

  this.gpsDataService.allGPSDevices$.subscribe(data => {
    this.allGPSDevices = data;
  });

  // Initialize optional services if not provided
  if (!this.analyticsService) {
    this.analyticsService = new AnalyticsService();
  }
  if (!this.exportService) {
    this.exportService = new ExportService();
  }
  
  this.setupSearchFilters();
  this.checkScreenSize();
}
  
  @HostListener('window:resize')
  onResize() {
    this.checkScreenSize();
  }

  // Fullscreen change listener
  @HostListener('document:fullscreenchange')
  onFullscreenChange() {

    this.isFullscreen = !!document.fullscreenElement;

  }


  // For closing notifications
@HostListener('document:click', ['$event'])
onDocumentClick(event: MouseEvent) {
  if (this.showNotifications && 
      this.notificationWrapper && 
      !this.notificationWrapper.nativeElement.contains(event.target)) {
    this.showNotifications = false;
  }
}
  
  private checkScreenSize() {
    this.screenWidth = window.innerWidth;
    this.isMobileView = this.screenWidth < 992;
    
    if (this.isMobileView) {
      this.sidebarCollapsed = true;
    }
  }
  
  ngOnInit() {
    this.loadInitialData();
    this.setupRealTimeUpdates();
    this.setupNotifications();
    this.setupAnalytics();
 
  }

  ngDoCheck() {
    if (this.activeTab!==  this.previousTab) {
      this.previousTab=this.activeTab
      if(this.activeTab==='vehicles'){
        this.mapViewer.showAllVehicles=true;
        this.mapViewer.showAllVehiclesData();
      }
    }
  }
  
  
  ngAfterViewInit() {
    this.setupCustomEventListeners();
    this.focusSearchOnShortcut();
  }
  
  ngOnDestroy() {
    this.subscriptions.unsubscribe();
    if (this.wsSubscription) {
      this.wsSubscription.unsubscribe();
    }
    if (this.dataUpdateSubscription) {
      this.dataUpdateSubscription.unsubscribe();
    }
    this.webSocketService.disconnect();
  }
  
   // Fullscreen toggle method

  toggleFullscreen() {

    if (!document.fullscreenElement) {

      this.container.nativeElement.requestFullscreen?.() ||

      (this.container.nativeElement as any).webkitRequestFullscreen?.();

    } else {

      document.exitFullscreen();

    }

  }



  //Tab switcher

  setActiveTab(tab: 'trips' | 'vehicles' | 'drivers') {

    this.activeTab = tab; 
    

  }


  // UPDATED: Safe clearSelection
clearSelection() {
  this.selection = { type: 'none' };
  
  // Clear navigation routes
  if (this.mapViewer && (this.mapViewer as any).clearAllNavigationRoutes) {
    (this.mapViewer as any).clearAllNavigationRoutes();
  }
  
  // Safe call — only executes if method exists
  (this.mapViewer as any)?.clearSelection?.();
}

  private loadInitialData() {
  this.isLoading.initial = true;

  const loadSub = this.gpsDataService.refreshAll().subscribe({
    next: ([trips, vehicles, drivers]) => {
      this.trips = this.sortTrips(trips);
      this.vehicles = this.sortVehicles(vehicles);
      this.drivers = this.sortDrivers(drivers);

      this.applyFilters();
      this.updateStats();
      this.updateAlerts();
      this.lastUpdateTime = new Date();

      // Direct assignment - NO conversion
      if (this.mapViewer) {
        setTimeout(() => {
          this.mapViewer.vehicles = this.vehicles;
          this.mapViewer.drivers = this.drivers;
          this.mapViewer.trips = this.trips;
          this.mapViewer.showAllVehicles = true;
        }, 100);
      }

      this.isLoading.initial = false;
      this.cdr.detectChanges();
    },
    error: (error) => {
      console.error('Error loading data:', error);
      this.isLoading.initial = false;
      this.setupDemoData();

      this.addAlert({
        id: `data-error-${Date.now()}`,
        type: 'system',
        severity: 'critical',
        title: 'Data Load Error',
        message: 'Using demo data',
        timestamp: new Date(),
        acknowledged: false
      });
    }
  });

  this.subscriptions.add(loadSub);
}
  
  private setupDemoData() {
    // Use service demo data as fallback
    this.setupDataObservables();
  }
  
  private setupDataObservables() {
    const tripsSub = this.gpsDataService.getActiveTrips().subscribe(trips => {
      this.trips = this.sortTrips(trips);
      this.applyFilters();
      this.updateStats();
    });
    
    const vehiclesSub = this.gpsDataService.getAllVehicles().subscribe(vehicles => {
      this.vehicles = this.sortVehicles(vehicles);
      this.applyFilters();
      this.updateStats();
      
      if (this.mapViewer) {
        this.mapViewer.vehicles = this.vehicles;
      }
    });
    
    const driversSub = this.gpsDataService.getAllDrivers().subscribe(drivers => {
      this.drivers = this.sortDrivers(drivers);
      this.applyFilters();
      this.updateStats();
      
      if (this.mapViewer) {
        this.mapViewer.drivers = drivers;
      }
    });
    
    this.subscriptions.add(tripsSub);
    this.subscriptions.add(vehiclesSub);
    this.subscriptions.add(driversSub);
  }
  
  private sortTrips(trips: Trip[]): Trip[] {
    return trips.sort((a, b) => {
      // Priority: Delayed > In Progress > Other
      if (a.status === TripStatus.DELAYED && b.status !== TripStatus.DELAYED) return -1;
      if (b.status === TripStatus.DELAYED && a.status !== TripStatus.DELAYED) return 1;
      if (a.status === TripStatus.IN_PROGRESS && b.status !== TripStatus.IN_PROGRESS) return -1;
      if (b.status === TripStatus.IN_PROGRESS && a.status !== TripStatus.IN_PROGRESS) return 1;
      
      // Then by start time (most recent first)
      const aTime = a.startTime ? new Date(a.startTime).getTime() : 0;
      const bTime = b.startTime ? new Date(b.startTime).getTime() : 0;
      return bTime - aTime;
    });
  }
  
  private sortVehicles(vehicles: Vehicle[]): Vehicle[] {
    return vehicles.sort((a, b) => {
      // Priority: On Trip > Moving > Available > Maintenance > Offline
      const statusOrder = {
        [VehicleStatus.ON_TRIP]: 1,
        [VehicleStatus.AVAILABLE]: 3,
        [VehicleStatus.MAINTENANCE]: 4,
        [VehicleStatus.OFFLINE]: 5,
        [VehicleStatus.RESERVED]: 2
      };
      
      const aOrder = statusOrder[a.status] || 6;
      const bOrder = statusOrder[b.status] || 6;
      
      if (aOrder !== bOrder) return aOrder - bOrder;
      
      // Then by registration number
      return a.registrationNumber.localeCompare(b.registrationNumber);
    });
  }
  
  private sortDrivers(drivers: Driver[]): Driver[] {
    return drivers.sort((a, b) => {
      // Priority: On Trip > Available > Other statuses
      if (a.status === DriverStatus.ON_TRIP && b.status !== DriverStatus.ON_TRIP) return -1;
      if (b.status === DriverStatus.ON_TRIP && a.status !== DriverStatus.ON_TRIP) return 1;
      if (a.status === DriverStatus.AVAILABLE && b.status !== DriverStatus.AVAILABLE) return -1;
      if (b.status === DriverStatus.AVAILABLE && a.status !== DriverStatus.AVAILABLE) return 1;
      
      // Then by name
      return a.name.localeCompare(b.name);
    });
  }
  
  private setupSearchFilters() {
    // Global search with debouncing
    const globalSearchSub = this.globalSearchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(searchTerm => {
      this.globalSearchTerm = searchTerm;
      this.applyFilters();
    });
    
    this.subscriptions.add(globalSearchSub);
  }
  
  public applyFilters(): void {
    // Apply global search across all data types
    if (this.globalSearchTerm) {
      const searchTerm = this.globalSearchTerm.toLowerCase();
      
      this.filteredTrips = this.trips.filter(trip => 
        trip.tripNumber?.toLowerCase().includes(searchTerm) ||
        trip.origin?.toLowerCase().includes(searchTerm) ||
        trip.destination?.toLowerCase().includes(searchTerm) ||
        this.getVehicleName(trip.vehicleId)?.toLowerCase().includes(searchTerm) ||
        this.getDriverName(trip.driverId)?.toLowerCase().includes(searchTerm)
      );
      
      this.filteredVehicles = this.vehicles.filter(vehicle =>
        vehicle.registrationNumber?.toLowerCase().includes(searchTerm) ||
        vehicle.make?.toLowerCase().includes(searchTerm) ||
        vehicle.model?.toLowerCase().includes(searchTerm) ||
        vehicle.vin?.toLowerCase().includes(searchTerm)
      );
      
      this.filteredDrivers = this.drivers.filter(driver =>
        driver.name?.toLowerCase().includes(searchTerm) ||
        driver.employeeId?.toLowerCase().includes(searchTerm) ||
        driver.contactNumber?.includes(searchTerm) ||
        driver.licenseNumber?.toLowerCase().includes(searchTerm)
      );
    } else {
      // Apply individual filters
      const trips = this.tripStatusFilter === 'all' ? this.trips : 
                    this.filterService.filterByStatus(this.trips, this.tripStatusFilter as TripStatus);
      this.filteredTrips = trips;
      
      const vehicles = this.vehicleTypeFilter === 'all' ? this.vehicles :
                      this.filterService.filterVehiclesByType(this.vehicles, this.vehicleTypeFilter as VehicleType);
      this.filteredVehicles = vehicles;
      
      const drivers = this.driverStatusFilter === 'all' ? this.drivers :
                     this.filterService.filterByStatus(this.drivers, this.driverStatusFilter as DriverStatus);
      this.filteredDrivers = drivers;
    }
    
    // Apply additional filters if needed
    if (this.regionFilter !== 'all') {
      // Implement region filtering logic
    }
    
    if (this.fleetFilter !== 'all') {
      // Implement fleet filtering logic
    }
  }
  
  private setupRealTimeUpdates() {
    // Connect to WebSocket
    this.webSocketService.reconnect();
    
    // Subscribe to WebSocket messages
    this.wsSubscription = this.webSocketService.getMessages().subscribe({
      next: (message) => {
        this.handleWebSocketMessage(message);
        this.dataUpdateCount++;
      },
      error: (error) => {
        console.error('WebSocket error:', error);
        this.isWebSocketConnected = false;
        this.isWebSocketDisconnected = true;
        
        this.addAlert({
  id: `websocket-error-${Date.now()}`,
  type: 'system',
  severity: 'critical',
  title: 'WebSocket Disconnected',
  message: 'Lost connection to real-time data feed.',
  timestamp: new Date(),
  acknowledged: false,
  data: { error: error.message }
});
      }
    });
    
    // Subscribe to connection status
    const connSub = this.webSocketService.getConnectionStatus().subscribe({
      next: (connected) => {
        this.isWebSocketConnected = connected;
        this.isWebSocketDisconnected = !connected;
        
        if (connected) {
        this.addAlert({
  id: `connection-restored-${Date.now()}`,
  type: 'system',
  severity: 'info',
  title: 'Connection Restored',
  message: 'Real-time data feed reconnected.',
  timestamp: new Date(),
  acknowledged: false,
  data: { timestamp: new Date() }
});
        }
      }
    });
    
    this.subscriptions.add(connSub);
  }
  
  private setupNotifications() {
    const notificationSub = this.notificationService.notifications$.subscribe(notifications => {
      this.unreadNotifications = notifications.filter(n => !n.read).length;
    });
    
    this.subscriptions.add(notificationSub);
  }
  
  private setupAnalytics() {
    // Subscribe to analytics data
    if (this.analyticsService) {
      const analyticsSub = this.analyticsService.getDashboardMetrics().subscribe(metrics => {
        // Update stats with analytics data
        this.stats.avgSpeed = metrics.avgSpeed || 0;
        this.stats.totalDistance = metrics.totalDistance || 0;
        this.stats.fuelEfficiency = metrics.fuelEfficiency || 0;
      });
      
      this.subscriptions.add(analyticsSub);
    }
  }
  
  private setupCustomEventListeners() {
    // Listen for keyboard shortcuts
    document.addEventListener('keydown', (event) => {
      // Focus search on Ctrl/Cmd + K
      if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
        event.preventDefault();
        this.focusSearch();
      }
      
      // Refresh on F5 or Ctrl/Cmd + R
      if (event.key === 'F5' || ((event.ctrlKey || event.metaKey) && event.key === 'r')) {
        event.preventDefault();
        this.refreshData();
      }
      
      // Clear selection on Escape
      if (event.key === 'Escape' && this.selection.type !== 'all') {
        this.onClearSelection();
      }
    });
  }
  
  private focusSearchOnShortcut() {
    // This method is called from afterViewInit
  }
  
  private handleWebSocketMessage(message: any) {
    try {
      switch (message.type) {
        case 'vehicle_update':
          this.handleVehicleUpdate(message);
          break;
        
        case 'driver_update':
          this.handleDriverUpdate(message);
          break;
        
        case 'trip_update':
          this.handleTripUpdate(message);
          break;
        
        case 'alert':
          this.handleAlertMessage(message);
          break;
        
        case 'system':
          this.handleSystemMessage(message);
          break;
        
        default:
          console.debug('Unhandled WebSocket message:', message);
      }
    } catch (error) {
      console.error('Error handling WebSocket message:', error, message);
    }
  }
  
  private handleVehicleUpdate(message: any) {
    const { vehicleId, data } = message;
    const index = this.vehicles.findIndex(v => v.id === vehicleId);
    
    if (index !== -1) {
      const oldVehicle = this.vehicles[index];
      const updatedVehicle = {
        ...oldVehicle,
        ...data,
        lastUpdated: new Date()
      };
      
      this.vehicles[index] = updatedVehicle;
      
      // Check for status changes that should generate alerts
      if (oldVehicle.status !== updatedVehicle.status) {
        this.generateVehicleStatusAlert(oldVehicle, updatedVehicle);
      }
      
      // Check for critical conditions
      this.checkVehicleAlerts(updatedVehicle);
      
      // Update UI
      this.applyFilters();
      this.updateStats();
      
      if (this.mapViewer) {
        this.mapViewer.vehicles = [...this.vehicles];
      }
      
      this.lastUpdateTime = new Date();
      
      // Update selection if this vehicle is selected
      if (this.selection.type === 'vehicle' && this.selection.id === vehicleId) {
        this.selection.data = updatedVehicle;
      }
    }
  }
  
  private handleDriverUpdate(message: any) {
    const { driverId, data } = message;
    const index = this.drivers.findIndex(d => d.id === driverId);
    
    if (index !== -1) {
      const updatedDriver = {
        ...this.drivers[index],
        ...data,
        lastUpdated: new Date()
      };
      
      this.drivers[index] = updatedDriver;
      this.applyFilters();
      this.updateStats();
      
      if (this.mapViewer) {
        this.mapViewer.drivers = [...this.drivers];
      }
      
      this.lastUpdateTime = new Date();
      
      if (this.selection.type === 'driver' && this.selection.id === driverId) {
        this.selection.data = updatedDriver;
      }
    }
  }
  
  private handleTripUpdate(message: any) {
    const { tripId, data } = message;
    const index = this.trips.findIndex(t => t.id === tripId);
    
    if (index !== -1) {
      const oldTrip = this.trips[index];
      const updatedTrip = {
        ...oldTrip,
        ...data,
        updatedAt: new Date()
      };
      
      this.trips[index] = updatedTrip;
      this.applyFilters();
      this.updateStats();
      
      // Generate alerts for status changes
      if (oldTrip.status !== updatedTrip.status) {
        this.generateTripStatusAlert(oldTrip, updatedTrip);
      }
      
      // Check for delays
      if (updatedTrip.status === TripStatus.IN_PROGRESS && updatedTrip.estimatedEndTime) {
        const estimatedEnd = new Date(updatedTrip.estimatedEndTime).getTime();
        const now = new Date().getTime();
        const delay = Math.max(0, now - estimatedEnd);
        
        if (delay > 15 * 60 * 1000) { // 15 minutes delay
          this.generateDelayAlert(updatedTrip, delay);
        }
      }
      
      this.lastUpdateTime = new Date();
      
      if (this.selection.type === 'trip' && this.selection.id === tripId) {
        this.selection.data = updatedTrip;
      }
    }
  }
  
  private handleAlertMessage(message: any) {
    const { alert } = message;
    this.addAlert(alert);
  }
  
  private handleSystemMessage(message: any) {
    const { system, data } = message;
    
    switch (system) {
      case 'health_check':
        console.log('System health:', data);
        break;
      case 'maintenance':
        this.addAlert({
  id: `maintenance-alert-${Date.now()}`,
  type: 'system',
  severity: 'info',
  title: 'System Maintenance',
  message: data.message,
  timestamp: new Date(),
  acknowledged: false
});
        break;
    }
  }
  
  private generateVehicleStatusAlert(oldVehicle: Vehicle, newVehicle: Vehicle) {
    const statusMap = {
      [VehicleStatus.ON_TRIP]: 'On Trip',
      [VehicleStatus.AVAILABLE]: 'Available',
      [VehicleStatus.MAINTENANCE]: 'Maintenance',
      [VehicleStatus.OFFLINE]: 'Offline',
      [VehicleStatus.RESERVED]: 'Reserved'
    };
    
    const alert: Alert = {
      id: `vehicle-status-${newVehicle.id}-${Date.now()}`,
      type: 'vehicle',
      severity: newVehicle.status === VehicleStatus.MAINTENANCE ? 'warning' : 'info',
      title: `Vehicle Status Changed: ${newVehicle.registrationNumber}`,
      message: `${statusMap[oldVehicle.status] || oldVehicle.status} → ${statusMap[newVehicle.status] || newVehicle.status}`,
      timestamp: new Date(),
      acknowledged: false,
      data: { vehicleId: newVehicle.id, oldStatus: oldVehicle.status, newStatus: newVehicle.status }
    };
    
    this.addAlert(alert);
  }
  
  private generateTripStatusAlert(oldTrip: Trip, newTrip: Trip) {
    const statusMap = {
      [TripStatus.PENDING]: 'Pending',
      [TripStatus.ASSIGNED]: 'Assigned',
      [TripStatus.IN_PROGRESS]: 'In Progress',
      [TripStatus.COMPLETED]: 'Completed',
      [TripStatus.CANCELLED]: 'Cancelled',
      [TripStatus.DELAYED]: 'Delayed'
    };
    
    const severity = newTrip.status === TripStatus.DELAYED ? 'warning' : 
                     newTrip.status === TripStatus.CANCELLED ? 'warning' : 'info';
    
    const alert: Alert = {
      id: `trip-status-${newTrip.id}-${Date.now()}`,
      type: 'trip',
      severity,
      title: `Trip Status Changed: ${newTrip.tripNumber}`,
      message: `${statusMap[oldTrip.status] || oldTrip.status} → ${statusMap[newTrip.status] || newTrip.status}`,
      timestamp: new Date(),
      acknowledged: false,
      data: { tripId: newTrip.id, oldStatus: oldTrip.status, newStatus: newTrip.status }
    };
    
    this.addAlert(alert);
  }
  
  private generateDelayAlert(trip: Trip, delayMs: number) {
    const delayMinutes = Math.floor(delayMs / (60 * 1000));
    
    const alert: Alert = {
      id: `trip-delay-${trip.id}-${Date.now()}`,
      type: 'trip',
      severity: delayMinutes > 60 ? 'critical' : 'warning',
      title: `Trip Delayed: ${trip.tripNumber}`,
      message: `Delayed by ${delayMinutes} minutes`,
      timestamp: new Date(),
      acknowledged: false,
      data: { tripId: trip.id, delayMinutes }
    };
    
    this.addAlert(alert);
  }
  
  private checkVehicleAlerts(vehicle: Vehicle) {
    // Check fuel level
    if (vehicle.fuelLevel !== undefined) {
      if (vehicle.fuelLevel < 10) {
        this.addAlert({
          id: `fuel-low-${vehicle.id}-${Date.now()}`,
          type: 'vehicle',
          severity: 'critical',
          title: `Low Fuel: ${vehicle.registrationNumber}`,
          message: `Fuel level at ${vehicle.fuelLevel}%`,
          timestamp: new Date(),
          acknowledged: false,
          data: { vehicleId: vehicle.id, fuelLevel: vehicle.fuelLevel }
        });
      } else if (vehicle.fuelLevel < 25) {
        this.addAlert({
          id: `fuel-warning-${vehicle.id}-${Date.now()}`,
          type: 'vehicle',
          severity: 'warning',
          title: `Fuel Warning: ${vehicle.registrationNumber}`,
          message: `Fuel level at ${vehicle.fuelLevel}%`,
          timestamp: new Date(),
          acknowledged: false,
          data: { vehicleId: vehicle.id, fuelLevel: vehicle.fuelLevel }
        });
      }
    }
    
    // Check speed violations
    if (vehicle.speed && vehicle.speed > 100) {
      this.addAlert({
        id: `speed-violation-${vehicle.id}-${Date.now()}`,
        type: 'vehicle',
        severity: 'warning',
        title: `Speed Violation: ${vehicle.registrationNumber}`,
        message: `Speed: ${vehicle.speed} km/h`,
        timestamp: new Date(),
        acknowledged: false,
        data: { vehicleId: vehicle.id, speed: vehicle.speed }
      });
    }
  }
  
  private addAlert(alertData: Partial<Alert> & { 
  type: Alert['type']; 
  severity: Alert['severity']; 
  title: string; 
  message: string; 
  timestamp: Date; 
}) {
  const newAlert: Alert = {
    id: alertData.id || `${alertData.type}-${Date.now()}`,
    type: alertData.type,
    severity: alertData.severity,
    title: alertData.title,
    message: alertData.message,
    timestamp: alertData.timestamp,
    acknowledged: alertData.acknowledged || false,
    data: alertData.data
  };
  
  this.alerts.unshift(newAlert);
  
  // Keep only last 50 alerts
  if (this.alerts.length > 50) {
    this.alerts = this.alerts.slice(0, 50);
  }
  
  this.updateAlertCounts();
  
  // Play sound for critical alerts if enabled
  if (this.notificationSettings.soundEnabled && newAlert.severity === 'critical') {
    this.playAlertSound();
  }
  
  // Show popup if enabled
  if (this.notificationSettings.popupEnabled) {
    this.showAlertPopup(newAlert);
  }
}
  
  private updateAlertCounts() {
    this.unreadAlerts = this.alerts.filter(a => !a.acknowledged).length;
    this.criticalAlerts = this.alerts.filter(a => !a.acknowledged && a.severity === 'critical').length;
  }
  
  private playAlertSound() {
    // Simple beep sound
    const audio = new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAZGF0YQQ=');
    audio.play().catch(console.error);
  }
  
  private showAlertPopup(alert: Alert) {
    // Implementation depends on your notification system
    console.log('Alert:', alert);
  }
  
  private updateAlerts() {
    // Clear old alerts (older than 24 hours)
    const twentyFourHoursAgo = new Date();
    twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);
    
    this.alerts = this.alerts.filter(alert => 
      alert.timestamp > twentyFourHoursAgo
    );
    
    this.updateAlertCounts();
  }
  
  // UI Methods
  focusSearch() {
    if (this.searchInput && this.searchInput.nativeElement) {
      this.searchInput.nativeElement.focus();
    }
  }
  
  toggleSidebar() {
    this.sidebarCollapsed = !this.sidebarCollapsed;
  }
  
  // Toggle notifications
toggleNotifications() {
  this.showNotifications = !this.showNotifications;
  if (this.showNotifications) {
    // Load recent alerts
    this.recentAlerts = this.alerts
      .filter(alert => !alert.acknowledged)
      .slice(0, 5); // Show last 5 unread alerts
  }
}
  
 toggleAlerts() {
  this.showAlerts = !this.showAlerts;
  if (this.showAlerts) {
    this.showNotifications = false;
    this.showTimeline = false;
  }
}
  
  toggleTimeline() {
    this.showTimeline = !this.showTimeline;
    if (this.showTimeline) {
      this.showNotifications = false;
      this.showAlerts = false;
    }
  }
  
  toggleAdvancedFilters() {
    this.showAdvancedFilters = !this.showAdvancedFilters;
  }
  
  // Selection Handlers
  onTripSelect(trip: Trip) {
  this.previousSelection = { ...this.selection };
  this.selection = {
    type: 'trip',
    id: trip.id,
    data: trip,
    timestamp: new Date()
  };
  
  // Find associated vehicle and driver
  const vehicle = this.vehicles.find(v => v.id === trip.vehicleId);
  const driver = this.drivers.find(d => d.id === trip.driverId);
  
  // Update map with navigation route - FIRST clear any existing navigation
  if (this.mapViewer && (this.mapViewer as any).clearAllNavigationRoutes) {
    (this.mapViewer as any).clearAllNavigationRoutes();
  }
  
  // Then plot the new navigation route with waypoints and vehicle speed
  if (this.mapViewer && (this.mapViewer as any).plotNavigation) {
    // Pass vehicle speed to the navigation plotter
    const navigationData = {
      trip: trip,
      vehicle: vehicle,
      driver: driver,
      showSpeed: true // Flag to indicate we want speed displayed
    };
    (this.mapViewer as any).plotNavigation(trip, vehicle, driver);
    
    this.mapViewer.selectedTrip = trip;
    this.mapViewer.selectedVehicle = vehicle;
    this.mapViewer.selectedDriver = driver;
    this.mapViewer.showAllVehicles = false;
  }
  
  // Subscribe to updates
  if (vehicle) {
    this.webSocketService.subscribeToVehicle(vehicle.id);
  }
  
  // Log analytics
  if (this.analyticsService) {
    this.analyticsService.logSelection('trip', trip.id);
  }
}

// Update onVehicleSelect method
onVehicleSelect(vehicle: Vehicle) {
  this.previousSelection = { ...this.selection };
  this.selection = {
    type: 'vehicle',
    id: vehicle.id,
    data: vehicle,
    timestamp: new Date()
  };
  
  // CLEAR any existing navigation routes first
  if (this.mapViewer && (this.mapViewer as any).clearAllNavigationRoutes) {
    (this.mapViewer as any).clearAllNavigationRoutes();
  }
  
  // Find associated trip and driver
  const trip = this.trips.find(t => t.vehicleId === vehicle.id);
  const driver = this.drivers.find(d => d.id === trip?.driverId || d.currentVehicleId === vehicle.id);
  
  // Update map
  if (this.mapViewer) {
    this.mapViewer.selectedVehicle = vehicle;
    this.mapViewer.selectedTrip = trip;
    this.mapViewer.selectedDriver = driver;
    this.mapViewer.showAllVehicles = false;
    
    // If vehicle is on trip, plot navigation route
    if (vehicle.status === VehicleStatus.ON_TRIP && trip) {
      if ((this.mapViewer as any).plotNavigation) {
        (this.mapViewer as any).plotNavigation(trip, vehicle, driver);
      }
    } else {
      // Clear navigation routes
      if ((this.mapViewer as any).clearAllNavigationRoutes) {
        (this.mapViewer as any).clearAllNavigationRoutes();
      }
      // Center on vehicle
      if (vehicle.currentLocation) {
        this.mapViewer.selectedVehicle=vehicle;
        this.mapViewer.centerOnLocation(
          vehicle.currentLocation.lat,
          vehicle.currentLocation.lng,
          16,'vehicle'        );      
      }
    }
  }
  
  // Subscribe to updates
  this.webSocketService.subscribeToVehicle(vehicle.id);
  
  // Log analytics
  if (this.analyticsService) {
    this.analyticsService.logSelection('vehicle', vehicle.id);
  }
}

// Update onDriverSelect method
onDriverSelect(driver: Driver) {
  this.previousSelection = { ...this.selection };
  this.selection = {
    type: 'driver',
    id: driver.id,
    data: driver,
    timestamp: new Date()
  };
  
  // CLEAR any existing navigation routes first
  if (this.mapViewer && (this.mapViewer as any).clearAllNavigationRoutes) {
    (this.mapViewer as any).clearAllNavigationRoutes();
  }
  
  // Find associated trip and vehicle
  const trip = this.trips.find(t => t.driverId === driver.id);
  const vehicle = this.vehicles.find(v => v.id === trip?.vehicleId || v.currentDriverId === driver.id);
  
  // Update map
  if (this.mapViewer) {
    this.mapViewer.selectedDriver = driver;
    this.mapViewer.selectedTrip = trip;
    this.mapViewer.selectedVehicle = vehicle;
    this.mapViewer.showAllVehicles = false;
    
    // If driver is on trip, plot navigation route
    if (driver.status === DriverStatus.ON_TRIP && trip) {
      if ((this.mapViewer as any).plotNavigation) {
        (this.mapViewer as any).plotNavigation(trip, vehicle, driver);
      }
    } else {
      // Clear navigation routes
      if ((this.mapViewer as any).clearAllNavigationRoutes) {
        (this.mapViewer as any).clearAllNavigationRoutes();
      }
      // Center on driver
      if (driver.currentLocation) {
        this.mapViewer.centerOnLocation(
          driver.currentLocation.lat,
          driver.currentLocation.lng,
          16,'driver'
        );
      }
    }
  }
  
  // Subscribe to vehicle updates
  if (vehicle) {
    this.webSocketService.subscribeToVehicle(vehicle.id);
  }
  
  // Log analytics
  if (this.analyticsService) {
    this.analyticsService.logSelection('driver', driver.id);
  }
}

// Update onShowAll method
onShowAll() {
  this.previousSelection = { ...this.selection };
  this.selection = { type: 'all', timestamp: new Date() };
  
  // CLEAR all navigation routes when showing all
  if (this.mapViewer && (this.mapViewer as any).clearAllNavigationRoutes) {
    (this.mapViewer as any).clearAllNavigationRoutes();
  }
  
  if (this.mapViewer) {
    this.mapViewer.selectedTrip = undefined;
    this.mapViewer.selectedVehicle = undefined;
    this.mapViewer.selectedDriver = undefined;
    this.mapViewer.showAllVehicles = true;
    
    // Clear all navigation routes (redundant but safe)
    if ((this.mapViewer as any).clearAllNavigationRoutes) {
      (this.mapViewer as any).clearAllNavigationRoutes();
    }
    
    // Reset view to show all vehicles
    (this.mapViewer as any).resetView?.();
    (this.mapViewer as any).fitToBounds?.();
  }
  
  // Unsubscribe from all vehicle updates
  this.vehicles.forEach(vehicle => {
    this.webSocketService.unsubscribeFromVehicle(vehicle.id);
  });
  
  // Log analytics
  if (this.analyticsService) {
    this.analyticsService.logSelection('all', null);
  }
}

// Update onClearSelection method
onClearSelection() {
  this.previousSelection = { ...this.selection };
  this.selection = { type: 'none', timestamp: new Date() };
  
  // CLEAR all navigation routes when clearing selection
  if (this.mapViewer && (this.mapViewer as any).clearAllNavigationRoutes) {
    (this.mapViewer as any).clearAllNavigationRoutes();
  }
  
  if (this.mapViewer) {
    this.mapViewer.selectedTrip = undefined;
    this.mapViewer.selectedVehicle = undefined;
    this.mapViewer.selectedDriver = undefined;
    this.mapViewer.showAllVehicles = false;
    
    // Clear navigation routes (redundant but safe)
    if ((this.mapViewer as any).clearAllNavigationRoutes) {
      (this.mapViewer as any).clearAllNavigationRoutes();
    }
  }
}
  
  onPreviousSelection() {
    if (this.previousSelection) {
      const prev = this.previousSelection;
      this.previousSelection = { ...this.selection };
      this.selection = prev;
      
      // Restore map state based on previous selection
      if (prev.type === 'trip' && prev.data) {
        this.onTripSelect(prev.data);
      } else if (prev.type === 'vehicle' && prev.data) {
        this.onVehicleSelect(prev.data);
      } else if (prev.type === 'driver' && prev.data) {
        this.onDriverSelect(prev.data);
      } else if (prev.type === 'all') {
        this.onShowAll();
      }
    }
  }
  
  // Search Handlers
  onGlobalSearchChange(searchTerm: string) {
    this.globalSearchSubject.next(searchTerm);
  }
  
  clearSearch() {
    this.globalSearchTerm = '';
    this.onGlobalSearchChange('');
  }
  
  // Filter Handlers
  onTripStatusChange(status: TripStatus | 'all') {
    this.tripStatusFilter = status;
    this.applyFilters();
  }
  
  onVehicleTypeChange(type: VehicleType | 'all') {
    this.vehicleTypeFilter = type;
    this.applyFilters();
  }
  
  onDriverStatusChange(status: DriverStatus | 'all') {
    this.driverStatusFilter = status;
    this.applyFilters();
  }
  
  onDateRangeChange(range: string) {
    this.dateRangeFilter = range;
    // Implement date-based filtering logic
  }
  
  // Map Control Handlers
  onZoomIn() {
    if (this.mapViewer) this.mapViewer.zoomIn();
  }
  
  onZoomOut() {
    if (this.mapViewer) this.mapViewer.zoomOut();
  }
  
  onResetView() {
    if (this.mapViewer) this.mapViewer.resetView();
  }
  
  onToggleTraffic() {
    this.mapSettings.trafficLayer = !this.mapSettings.trafficLayer;
    if (this.mapViewer) this.mapViewer.toggleTraffic();
  }
  
  onToggleSatellite() {
    this.mapSettings.satelliteView = !this.mapSettings.satelliteView;
    if (this.mapViewer) this.mapViewer.toggleSatellite();
  }
  
 
  onToggleHeatmap() {
  this.mapSettings.heatmapMode = !this.mapSettings.heatmapMode;
  if (this.mapViewer && (this.mapViewer as any).toggleHeatmap) {
    (this.mapViewer as any).toggleHeatmap();
  }
}

onToggleClustering() {
  this.mapSettings.clustering = !this.mapSettings.clustering;
  if (this.mapViewer && (this.mapViewer as any).toggleClustering) {
    (this.mapViewer as any).toggleClustering();
  }
}

onToggleDarkMode() {
  this.mapSettings.darkMode = !this.mapSettings.darkMode;
  if (this.mapViewer && (this.mapViewer as any).toggleDarkMode) {
    (this.mapViewer as any).toggleDarkMode();
  }
}
  
  
  
  onToggleAutoZoom() {
    this.mapSettings.autoZoom = !this.mapSettings.autoZoom;
  }
  

// private convertDataForMap() {
//   // Convert vehicles for map
//   const mapVehicles = this.vehicles.map(vehicle => ({
//     ...vehicle,
//     type: vehicle.type.toString(),
//     status: vehicle.status.toString()
//   }));
  
//   // Convert drivers for map
//   const mapDrivers = this.drivers.map(driver => ({
//     ...driver,
//     status: driver.status.toString()
//   }));
  
//   // Convert trips for map
//   const mapTrips = this.trips.map(trip => ({
//     ...trip,
//     status: trip.status.toString()
//   }));
  
//   // Update map viewer
//   if (this.mapViewer) {
//     this.mapViewer.vehicles = mapVehicles;
//     this.mapViewer.drivers = mapDrivers;
//     this.mapViewer.trips = mapTrips;
//   }
// }

  // Alert Handlers
  acknowledgeAlert(alertId: string) {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.acknowledged = true;
      this.updateAlertCounts();
    }
  }
  
  acknowledgeAllAlerts() {
    this.alerts.forEach(alert => {
      alert.acknowledged = true;
    });
    this.updateAlertCounts();
  }
  
  clearAlerts() {
    this.alerts = this.alerts.filter(alert => !alert.acknowledged);
    this.updateAlertCounts();
  }
  
  // Data Management
  refreshData() {
  this.isRefreshing = true;
  
  const refreshSub = this.gpsDataService.refreshAll().subscribe({
    next: ([trips, vehicles, drivers]) => {
      this.trips = this.sortTrips(trips);
      this.vehicles = this.sortVehicles(vehicles);
      this.drivers = this.sortDrivers(drivers);
      
      this.applyFilters();
      this.updateStats();
      this.updateAlerts();
      this.lastUpdateTime = new Date();
      
      this.isRefreshing = false;
      
      // Show success notification
      this.notificationService.addNotification({
        type: 'system',
        title: 'Data Refreshed',
        message: 'All data has been refreshed successfully.',
        priority: 'low'
      });
    },
    error: (error) => {
      console.error('Error refreshing data:', error);
      this.isRefreshing = false;
      
      this.notificationService.addNotification({
        type: 'system',
        title: 'Refresh Failed',
        message: 'Failed to refresh data. Please try again.',
        priority: 'medium'
      });
    }
  });
  
  this.subscriptions.add(refreshSub);
}

  
  // Export Methods
  exportData(type: 'trips' | 'vehicles' | 'drivers' | 'all' | 'current') {
    if (!this.exportService) return;
    
    let data: any[] = [];
    let filename = '';
    
    switch (type) {
      case 'trips':
        data = this.filteredTrips;
        filename = `trips_${this.getFormattedDate()}.json`;
        break;
      case 'vehicles':
        data = this.filteredVehicles;
        filename = `vehicles_${this.getFormattedDate()}.json`;
        break;
      case 'drivers':
        data = this.filteredDrivers;
        filename = `drivers_${this.getFormattedDate()}.json`;
        break;
      case 'all':
        case 'all':
  const exportData = {
    trips: this.filteredTrips,
    vehicles: this.filteredVehicles,
    drivers: this.filteredDrivers,
    metadata: {
      timestamp: new Date().toISOString(),
      totalTrips: this.filteredTrips.length,
      totalVehicles: this.filteredVehicles.length,
      totalDrivers: this.filteredDrivers.length
    }
  };
  filename = `fleet_data_${this.getFormattedDate()}.json`;
  this.exportService.exportAsJson(exportData, filename);
  break;
      case 'current':
        if (this.selection.data) {
          data = this.selection.data;
          filename = `${this.selection.type}_${this.selection.id}_${this.getFormattedDate()}.json`;
        }
        break;
    }
    
    this.exportService.exportAsJson(data, filename);
    
    this.notificationService.addNotification({
      type: 'system',
      title: 'Export Successful',
      message: `${type.charAt(0).toUpperCase() + type.slice(1)} data exported successfully.`,
      priority: 'low'
    });
  }
  
  exportAsCSV(type: 'trips' | 'vehicles' | 'drivers') {
    if (!this.exportService) return;
    
    let data: any[] = [];
    
    switch (type) {
      case 'trips':
        data = this.filteredTrips;
        break;
      case 'vehicles':
        data = this.filteredVehicles;
        break;
      case 'drivers':
        data = this.filteredDrivers;
        break;
    }
    
    const filename = `${type}_${this.getFormattedDate()}.csv`;
    this.exportService.exportAsCsv(data, filename);
    
    this.notificationService.addNotification({
      type: 'system',
      title: 'Export Successful',
      message: `${type} data exported as CSV.`,
      priority: 'low'
    });
  }
  
  // Helper Methods
  private getFormattedDate(): string {
    return this.datePipe.transform(new Date(), 'yyyy-MM-dd_HH-mm') || '';
  }

  formateDate(lastUpdated:any): string {
    return this.datePipe.transform(lastUpdated, 'yyyy-MM-dd hh:mm:ss ') || '';
  }
  
  private updateStats() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    this.stats = {
      totalTrips: this.trips.length,
      activeTrips: this.trips.filter(t => t.status === TripStatus.IN_PROGRESS).length,
      completedToday: this.trips.filter(t => 
        t.status === TripStatus.COMPLETED && 
        t.endTime && 
        new Date(t.endTime) >= today
      ).length,
      totalVehicles: this.vehicles.length,
      availableVehicles: this.vehicles.filter(v => v.status === VehicleStatus.AVAILABLE).length,
      activeVehicles: this.vehicles.filter(v => v.status === VehicleStatus.ON_TRIP).length,
      totalDrivers: this.drivers.length,
      availableDrivers: this.drivers.filter(d => d.status === DriverStatus.AVAILABLE).length,
      activeDrivers: this.drivers.filter(d => d.status === DriverStatus.ON_TRIP).length,
      vehiclesMoving: this.vehicles.filter(v => v.speed && v.speed > 10).length,
      vehiclesIdle: this.vehicles.filter(v => !v.speed || v.speed <= 5).length,
      delayedTrips: this.trips.filter(t => {
        if (t.estimatedEndTime && t.status === TripStatus.IN_PROGRESS) {
          const estimatedEnd = new Date(t.estimatedEndTime).getTime();
          const delay = now.getTime() - estimatedEnd;
          return delay > 0;
        }
        return false;
      }).length,
      maintenanceVehicles: this.vehicles.filter(v => v.status === VehicleStatus.MAINTENANCE).length,
      avgSpeed: this.calculateAverageSpeed(),
      totalDistance: this.calculateTotalDistance(),
      fuelEfficiency: this.calculateFuelEfficiency()
    };
  }
  
  private calculateAverageSpeed(): number {
    const movingVehicles = this.vehicles.filter(v => v.speed && v.speed > 0);
    if (movingVehicles.length === 0) return 0;
    
    const totalSpeed = movingVehicles.reduce((sum, v) => sum + (v.speed || 0), 0);
    return Math.round(totalSpeed / movingVehicles.length);
  }
  
  private calculateTotalDistance(): number {
    return this.trips.reduce((sum, trip) => sum + (trip.distance || 0), 0);
  }
  
  private calculateFuelEfficiency(): number {
    // Since fuelConsumption might not exist in Vehicle model, calculate based on other factors
    // This is a placeholder implementation
    const movingVehicles = this.vehicles.filter(v => v.speed && v.speed > 0);
    if (movingVehicles.length === 0) return 0;
    
    // Mock calculation - in real app, this would use actual fuel consumption data
    return 12.5;
  }
  
  // Selection Action Methods
  centerOnSelection() {
    if (this.selection.type === 'vehicle' && this.selection.data?.currentLocation) {
      const vehicle = this.selection.data;
      this.mapViewer.centerOnLocation(
        vehicle.currentLocation.lat,
        vehicle.currentLocation.lng,
        16,'vehicle'
      );
    } else if (this.selection.type === 'trip' && this.selection.data) {
      this.mapViewer.fitToTrip(this.selection.data);
    } else if (this.selection.type === 'driver' && this.selection.data?.currentLocation) {
      const driver = this.selection.data;
      this.mapViewer.centerOnLocation(
        driver.currentLocation.lat,
        driver.currentLocation.lng,
        16,'driver'
      );
    } else if (this.selection.type === 'all') {
      this.mapViewer.resetView();
    }
  }
  
  showDetails() {
    // Implementation for showing detailed modal/dialog
    console.log('Show details for:', this.selection);
  }
  
  // Data Getters
  getVehicleName(vehicleId: string): string {
    const vehicle = this.vehicles.find(v => v.id === vehicleId);
    return vehicle ? `${vehicle.registrationNumber} (${vehicle.make} ${vehicle.model})` : 'Unknown Vehicle';
  }
  
  getDriverName(driverId: string): string {
    const driver = this.drivers.find(d => d.id === driverId);
    return driver ? driver.name : 'Unknown Driver';
  }
  
  getTripNumber(tripId: string): string {
    const trip = this.trips.find(t => t.id === tripId);
    return trip ? trip.tripNumber : 'Unknown Trip';
  }
  
  // Status CSS Class Getters
 tripStatusClass(status: TripStatus): string {
  // Convert TripStatus enum to CSS class
  const statusMap = {
    [TripStatus.PENDING]: 'status-pending',
    [TripStatus.ASSIGNED]: 'status-assigned', 
    [TripStatus.IN_PROGRESS]: 'status-in-progress',
    [TripStatus.COMPLETED]: 'status-completed',
    [TripStatus.CANCELLED]: 'status-cancelled',
    [TripStatus.DELAYED]: 'status-delayed'
  };
  return statusMap[status] || 'status-inactive';
}
  
  vehicleStatusClass(status: VehicleStatus): string {
    return `status-${status.toLowerCase().replace('_', '-')}`;
  }
  
  driverStatusClass(status: DriverStatus): string {
    return `status-${status.toLowerCase().replace('_', '-')}`;
  }
  
  alertSeverityClass(severity: Alert['severity']): string {
    return `alert-${severity}`;
  }
  
  // Text Getters
  getTripStatusText(status: TripStatus): string {
    const statusMap: Record<TripStatus, string> = {
      [TripStatus.PENDING]: 'Pending',
      [TripStatus.ASSIGNED]: 'Assigned',
      [TripStatus.IN_PROGRESS]: 'In Progress',
      [TripStatus.COMPLETED]: 'Completed',
      [TripStatus.CANCELLED]: 'Cancelled',
      [TripStatus.DELAYED]: 'Delayed'
    };
    return statusMap[status] || status;
  }
  
  getVehicleStatusText(status: VehicleStatus): string {
    const statusMap: Record<VehicleStatus, string> = {
      [VehicleStatus.ON_TRIP]: 'On Trip',
      [VehicleStatus.AVAILABLE]: 'Available',
      [VehicleStatus.MAINTENANCE]: 'Maintenance',
      [VehicleStatus.OFFLINE]: 'Offline',
      [VehicleStatus.RESERVED]: 'Reserved'
    };
    return statusMap[status] || status||'';
  }
  
  getDriverStatusText(status: DriverStatus): string {
    const statusMap: Record<DriverStatus, string> = {
      [DriverStatus.ON_TRIP]: 'On Trip',
      [DriverStatus.AVAILABLE]: 'Available',
      [DriverStatus.OFF_DUTY]: 'Off Duty',
      [DriverStatus.BREAK]: 'On Break',
      [DriverStatus.LEAVE]: 'On Leave',
      [DriverStatus.TRAINING]: 'Training',
      [DriverStatus.SUSPENDED]: 'Suspended'
    };
    return statusMap[status] || status;
  }
  
  getVehicleTypeText(type: VehicleType): string {
    const typeMap: Record<VehicleType, string> = {
      [VehicleType.MINI_TRUCK]: 'Mini Truck',
      [VehicleType.TRUCK]: 'Truck',
      [VehicleType.VAN]: 'Van',
      [VehicleType.PICKUP]: 'Pickup',
      [VehicleType.CAR]: 'Car',
      [VehicleType.TRAILER]: 'Trailer',
      [VehicleType.CONTAINER]: 'Container'
    };
    return typeMap[type] || type;
  }
  
  getVehicleIcon(vehicle: Vehicle): string {
    const iconMap: Record<VehicleType, string> = {
      [VehicleType.MINI_TRUCK]: 'fas fa-truck-pickup',
      [VehicleType.TRUCK]: 'fas fa-truck',
      [VehicleType.VAN]: 'fas fa-shuttle-van',
      [VehicleType.PICKUP]: 'fas fa-truck-pickup',
      [VehicleType.CAR]: 'fas fa-car',
      [VehicleType.TRAILER]: 'fas fa-trailer',
      [VehicleType.CONTAINER]: 'fas fa-box'
    };
    return iconMap[vehicle.type] || 'fas fa-truck';
  }
  
  getSelectionIcon(): string {
    const iconMap = {
      'trip': 'fas fa-route',
      'vehicle': 'fas fa-truck',
      'driver': 'fas fa-user',
      'all': 'fas fa-globe',
      'none': 'fas fa-map-marker-alt'
    };
    return iconMap[this.selection.type] || 'fas fa-map-marker-alt';
  }
  
  getSelectionTitle(): string {
    if (!this.selection.data) return 'No Selection';
    
    switch (this.selection.type) {
      case 'trip': 
        return `Trip: ${this.selection.data.tripNumber}`;
      case 'vehicle':
        return `Vehicle: ${this.selection.data.registrationNumber}`;
      case 'driver':
        return `Driver: ${this.selection.data.name}`;
      case 'all':
        return 'All Vehicles';
      default:
        return 'No Selection';
    }
  }
  
  
  // Connection Status
  getConnectionStatusText(): string {
  if (this.isWebSocketConnected) return 'Live';
  if (this.isWebSocketDisconnected) return 'Offline';
  return 'Connecting';
}
  
  getConnectionStatusClass(): string {
    if (this.isWebSocketConnected) return 'status-connected';
    if (this.isWebSocketDisconnected) return 'status-disconnected';
    return 'status-connecting';
  }
  
  // Filter Option Getters
  get tripStatusOptions(): TripStatus[] {
    return this.filterService.getTripStatuses(this.trips) as TripStatus[];
  }
  
  get vehicleTypeOptions(): VehicleType[] {
    return this.filterService.getVehicleTypes(this.vehicles) as VehicleType[];
  }
  
  get driverStatusOptions(): DriverStatus[] {
    return this.filterService.getDriverStatuses(this.drivers) as DriverStatus[];
  }
  
  // Performance Metrics
  getDataFreshness(): string {
    const now = new Date();
    const diffMs = now.getTime() - this.lastUpdateTime.getTime();
    const diffSecs = Math.floor(diffMs / 1000);
    
    if (diffSecs < 5) return 'Live';
    if (diffSecs < 60) return `${diffSecs}s ago`;
    if (diffSecs < 3600) return `${Math.floor(diffSecs / 60)}m ago`;
    return `${Math.floor(diffSecs / 3600)}h ago`;
  }
  
  getWsUptime(): string {
    const now = new Date();
    const diffMs = now.getTime() - this.wsConnectionTime.getTime();
    const diffHours = Math.floor(diffMs / 3600000);
    
    if (diffHours < 1) return '< 1h';
    if (diffHours < 24) return `${diffHours}h`;
    return `${Math.floor(diffHours / 24)}d`;
  }
  
  // Location Formatting
  getLocationString(location: any): string {
    if (!location) return 'No location';
    return `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`;
  }
  
  getShortLocation(location: any): string {
    if (!location) return 'N/A';
    return `${location.lat.toFixed(2)}, ${location.lng.toFixed(2)}`;
  }
  
  // Speed Formatting
  formatSpeed(speed?: number): string {
    if (!speed) return '0 km/h';
    return `${speed.toFixed(0)} km/h`;
  }
  
  // Fuel Formatting
  formatFuelLevel(level?: number): string {
    if (level === undefined) return 'N/A';
    return `${level}%`;
  }
  
  getFuelStatusClass(level: number): string {
    if (level < 10) return 'fuel-critical';
    if (level < 25) return 'fuel-warning';
    return 'fuel-normal';
  }
  
 
  
  // Time-based Formatting
 // In the component, update the formatTime and formatDateTime methods to handle string inputs:


  
// Update this method
formatTime(date: Date | string | undefined): string {
  if (!date) return 'N/A';
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return this.datePipe.transform(dateObj, 'HH:mm') || 'N/A';
}

// Update this method too
getTimeAgo(date: Date | string | undefined): string {
  if (!date) return 'Just now';
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - dateObj.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

// Add this method for the selection card
getCurrentSelectionTimestamp(): string {
  if (!this.selection.timestamp) {
    return this.formatDateTime(new Date());
  }
  const dateObj = typeof this.selection.timestamp === 'string' 
    ? new Date(this.selection.timestamp) 
    : this.selection.timestamp;
  return this.formatDateTime(dateObj);
}

// Also update formatDateTime
formatDateTime(date: Date | string | undefined): string {
  if (!date) return 'N/A';
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return this.datePipe.transform(dateObj, 'MMM d, HH:mm') || 'N/A';
}

getTripStatusTooltip(status: TripStatus): string {
  const tooltips = {
    [TripStatus.PENDING]: 'Trip is pending assignment',
    [TripStatus.ASSIGNED]: 'Trip has been assigned to a vehicle',
    [TripStatus.IN_PROGRESS]: 'Trip is currently in progress',
    [TripStatus.COMPLETED]: 'Trip has been completed',
    [TripStatus.CANCELLED]: 'Trip has been cancelled',
    [TripStatus.DELAYED]: 'Trip is delayed'
  };
  return tooltips[status] || 'Unknown status';
}


// New method for connection tooltip
getConnectionTooltip(): string {
  if (this.isWebSocketConnected) {
    return 'Live connection active • Last update: ' + this.getDataFreshness();
  } else if (this.isWebSocketDisconnected) {
    return 'Disconnected • Last update: ' + this.getDataFreshness();
  }
  return 'Connecting to server...';
}



// Handle alert click
handleAlertClick(alert: Alert) {
  this.acknowledgeAlert(alert.id);
  // Navigate to relevant item if needed
  if (alert.data?.tripId) {
    const trip = this.trips.find(t => t.id === alert.data.tripId);
    if (trip) this.onTripSelect(trip);
  } else if (alert.data?.vehicleId) {
    const vehicle = this.vehicles.find(v => v.id === alert.data.vehicleId);
    if (vehicle) this.onVehicleSelect(vehicle);
  }
  this.showNotifications = false;
}

// View all alerts
viewAllAlerts(event: Event) {
  event.preventDefault();
  this.toggleAlerts(); // Use your existing method
  this.showNotifications = false;
}

// Get alert icon
getAlertIcon(type: Alert['type']): string {
  const icons = {
    'vehicle': 'fas fa-truck',
    'driver': 'fas fa-user',
    'trip': 'fas fa-route',
    'system': 'fas fa-server'
  };
  return icons[type] || 'fas fa-exclamation-circle';
}

// Format time ago for notifications
formatTimeAgo(date: Date): string {
  return this.getTimeAgo(date); // Reuse your existing method
}

}