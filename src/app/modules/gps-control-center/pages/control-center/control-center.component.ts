import { 
  Component, 
  OnInit, 
  OnDestroy, 
  ViewChild, 
  AfterViewInit,
  ChangeDetectorRef 
} from '@angular/core';
import { Subscription, combineLatest, BehaviorSubject } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap, tap } from 'rxjs/operators';
import { NgxSpinnerService } from 'ngx-spinner';

import { Trip, TripStatus } from '../../models/trip.model';
import { Vehicle, VehicleStatus, VehicleType, FuelType } from '../../models/vehicle.model';
import { Driver, DriverStatus } from '../../models/driver.model';
import { MapViewerComponent } from '../../components/map-viewer/map-viewer.component';
import { GpsDataService } from '../../services/gps-data.service';
import { SocketService } from '../../services/websocket.service';
import { FilterService } from '../../services/filter.service';
import { NotificationService } from '../../services/notification.service'

interface Selection {
  type: 'trip' | 'vehicle' | 'driver' | 'all' | 'none';
  id?: string;
  data?: any;
}

interface DashboardStats {
  totalTrips: number;
  activeTrips: number;
  totalVehicles: number;
  availableVehicles: number;
  totalDrivers: number;
  availableDrivers: number;
  vehiclesMoving: number;
  vehiclesIdle: number;
  delayedTrips: number;
  maintenanceVehicles: number;
  onTripDrivers: number;
}

@Component({
  selector: 'app-control-center',
  templateUrl: './control-center.component.html',
  styleUrls: ['./control-center.component.scss']
})
export class ControlCenterComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild(MapViewerComponent) mapViewer!: MapViewerComponent;
  
  // Data
  trips: Trip[] = [];
  vehicles: Vehicle[] = [];
  drivers: Driver[] = [];
  
  filteredTrips: Trip[] = [];
  filteredVehicles: Vehicle[] = [];
  filteredDrivers: Driver[] = [];
  
  // Selection state
  selection: Selection = { type: 'all' };
  
  // Search terms
  tripSearchTerm: string = '';
  vehicleSearchTerm: string = '';
  driverSearchTerm: string = '';
  
  // Filter options
  tripStatusFilter: TripStatus | 'all' = 'all';
  vehicleTypeFilter: VehicleType | 'all' = 'all';
  driverStatusFilter: DriverStatus | 'all' = 'all';
  
  // Search subjects for debouncing
  private tripSearchSubject = new BehaviorSubject<string>('');
  private vehicleSearchSubject = new BehaviorSubject<string>('');
  private driverSearchSubject = new BehaviorSubject<string>('');
  
  // Loading states
  isLoading = {
    trips: false,
    vehicles: false,
    drivers: false,
    map: false
  };
  
  // Dashboard statistics
  stats: DashboardStats = {
    totalTrips: 0,
    activeTrips: 0,
    totalVehicles: 0,
    availableVehicles: 0,
    totalDrivers: 0,
    availableDrivers: 0,
    vehiclesMoving: 0,
    vehiclesIdle: 0,
    delayedTrips: 0,
    maintenanceVehicles: 0,
    onTripDrivers: 0
  };
  
  // Last update time
  lastUpdateTime: Date = new Date();
  
  // Unread notifications count
  unreadNotifications: number = 0;
  
  // UI state
  sidebarCollapsed = false;
  showNotifications = false;
  isRefreshing = false;
  isWebSocketConnected = true;
  isWebSocketDisconnected = false;
  
  // Subscriptions
  private subscriptions: Subscription = new Subscription();
  private wsSubscription?: Subscription;
  
  // Enum references for template
  TripStatus = TripStatus;
  VehicleStatus = VehicleStatus;
  DriverStatus = DriverStatus;
  VehicleType = VehicleType;
  FuelType = FuelType;
  
  constructor(
    private gpsDataService: GpsDataService,
    private webSocketService: SocketService,
    private filterService: FilterService,
    private notificationService: NotificationService,
    private spinner: NgxSpinnerService,
    private cdr: ChangeDetectorRef
  ) {
    // Setup search debouncing
    this.setupSearchFilters();
  }
  
  ngOnInit() {
    this.loadInitialData();
    this.setupRealTimeUpdates();
    this.setupNotifications();
  }
  
  ngAfterViewInit() {
    // Add event listeners for custom events from map info windows
    this.setupCustomEventListeners();
  }
  
  ngOnDestroy() {
    this.subscriptions.unsubscribe();
    if (this.wsSubscription) {
      this.wsSubscription.unsubscribe();
    }
    this.webSocketService.disconnect();
  }
  
  private loadInitialData() {
    this.spinner.show();
    
    // Load trips, vehicles, and drivers in parallel using GpsDataService
    const loadSub = this.gpsDataService.refreshAll().subscribe({
      next: ([trips, vehicles, drivers]) => {
        this.trips = trips;
        this.vehicles = vehicles;
        this.drivers = drivers;
        
        this.applyFilters();
        this.updateStats();
        this.lastUpdateTime = new Date();
        
        this.isLoading.trips = false;
        this.isLoading.vehicles = false;
        this.isLoading.drivers = false;
        
        this.spinner.hide();
        
        // Initial map update
        setTimeout(() => {
          if (this.mapViewer) {
            this.mapViewer.vehicles = this.vehicles;
            this.mapViewer.drivers = this.drivers;
            this.mapViewer.trips = this.trips;
            this.mapViewer.showAllVehicles = true;
          }
        }, 100);
      },
      error: (error) => {
        console.error('Error loading initial data:', error);
        this.spinner.hide();
        
        // Show notification
        this.notificationService.addNotification({
          type: 'system',
          title: 'Data Load Error',
          message: 'Failed to load data from server. Using cached data.',
          priority: 'high'
        });
        
        // Use service demo data as fallback
        this.setupDataObservables();
      }
    });
    
    this.subscriptions.add(loadSub);
  }
  
  private setupDataObservables() {
    // Subscribe to data observables from GpsDataService
    const tripsSub = this.gpsDataService.getActiveTrips().subscribe(trips => {
      this.trips = trips;
      this.applyFilters();
      this.updateStats();
    });
    
    const vehiclesSub = this.gpsDataService.getAllVehicles().subscribe(vehicles => {
      this.vehicles = vehicles;
      this.applyFilters();
      this.updateStats();
      
      if (this.mapViewer) {
        this.mapViewer.vehicles = vehicles;
      }
    });
    
    const driversSub = this.gpsDataService.getAllDrivers().subscribe(drivers => {
      this.drivers = drivers;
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
  
  private applyFilters(): void {
    // Apply search filter to trips
    let filteredTrips = this.tripSearchTerm 
      ? this.filterService.filterTrips(this.trips, this.tripSearchTerm)
      : [...this.trips];
    
    // Apply status filter to trips
    if (this.tripStatusFilter !== 'all') {
      filteredTrips = this.filterService.filterByStatus(filteredTrips, this.tripStatusFilter);
    }
    
    this.filteredTrips = filteredTrips;
    
    // Apply search filter to vehicles
    let filteredVehicles = this.vehicleSearchTerm
      ? this.filterService.filterVehicles(this.vehicles, this.vehicleSearchTerm)
      : [...this.vehicles];
    
    // Apply type filter to vehicles
    if (this.vehicleTypeFilter !== 'all') {
      filteredVehicles = this.filterService.filterVehiclesByType(filteredVehicles, this.vehicleTypeFilter);
    }
    
    this.filteredVehicles = filteredVehicles;
    
    // Apply search filter to drivers
    let filteredDrivers = this.driverSearchTerm
      ? this.filterService.filterDrivers(this.drivers, this.driverSearchTerm)
      : [...this.drivers];
    
    // Apply status filter to drivers
    if (this.driverStatusFilter !== 'all') {
      filteredDrivers = this.filterService.filterByStatus(filteredDrivers, this.driverStatusFilter);
    }
    
    this.filteredDrivers = filteredDrivers;
  }
  
  private setupSearchFilters() {
    // Trip search with debouncing
    const tripSearchSub = this.tripSearchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(searchTerm => {
      this.tripSearchTerm = searchTerm;
      this.applyFilters();
    });
    
    // Vehicle search with debouncing
    const vehicleSearchSub = this.vehicleSearchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(searchTerm => {
      this.vehicleSearchTerm = searchTerm;
      this.applyFilters();
    });
    
    // Driver search with debouncing
    const driverSearchSub = this.driverSearchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(searchTerm => {
      this.driverSearchTerm = searchTerm;
      this.applyFilters();
    });
    
    this.subscriptions.add(tripSearchSub);
    this.subscriptions.add(vehicleSearchSub);
    this.subscriptions.add(driverSearchSub);
  }
  
  private setupRealTimeUpdates() {
    // Subscribe to WebSocket messages
    this.wsSubscription = this.webSocketService.getMessages().subscribe({
      next: (message) => {
        this.handleWebSocketMessage(message);
      },
      error: (error) => {
        console.error('WebSocket error:', error);
        this.isWebSocketConnected = false;
        this.isWebSocketDisconnected = true;
      }
    });
    
    // Subscribe to connection status
    const connSub = this.webSocketService.getConnectionStatus().subscribe({
      next: (connected) => {
        this.isWebSocketConnected = connected;
        this.isWebSocketDisconnected = !connected;
        console.log('WebSocket connection status:', connected);
      }
    });
    
    this.subscriptions.add(connSub);
  }
  
  private setupNotifications() {
    // Subscribe to notification updates
    const notificationSub = this.notificationService.notifications$.subscribe(notifications => {
      this.unreadNotifications = notifications.filter(n => !n.read).length;
    });
    
    this.subscriptions.add(notificationSub);
  }
  
  private setupCustomEventListeners() {
    // Listen for events from map info windows
    window.addEventListener('selectVehicle', (event: any) => {
      const vehicleId = event.detail;
      const vehicle = this.vehicles.find(v => v.id === vehicleId);
      if (vehicle) {
        this.onVehicleSelect(vehicle);
      }
    });
    
    window.addEventListener('selectDriver', (event: any) => {
      const driverId = event.detail;
      const driver = this.drivers.find(d => d.id === driverId);
      if (driver) {
        this.onDriverSelect(driver);
      }
    });
    
    window.addEventListener('centerOnVehicle', (event: any) => {
      const vehicleId = event.detail;
      const vehicle = this.vehicles.find(v => v.id === vehicleId);
      if (vehicle?.currentLocation) {
        this.centerOnSelection();
      }
    });
  }
  
  private handleWebSocketMessage(message: any) {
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
      
      case 'notification':
        this.handleNotification(message);
        break;
      
      default:
        console.log('Unhandled WebSocket message:', message);
    }
  }
  
  private handleVehicleUpdate(message: any) {
    const { vehicleId, data } = message;
    
    // Update vehicle in local array
    const index = this.vehicles.findIndex(v => v.id === vehicleId);
    if (index !== -1) {
      const updatedVehicle = {
        ...this.vehicles[index],
        currentLocation: data.location,
        speed: data.speed,
        heading: data.heading,
        status: data.status || this.vehicles[index].status,
        lastUpdated: new Date()
      };
      
      this.vehicles[index] = updatedVehicle;
      
      // Reapply filters
      this.applyFilters();
      
      // Update map if vehicle is visible
      if (this.mapViewer) {
        this.mapViewer.vehicles = [...this.vehicles];
      }
      
      // Update stats
      this.updateStats();
      
      this.lastUpdateTime = new Date();
      this.cdr.detectChanges();
    }
  }
  
  private handleDriverUpdate(message: any) {
    const { driverId, data } = message;
    
    const index = this.drivers.findIndex(d => d.id === driverId);
    if (index !== -1) {
      const updatedDriver = {
        ...this.drivers[index],
        currentLocation: data.location,
        lastUpdated: new Date()
      };
      
      this.drivers[index] = updatedDriver;
      
      // Reapply filters
      this.applyFilters();
      
      if (this.mapViewer) {
        this.mapViewer.drivers = [...this.drivers];
      }
      
      this.lastUpdateTime = new Date();
      this.cdr.detectChanges();
    }
  }
  
  private handleTripUpdate(message: any) {
    const { tripId, data } = message;
    
    const index = this.trips.findIndex(t => t.id === tripId);
    if (index !== -1) {
      const updatedTrip = {
        ...this.trips[index],
        ...data,
        updatedAt: new Date()
      };
      
      this.trips[index] = updatedTrip;
      
      // Reapply filters
      this.applyFilters();
      
      // Add notification for trip status change
      if (data.status && this.trips[index].status !== data.status) {
        this.notificationService.addTripNotification(
          updatedTrip, 
          this.getTripEventFromStatus(data.status)
        );
      }
      
      // Update stats
      this.updateStats();
      
      this.lastUpdateTime = new Date();
      this.cdr.detectChanges();
    }
  }
  
  private handleNotification(message: any) {
    const { notification } = message;
    this.notificationService.addNotification(notification);
  }
  
  private getTripEventFromStatus(status: TripStatus): 'started' | 'delayed' | 'completed' | 'cancelled' {
    switch (status) {
      case TripStatus.IN_PROGRESS:
        return 'started';
      case TripStatus.DELAYED:
        return 'delayed';
      case TripStatus.COMPLETED:
        return 'completed';
      case TripStatus.CANCELLED:
        return 'cancelled';
      default:
        return 'started';
    }
  }
  
  // UI State Management
  toggleSidebar(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
  }
  
  toggleNotifications(): void {
    this.showNotifications = !this.showNotifications;
  }
  
  getConnectionStatusText(): string {
    if (this.isWebSocketConnected) return 'Connected';
    if (this.isWebSocketDisconnected) return 'Disconnected';
    return 'Connecting...';
  }
  
  // Filter handlers
  onTripStatusChange(status: TripStatus | 'all'): void {
    this.tripStatusFilter = status;
    this.applyFilters();
  }
  
  onVehicleTypeChange(type: VehicleType | 'all'): void {
    this.vehicleTypeFilter = type;
    this.applyFilters();
  }
  
  onDriverStatusChange(status: DriverStatus | 'all'): void {
    this.driverStatusFilter = status;
    this.applyFilters();
  }
  
  // Getters for filter options
  get tripStatusOptions(): TripStatus[] {
    return this.filterService.getTripStatuses(this.trips) as TripStatus[];
  }
  
  get vehicleTypeOptions(): VehicleType[] {
    return this.filterService.getVehicleTypes(this.vehicles) as VehicleType[];
  }
  
  get driverStatusOptions(): DriverStatus[] {
    return this.filterService.getDriverStatuses(this.drivers) as DriverStatus[];
  }
  
  // Selection handlers
  onTripSelect(trip: Trip) {
    this.selection = {
      type: 'trip',
      id: trip.id,
      data: trip
    };
    
    // Find associated vehicle and driver
    const vehicle = this.vehicles.find(v => v.id === trip.vehicleId);
    const driver = this.drivers.find(d => d.id === trip.driverId);
    
    // Update map view
    if (this.mapViewer) {
      this.mapViewer.selectedTrip = trip;
      this.mapViewer.selectedVehicle = vehicle;
      this.mapViewer.selectedDriver = driver;
      this.mapViewer.showAllVehicles = false;
    }
    
    // Subscribe to WebSocket updates for this vehicle
    if (vehicle) {
      this.webSocketService.subscribeToVehicle(vehicle.id);
    }
    
    console.log('Selected trip:', trip.tripNumber);
  }
  
  onVehicleSelect(vehicle: Vehicle) {
    this.selection = {
      type: 'vehicle',
      id: vehicle.id,
      data: vehicle
    };
    
    // Find associated trip and driver
    const trip = this.trips.find(t => t.vehicleId === vehicle.id);
    const driver = this.drivers.find(d => d.id === trip?.driverId || d.currentVehicleId === vehicle.id);
    
    // Update map view
    if (this.mapViewer) {
      this.mapViewer.selectedVehicle = vehicle;
      this.mapViewer.selectedTrip = trip;
      this.mapViewer.selectedDriver = driver;
      this.mapViewer.showAllVehicles = false;
    }
    
    // Subscribe to WebSocket updates
    this.webSocketService.subscribeToVehicle(vehicle.id);
    
    console.log('Selected vehicle:', vehicle.registrationNumber);
  }
  
  onDriverSelect(driver: Driver) {
    this.selection = {
      type: 'driver',
      id: driver.id,
      data: driver
    };
    
    // Find associated trip and vehicle
    const trip = this.trips.find(t => t.driverId === driver.id);
    const vehicle = this.vehicles.find(v => v.id === trip?.vehicleId || v.currentDriverId === driver.id);
    
    // Update map view
    if (this.mapViewer) {
      this.mapViewer.selectedDriver = driver;
      this.mapViewer.selectedTrip = trip;
      this.mapViewer.selectedVehicle = vehicle;
      this.mapViewer.showAllVehicles = false;
    }
    
    // Subscribe to WebSocket updates for associated vehicle
    if (vehicle) {
      this.webSocketService.subscribeToVehicle(vehicle.id);
    }
    
    console.log('Selected driver:', driver.name);
  }
  
  onShowAll() {
    this.selection = { type: 'all' };
    
    // Update map view
    if (this.mapViewer) {
      this.mapViewer.selectedTrip = undefined;
      this.mapViewer.selectedVehicle = undefined;
      this.mapViewer.selectedDriver = undefined;
      this.mapViewer.showAllVehicles = true;
    }
    
    // Unsubscribe from all vehicle updates
    this.vehicles.forEach(vehicle => {
      this.webSocketService.unsubscribeFromVehicle(vehicle.id);
    });
    
    console.log('Showing all vehicles');
  }
  
  onClearSelection() {
    this.selection = { type: 'none' };
    
    if (this.mapViewer) {
      this.mapViewer.selectedTrip = undefined;
      this.mapViewer.selectedVehicle = undefined;
      this.mapViewer.selectedDriver = undefined;
      this.mapViewer.showAllVehicles = false;
    }
    
    console.log('Cleared selection');
  }
  
  // Search handlers
  onTripSearchChange(searchTerm: string) {
    this.tripSearchTerm = searchTerm;
    this.tripSearchSubject.next(searchTerm);
  }
  
  onVehicleSearchChange(searchTerm: string) {
    this.vehicleSearchTerm = searchTerm;
    this.vehicleSearchSubject.next(searchTerm);
  }
  
  onDriverSearchChange(searchTerm: string) {
    this.driverSearchTerm = searchTerm;
    this.driverSearchSubject.next(searchTerm);
  }
  
  // Map control handlers
  onZoomIn() {
    if (this.mapViewer) {
      this.mapViewer.zoomIn();
    }
  }
  
  onZoomOut() {
    if (this.mapViewer) {
      this.mapViewer.zoomOut();
    }
  }
  
  onResetView() {
    if (this.mapViewer) {
      this.mapViewer.resetView();
    }
  }
  
  onToggleTraffic() {
    if (this.mapViewer) {
      this.mapViewer.toggleTrafficLayer();
    }
  }
  
  // Notification handlers
  onMarkNotificationsRead() {
    this.notificationService.markAllAsRead();
  }
  
  onClearNotifications() {
    this.notificationService.clearAll();
  }
  
  // Helper methods
  private updateStats() {
    this.stats = {
      totalTrips: this.trips.length,
      activeTrips: this.trips.filter(t => t.status === TripStatus.IN_PROGRESS).length,
      totalVehicles: this.vehicles.length,
      availableVehicles: this.vehicles.filter(v => v.status === VehicleStatus.AVAILABLE).length,
      totalDrivers: this.drivers.length,
      availableDrivers: this.drivers.filter(d => d.status === DriverStatus.AVAILABLE).length,
      vehiclesMoving: this.vehicles.filter(v => v.speed && v.speed > 5).length,
      vehiclesIdle: this.vehicles.filter(v => !v.speed || v.speed <= 5).length,
      delayedTrips: this.trips.filter(t => {
        if (t.estimatedEndTime && t.status === TripStatus.IN_PROGRESS) {
          const estimatedEnd = new Date(t.estimatedEndTime).getTime();
          const now = new Date().getTime();
          const delay = now - estimatedEnd;
          return delay > 0;
        }
        return false;
      }).length,
      maintenanceVehicles: this.vehicles.filter(v => v.status === VehicleStatus.MAINTENANCE).length,
      onTripDrivers: this.drivers.filter(d => d.status === DriverStatus.ON_TRIP).length
    };
  }
  
  getSelectionIcon(): string {
    switch (this.selection.type) {
      case 'trip': return 'fas fa-route';
      case 'vehicle': return 'fas fa-truck';
      case 'driver': return 'fas fa-user';
      case 'all': return 'fas fa-globe';
      default: return 'fas fa-map-marker-alt';
    }
  }
  
  getSelectionTitle(): string {
    switch (this.selection.type) {
      case 'trip': 
        return this.selection.data?.tripNumber || 'Selected Trip';
      case 'vehicle':
        return this.selection.data?.registrationNumber || 'Selected Vehicle';
      case 'driver':
        return this.selection.data?.name || 'Selected Driver';
      case 'all':
        return 'All Vehicles';
      default:
        return 'No Selection';
    }
  }
  
  getVehicleName(vehicleId: string): string {
    return this.gpsDataService.getVehicleName(vehicleId);
  }
  
  getDriverName(driverId: string): string {
    return this.gpsDataService.getDriverName(driverId);
  }
  
  getTripNumber(tripId: string): string {
    return this.gpsDataService.getTripNumber(tripId);
  }
  
  tripStatusClass(status: TripStatus): string {
    switch (status) {
      case TripStatus.IN_PROGRESS: return 'status-in-progress';
      case TripStatus.COMPLETED: return 'status-completed';
      case TripStatus.CANCELLED: return 'status-cancelled';
      case TripStatus.DELAYED: return 'status-delayed';
      case TripStatus.PENDING: return 'status-pending';
      case TripStatus.ASSIGNED: return 'status-assigned';
      default: return 'status-pending';
    }
  }
  
  vehicleStatusClass(status: VehicleStatus): string {
    switch (status) {
      case VehicleStatus.ON_TRIP: return 'status-on-trip';
      case VehicleStatus.AVAILABLE: return 'status-available';
      case VehicleStatus.MAINTENANCE: return 'status-maintenance';
      case VehicleStatus.OFFLINE: return 'status-offline';
      case VehicleStatus.RESERVED: return 'status-reserved';
      default: return 'status-default';
    }
  }
  
  driverStatusClass(status: DriverStatus): string {
    switch (status) {
      case DriverStatus.ON_TRIP: return 'status-on-trip';
      case DriverStatus.AVAILABLE: return 'status-available';
      case DriverStatus.OFF_DUTY: return 'status-off-duty';
      case DriverStatus.BREAK: return 'status-break';
      case DriverStatus.LEAVE: return 'status-leave';
      case DriverStatus.TRAINING: return 'status-training';
      case DriverStatus.SUSPENDED: return 'status-suspended';
      default: return 'status-default';
    }
  }
  
  getMovingVehiclesCount(): number {
    return this.vehicles.filter(v => v.speed && v.speed > 5).length;
  }
  
  getIdleVehiclesCount(): number {
    return this.vehicles.filter(v => !v.speed || v.speed <= 5).length;
  }
  
  // Refresh data
  refreshData() {
    this.isRefreshing = true;
    this.isLoading.trips = true;
    this.isLoading.vehicles = true;
    this.isLoading.drivers = true;
    
    this.gpsDataService.refreshAll().subscribe({
      next: ([trips, vehicles, drivers]) => {
        this.trips = trips;
        this.vehicles = vehicles;
        this.drivers = drivers;
        
        // Reapply filters
        this.applyFilters();
        
        this.updateStats();
        this.lastUpdateTime = new Date();
        
        if (this.mapViewer) {
          this.mapViewer.vehicles = this.vehicles;
          this.mapViewer.drivers = this.drivers;
          this.mapViewer.trips = this.trips;
        }
        
        this.isLoading.trips = false;
        this.isLoading.vehicles = false;
        this.isLoading.drivers = false;
        this.isRefreshing = false;
        
        console.log('Data refreshed at', this.lastUpdateTime);
        
        this.notificationService.addNotification({
          type: 'system',
          title: 'Data Refreshed',
          message: 'All data has been refreshed successfully.',
          priority: 'low'
        });
      },
      error: (error) => {
        console.error('Error refreshing data:', error);
        this.isLoading.trips = false;
        this.isLoading.vehicles = false;
        this.isLoading.drivers = false;
        this.isRefreshing = false;
        
        this.notificationService.addNotification({
          type: 'system',
          title: 'Refresh Failed',
          message: 'Failed to refresh data. Please try again.',
          priority: 'medium'
        });
      }
    });
  }
  
  // Export data
  exportData(type: 'trips' | 'vehicles' | 'drivers') {
    let data: any[] = [];
    let filename = '';
    
    switch (type) {
      case 'trips':
        data = this.filteredTrips;
        filename = `trips_export_${new Date().toISOString().slice(0, 10)}.json`;
        break;
      case 'vehicles':
        data = this.filteredVehicles;
        filename = `vehicles_export_${new Date().toISOString().slice(0, 10)}.json`;
        break;
      case 'drivers':
        data = this.filteredDrivers;
        filename = `drivers_export_${new Date().toISOString().slice(0, 10)}.json`;
        break;
    }
    
    const dataStr = JSON.stringify(data, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = filename;
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
    
    this.notificationService.addNotification({
      type: 'system',
      title: 'Export Successful',
      message: `${type.charAt(0).toUpperCase() + type.slice(1)} data exported successfully.`,
      priority: 'low'
    });
  }
  
  // Selection action methods
  centerOnSelection(): void {
    if (this.selection.type === 'vehicle' && this.selection.data?.currentLocation) {
      const vehicle = this.selection.data;
      this.mapViewer.centerOnLocation(
        vehicle.currentLocation.lat,
        vehicle.currentLocation.lng,
        14
      );
    } else if (this.selection.type === 'trip') {
      this.mapViewer.fitToTrip(this.selection.data);
    } else if (this.selection.type === 'driver' && this.selection.data?.currentLocation) {
      const driver = this.selection.data;
      this.mapViewer.centerOnLocation(
        driver.currentLocation.lat,
        driver.currentLocation.lng,
        14
      );
    }
  }
  
  showDetails(): void {
    // Implementation depends on your application's detail modal/component
    console.log('Show details for:', this.selection);
    
    this.notificationService.addNotification({
      type: 'system',
      title: 'Details View',
      message: `Opening details for ${this.getSelectionTitle()}`,
      priority: 'low',
      data: this.selection.data
    });
  }
  
  exportSelection(): void {
    if (this.selection.data) {
      const data = this.selection.data;
      const dataStr = JSON.stringify(data, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
      const filename = `${this.selection.type}_${data.id || data.tripNumber || data.registrationNumber}.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', filename);
      linkElement.click();
      
      this.notificationService.addNotification({
        type: 'system',
        title: 'Export Successful',
        message: `${this.getSelectionTitle()} exported successfully.`,
        priority: 'low'
      });
    }
  }
  
  // Get vehicle status text
  getVehicleStatusText(status: VehicleStatus): string {
    switch (status) {
      case VehicleStatus.ON_TRIP: return 'On Trip';
      case VehicleStatus.AVAILABLE: return 'Available';
      case VehicleStatus.MAINTENANCE: return 'Maintenance';
      case VehicleStatus.OFFLINE: return 'Offline';
      case VehicleStatus.RESERVED: return 'Reserved';
      default: return status;
    }
  }
  
  // Get driver status text
  getDriverStatusText(status: DriverStatus): string {
    switch (status) {
      case DriverStatus.ON_TRIP: return 'On Trip';
      case DriverStatus.AVAILABLE: return 'Available';
      case DriverStatus.OFF_DUTY: return 'Off Duty';
      case DriverStatus.BREAK: return 'On Break';
      case DriverStatus.LEAVE: return 'On Leave';
      case DriverStatus.TRAINING: return 'Training';
      case DriverStatus.SUSPENDED: return 'Suspended';
      default: return status;
    }
  }
  
  // Get trip status text
  getTripStatusText(status: TripStatus): string {
    switch (status) {
      case TripStatus.PENDING: return 'Pending';
      case TripStatus.ASSIGNED: return 'Assigned';
      case TripStatus.IN_PROGRESS: return 'In Progress';
      case TripStatus.COMPLETED: return 'Completed';
      case TripStatus.CANCELLED: return 'Cancelled';
      case TripStatus.DELAYED: return 'Delayed';
      default: return status;
    }
  }
  
  // Vehicle helper methods
  getVehicleIcon(vehicle: Vehicle): string {
    switch (vehicle.type) {
      case VehicleType.MINI_TRUCK: return 'fas fa-truck-pickup';
      case VehicleType.TRUCK: return 'fas fa-truck';
      case VehicleType.VAN: return 'fas fa-shuttle-van';
      case VehicleType.PICKUP: return 'fas fa-truck-pickup';
      case VehicleType.CAR: return 'fas fa-car';
      case VehicleType.TRAILER: return 'fas fa-trailer';
      case VehicleType.CONTAINER: return 'fas fa-box';
      default: return 'fas fa-truck';
    }
  }
  
  getVehicleIconColor(type: VehicleType): string {
    switch (type) {
      case VehicleType.MINI_TRUCK: return '#e74c3c';
      case VehicleType.TRUCK: return '#3498db';
      case VehicleType.VAN: return '#9b59b6';
      case VehicleType.PICKUP: return '#2ecc71';
      case VehicleType.CAR: return '#f39c12';
      case VehicleType.TRAILER: return '#34495e';
      case VehicleType.CONTAINER: return '#7f8c8d';
      default: return '#95a5a6';
    }
  }
  
  getVehicleTypeText(type: VehicleType): string {
    switch (type) {
      case VehicleType.MINI_TRUCK: return 'Mini Truck';
      case VehicleType.TRUCK: return 'Truck';
      case VehicleType.VAN: return 'Van';
      case VehicleType.PICKUP: return 'Pickup';
      case VehicleType.CAR: return 'Car';
      case VehicleType.TRAILER: return 'Trailer';
      case VehicleType.CONTAINER: return 'Container';
      default: return type;
    }
  }
  
  getLocationString(vehicle: Vehicle): string {
    if (!vehicle.currentLocation) return 'No GPS signal';
    return `${vehicle.currentLocation.lat.toFixed(4)}, ${vehicle.currentLocation.lng.toFixed(4)}`;
  }
  
  getDriverLocationString(driver: Driver): string {
    if (!driver.currentLocation) return 'Location unknown';
    return `${driver.currentLocation.lat.toFixed(4)}, ${driver.currentLocation.lng.toFixed(4)}`;
  }
  
  getCapacityInfo(vehicle: Vehicle): string {
    if (vehicle.specifications?.capacity) {
      return `${vehicle.specifications.capacity} kg`;
    }
    return 'N/A';
  }
  
  getFuelLevelInfo(vehicle: Vehicle): string {
    if (vehicle.fuelLevel !== undefined) {
      return `${vehicle.fuelLevel}%`;
    }
    return 'N/A';
  }
}