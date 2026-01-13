import { Component, Input, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { Vehicle, VehicleStatus, VehicleType, FuelType } from '../../models/vehicle.model';
import { Trip, TripStatus } from '../../models/trip.model';
import { GpsDataService } from '../../services/gps-data.service';
import { FilterService } from '../../services/filter.service';

@Component({
  selector: 'app-vehicles-list',
  templateUrl: './vehicles-list.component.html',
  styleUrls: ['./vehicles-list.component.scss']
})
export class VehiclesListComponent implements OnInit, OnDestroy {
  @Input() vehicles: Vehicle[] = [];
  @Input() isLoading: boolean = false;
  @Input() selectedVehicleId?: string;
  @Input() showFilters: boolean = true;
  
  @Output() vehicleSelected = new EventEmitter<Vehicle>();
  @Output() searchChanged = new EventEmitter<string>();
  
  searchTerm: string = '';
  statusFilter: VehicleStatus | 'all' = 'all';
  typeFilter: VehicleType | 'all' = 'all';
  fuelFilter: FuelType | 'all' = 'all';
  
  // Cache for trips
  private tripsCache = new Map<string, Trip>();
  
  // Subscriptions
  private subscriptions = new Subscription();
  
  // Enums for template
  VehicleStatus = VehicleStatus;
  VehicleType = VehicleType;
  FuelType = FuelType;
  TripStatus = TripStatus;
  
  constructor(
    private gpsDataService: GpsDataService,
    private filterService: FilterService
  ) {}
  
  ngOnInit() {
    // Load trips for vehicle association
    this.loadTripsData();
  }
  
  ngOnDestroy() {
    this.subscriptions.unsubscribe();
  }
  
  private loadTripsData() {
    const tripsSub = this.gpsDataService.getActiveTrips().subscribe(trips => {
      trips.forEach(trip => {
        this.tripsCache.set(trip.vehicleId, trip);
      });
    });
    
    this.subscriptions.add(tripsSub);
  }
  
  onVehicleClick(vehicle: Vehicle) {
    this.vehicleSelected.emit(vehicle);
  }
  
  onSearchChange(searchTerm: string) {
    this.searchTerm = searchTerm;
    this.searchChanged.emit(searchTerm);
  }
  
  onStatusFilterChange(status: VehicleStatus | 'all') {
    this.statusFilter = status;
  }
  
  onTypeFilterChange(type: VehicleType | 'all') {
    this.typeFilter = type;
  }
  
  onFuelFilterChange(fuel: FuelType | 'all') {
    this.fuelFilter = fuel;
  }
  
  getFilteredVehicles(): Vehicle[] {
    let filtered = [...this.vehicles];
    
    // Apply search filter
    if (this.searchTerm) {
      filtered = this.filterService.filterVehicles(filtered, this.searchTerm);
    }
    
    // Apply status filter
    if (this.statusFilter !== 'all') {
      filtered = filtered.filter(v => v.status === this.statusFilter);
    }
    
    // Apply type filter
    if (this.typeFilter !== 'all') {
      filtered = filtered.filter(v => v.type === this.typeFilter);
    }
    
    // Apply fuel filter
    if (this.fuelFilter !== 'all') {
      filtered = filtered.filter(v => v.fuelType === this.fuelFilter);
    }
    
    return filtered;
  }
  
  getLocationString(vehicle: Vehicle): string {
    if (!vehicle.currentLocation) return 'No GPS signal';
    
    return `${vehicle.currentLocation.lat.toFixed(6)}, ${vehicle.currentLocation.lng.toFixed(6)}`;
  }
  
  getLastUpdateTime(vehicle: Vehicle): string {
    if (!vehicle.lastUpdated) return 'Never updated';
    
    const updateTime = new Date(vehicle.lastUpdated);
    const now = new Date();
    const diffMs = now.getTime() - updateTime.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  }
  
  getStatusBadgeClass(status: VehicleStatus): string {
    switch (status) {
      case VehicleStatus.ON_TRIP: return 'badge-primary';
      case VehicleStatus.AVAILABLE: return 'badge-success';
      case VehicleStatus.MAINTENANCE: return 'badge-warning';
      case VehicleStatus.OFFLINE: return 'badge-secondary';
      case VehicleStatus.RESERVED: return 'badge-info';
      default: return 'badge-light';
    }
  }
  
  getStatusText(status: VehicleStatus): string {
    switch (status) {
      case VehicleStatus.ON_TRIP: return 'On Trip';
      case VehicleStatus.AVAILABLE: return 'Available';
      case VehicleStatus.MAINTENANCE: return 'Maintenance';
      case VehicleStatus.OFFLINE: return 'Offline';
      case VehicleStatus.RESERVED: return 'Reserved';
      default: return status;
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
  
  getFuelTypeText(fuelType: FuelType): string {
    switch (fuelType) {
      case FuelType.DIESEL: return 'Diesel';
      case FuelType.PETROL: return 'Petrol';
      case FuelType.CNG: return 'CNG';
      case FuelType.ELECTRIC: return 'Electric';
      case FuelType.HYBRID: return 'Hybrid';
      default: return fuelType;
    }
  }
  
  getSpeedIndicator(speed?: number): string {
    if (!speed || speed === 0) return 'Idle';
    if (speed < 20) return 'Slow';
    if (speed < 60) return 'Normal';
    if (speed < 100) return 'Fast';
    return 'Very Fast';
  }
  
  getSpeedColor(speed?: number): string {
    if (!speed || speed === 0) return '#95a5a6'; // Gray for idle
    if (speed < 20) return '#2ecc71'; // Green for slow
    if (speed < 60) return '#3498db'; // Blue for normal
    if (speed < 100) return '#f39c12'; // Orange for fast
    return '#e74c3c'; // Red for very fast
  }
  
  getCurrentTrip(vehicle: Vehicle): Trip | undefined {
    return this.tripsCache.get(vehicle.id);
  }
  
  isVehicleOnTrip(vehicle: Vehicle): boolean {
    return vehicle.status === VehicleStatus.ON_TRIP;
  }
  
  getVehicleIcon(type: VehicleType): string {
    switch (type) {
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
  
  getFuelIcon(fuelType: FuelType): string {
    switch (fuelType) {
      case FuelType.DIESEL: return 'fas fa-oil-can';
      case FuelType.PETROL: return 'fas fa-gas-pump';
      case FuelType.CNG: return 'fas fa-fire';
      case FuelType.ELECTRIC: return 'fas fa-bolt';
      case FuelType.HYBRID: return 'fas fa-gas-pump, fas fa-bolt';
      default: return 'fas fa-gas-pump';
    }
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
  
  getFuelLevelColor(fuelLevel?: number): string {
    if (!fuelLevel) return '#95a5a6';
    if (fuelLevel > 50) return '#2ecc71'; // Green
    if (fuelLevel > 25) return '#f39c12'; // Yellow/Orange
    return '#e74c3c'; // Red
  }
  
  getOdometerInfo(vehicle: Vehicle): string {
    if (vehicle.odometer) {
      if (vehicle.odometer >= 1000) {
        return `${(vehicle.odometer / 1000).toFixed(1)}k km`;
      }
      return `${vehicle.odometer} km`;
    }
    return 'N/A';
  }
  
  getMaintenanceStatus(vehicle: Vehicle): string {
    if (vehicle.status === VehicleStatus.MAINTENANCE) {
      return 'In Maintenance';
    }
    
    if (vehicle.nextServiceDate) {
      const nextService = new Date(vehicle.nextServiceDate);
      const today = new Date();
      const daysRemaining = Math.ceil((nextService.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysRemaining <= 0) {
        return 'Service Overdue';
      } else if (daysRemaining <= 7) {
        return `Service in ${daysRemaining} days`;
      }
    }
    
    return 'Service OK';
  }
  
  getMaintenanceColor(vehicle: Vehicle): string {
    if (vehicle.status === VehicleStatus.MAINTENANCE) {
      return '#e74c3c'; // Red
    }
    
    if (vehicle.nextServiceDate) {
      const nextService = new Date(vehicle.nextServiceDate);
      const today = new Date();
      const daysRemaining = Math.ceil((nextService.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysRemaining <= 0) {
        return '#e74c3c'; // Red
      } else if (daysRemaining <= 7) {
        return '#f39c12'; // Orange
      }
    }
    
    return '#2ecc71'; // Green
  }
  
  getDriverName(vehicle: Vehicle): string {
    const trip = this.getCurrentTrip(vehicle);
    if (trip) {
      return this.gpsDataService.getDriverName(trip.driverId);
    }
    return 'No driver assigned';
  }
  
  getTripInfo(vehicle: Vehicle): string {
    const trip = this.getCurrentTrip(vehicle);
    if (trip) {
      return `${trip.origin} → ${trip.destination}`;
    }
    return 'No active trip';
  }
  
  getAccuracyInfo(vehicle: Vehicle): string {
    if (vehicle.currentLocation?.accuracy) {
      return `±${vehicle.currentLocation.accuracy.toFixed(0)}m`;
    }
    return '';
  }
  
  isVehicleMoving(vehicle: Vehicle): boolean {
    return vehicle.speed ? vehicle.speed > 5 : false;
  }
  
  getHeadingIcon(heading?: number): string {
    if (heading === undefined) return 'fas fa-question-circle';
    
    // Convert heading to cardinal direction
    if (heading >= 337.5 || heading < 22.5) return 'fas fa-arrow-up';
    if (heading >= 22.5 && heading < 67.5) return 'fas fa-arrow-up-right';
    if (heading >= 67.5 && heading < 112.5) return 'fas fa-arrow-right';
    if (heading >= 112.5 && heading < 157.5) return 'fas fa-arrow-down-right';
    if (heading >= 157.5 && heading < 202.5) return 'fas fa-arrow-down';
    if (heading >= 202.5 && heading < 247.5) return 'fas fa-arrow-down-left';
    if (heading >= 247.5 && heading < 292.5) return 'fas fa-arrow-left';
    return 'fas fa-arrow-up-left'; // 292.5 - 337.5
  }
  
  getHeadingText(heading?: number): string {
    if (heading === undefined) return 'Unknown';
    
    // Convert heading to cardinal direction
    if (heading >= 337.5 || heading < 22.5) return 'North';
    if (heading >= 22.5 && heading < 67.5) return 'North East';
    if (heading >= 67.5 && heading < 112.5) return 'East';
    if (heading >= 112.5 && heading < 157.5) return 'South East';
    if (heading >= 157.5 && heading < 202.5) return 'South';
    if (heading >= 202.5 && heading < 247.5) return 'South West';
    if (heading >= 247.5 && heading < 292.5) return 'West';
    return 'North West'; // 292.5 - 337.5
  }
  
  // Sort vehicles by various criteria
  sortByStatus(): Vehicle[] {
    const statusOrder = [
      VehicleStatus.ON_TRIP,
      VehicleStatus.AVAILABLE,
      VehicleStatus.RESERVED,
      VehicleStatus.MAINTENANCE,
      VehicleStatus.OFFLINE
    ];
    
    return [...this.vehicles].sort((a, b) => {
      const aIndex = statusOrder.indexOf(a.status);
      const bIndex = statusOrder.indexOf(b.status);
      return aIndex - bIndex;
    });
  }
  
  sortByLastUpdated(descending: boolean = true): Vehicle[] {
    return [...this.vehicles].sort((a, b) => {
      const aTime = new Date(a.lastUpdated || 0).getTime();
      const bTime = new Date(b.lastUpdated || 0).getTime();
      return descending ? bTime - aTime : aTime - bTime;
    });
  }
  
  sortByOdometer(descending: boolean = false): Vehicle[] {
    return [...this.vehicles].sort((a, b) => {
      const aOdo = a.odometer || 0;
      const bOdo = b.odometer || 0;
      return descending ? bOdo - aOdo : aOdo - bOdo;
    });
  }
  
  // Get vehicles that need attention
  getAttentionRequiredVehicles(): Vehicle[] {
    return this.vehicles.filter(vehicle => {
      // Vehicles in maintenance
      if (vehicle.status === VehicleStatus.MAINTENANCE) return true;
      
      // Vehicles with low fuel
      if (vehicle.fuelLevel !== undefined && vehicle.fuelLevel < 20) return true;
      
      // Vehicles with overdue service
      if (vehicle.nextServiceDate) {
        const nextService = new Date(vehicle.nextServiceDate);
        const today = new Date();
        return nextService.getTime() <= today.getTime();
      }
      
      // Vehicles offline for too long
      if (vehicle.status === VehicleStatus.OFFLINE && vehicle.lastUpdated) {
        const lastUpdate = new Date(vehicle.lastUpdated);
        const now = new Date();
        const hoursOffline = (now.getTime() - lastUpdate.getTime()) / (1000 * 60 * 60);
        return hoursOffline > 24;
      }
      
      return false;
    });
  }
  
  // Get available vehicles with capacity
  getAvailableVehiclesWithCapacity(minCapacity: number = 0): Vehicle[] {
    return this.vehicles.filter(vehicle => {
      if (vehicle.status !== VehicleStatus.AVAILABLE) return false;
      if (!vehicle.specifications?.capacity) return false;
      return vehicle.specifications.capacity >= minCapacity;
    });
  }
}