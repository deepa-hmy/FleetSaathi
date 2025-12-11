import { Component, Input, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { Trip, TripStatus } from '../../models/trip.model';
import { Vehicle } from '../../models/vehicle.model';
import { Driver } from '../../models/driver.model';
import { GpsDataService } from '../../services/gps-data.service';

@Component({
  selector: 'app-trips-list',
  templateUrl: './trips-list.component.html',
  styleUrls: ['./trips-list.component.scss']
})
export class TripsListComponent implements OnInit, OnDestroy {
  @Input() trips: Trip[] = [];
  @Input() isLoading: boolean = false;
  @Input() selectedTripId?: string;
  
  @Output() tripSelected = new EventEmitter<Trip>();
  @Output() searchChanged = new EventEmitter<string>();
  
  searchTerm: string = '';
  
  // Cache for vehicle and driver names
  private vehiclesCache = new Map<string, Vehicle>();
  private driversCache = new Map<string, Driver>();
  
  // Subscriptions
  private subscriptions = new Subscription();
  
  // Enum for template
  TripStatus = TripStatus;
  
  constructor(private gpsDataService: GpsDataService) {}
  
  ngOnInit() {
    // Pre-load vehicle and driver data for better performance
    this.loadReferenceData();
  }
  
  ngOnDestroy() {
    this.subscriptions.unsubscribe();
  }
  
  private loadReferenceData() {
    // Load vehicles
    const vehiclesSub = this.gpsDataService.getAllVehicles().subscribe(vehicles => {
      vehicles.forEach(vehicle => {
        this.vehiclesCache.set(vehicle.id, vehicle);
      });
    });
    
    // Load drivers
    const driversSub = this.gpsDataService.getAllDrivers().subscribe(drivers => {
      drivers.forEach(driver => {
        this.driversCache.set(driver.id, driver);
      });
    });
    
    this.subscriptions.add(vehiclesSub);
    this.subscriptions.add(driversSub);
  }
  
  onTripClick(trip: Trip) {
    this.tripSelected.emit(trip);
  }
  
  onSearchChange(searchTerm: string) {
    this.searchTerm = searchTerm;
    this.searchChanged.emit(searchTerm);
  }
  
  filterTrips(status: TripStatus) {
    this.searchChanged.emit(status);
  }
  
  onSearchInputChange(event: Event) {
    const input = event.target as HTMLInputElement;
    this.searchTerm = input.value;
    this.searchChanged.emit(input.value);
  }
  
  getVehicleName(trip: Trip): string {
    const vehicle = this.vehiclesCache.get(trip.vehicleId);
    if (vehicle) {
      return vehicle.registrationNumber || `Vehicle ${trip.vehicleId.substring(0, 4)}...`;
    }
    return this.gpsDataService.getVehicleName(trip.vehicleId);
  }
  
  getDriverName(trip: Trip): string {
    const driver = this.driversCache.get(trip.driverId);
    if (driver) {
      return driver.name || `Driver ${trip.driverId.substring(0, 4)}...`;
    }
    return this.gpsDataService.getDriverName(trip.driverId);
  }
  
  getProgressPercentage(trip: Trip): number {
    if (trip.progress !== undefined) return trip.progress;
    
    const startTime = trip.startTime || trip.scheduledStartTime;
    const endTime = trip.estimatedEndTime || trip.scheduledEndTime;
    
    if (!startTime || !endTime) return 0;
    
    const start = new Date(startTime).getTime();
    const end = new Date(endTime).getTime();
    const now = Date.now();
    
    if (now >= end) return 100;
    if (now <= start) return 0;
    
    const totalDuration = end - start;
    const elapsed = now - start;
    
    return Math.min(100, Math.max(0, (elapsed / totalDuration) * 100));
  }
  
  getTimeRemaining(trip: Trip): string {
    const endTime = trip.estimatedEndTime || trip.scheduledEndTime;
    if (!endTime) return 'N/A';
    
    const remainingMs = new Date(endTime).getTime() - Date.now();
    
    if (remainingMs <= 0) {
      return trip.status === TripStatus.COMPLETED ? 'Completed' : 'Overdue';
    }
    
    const days = Math.floor(remainingMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor((remainingMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
    
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  }
  
  getStatusBadgeClass(status: TripStatus): string {
    switch (status) {
      case TripStatus.IN_PROGRESS: return 'badge-primary';
      case TripStatus.COMPLETED: return 'badge-success';
      case TripStatus.CANCELLED: return 'badge-danger';
      case TripStatus.DELAYED: return 'badge-warning';
      case TripStatus.PENDING: return 'badge-secondary';
      case TripStatus.ASSIGNED: return 'badge-info';
      default: return 'badge-secondary';
    }
  }
  
  getStatusText(status: TripStatus): string {
    switch (status) {
      case TripStatus.IN_PROGRESS: return 'In Progress';
      case TripStatus.COMPLETED: return 'Completed';
      case TripStatus.CANCELLED: return 'Cancelled';
      case TripStatus.DELAYED: return 'Delayed';
      case TripStatus.PENDING: return 'Pending';
      case TripStatus.ASSIGNED: return 'Assigned';
      default: return status;
    }
  }
  
  getCustomerInfo(trip: Trip): string {
    if (trip.customerName) {
      return trip.customerContact 
        ? `${trip.customerName} (${trip.customerContact})`
        : trip.customerName;
    }
    return 'No customer info';
  }
  
  getCargoInfo(trip: Trip): string {
    if (trip.cargoDetails) {
      const { type, weight, units } = trip.cargoDetails;
      let info = `${type} - ${weight}kg`;
      if (units > 1) info += ` (${units} units)`;
      return info;
    }
    return 'No cargo info';
  }
  
  getFormattedDate(date: Date | string | undefined): string {
    if (!date) return 'N/A';
    
    const d = new Date(date);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }
  
  getFormattedTime(date: Date | string | undefined): string {
    if (!date) return 'N/A';
    
    const d = new Date(date);
    return d.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }
  
  getFormattedDateTime(date: Date | string | undefined): string {
    if (!date) return 'N/A';
    
    const d = new Date(date);
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
  
  getDelayInfo(trip: Trip): string | null {
    if (trip.isDelayed && trip.delayMinutes) {
      return `Delayed by ${trip.delayMinutes} minutes`;
    }
    return null;
  }
  
  getDistanceInfo(trip: Trip): string {
    if (trip.distance) {
      if (trip.distance < 1) {
        return `${(trip.distance * 1000).toFixed(0)} m`;
      }
      return `${trip.distance.toFixed(1)} km`;
    }
    return 'N/A';
  }
  
  getDurationInfo(trip: Trip): string {
    if (trip.estimatedDuration) {
      const hours = Math.floor(trip.estimatedDuration / 60);
      const minutes = trip.estimatedDuration % 60;
      
      if (hours > 0) {
        return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
      }
      return `${minutes}m`;
    }
    return 'N/A';
  }
  
  getActualDurationInfo(trip: Trip): string {
    if (trip.actualDuration) {
      const hours = Math.floor(trip.actualDuration / 60);
      const minutes = trip.actualDuration % 60;
      
      if (hours > 0) {
        return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
      }
      return `${minutes}m`;
    }
    return 'N/A';
  }
  
  isTripActive(trip: Trip): boolean {
    return trip.status === TripStatus.IN_PROGRESS || 
           trip.status === TripStatus.DELAYED ||
           trip.status === TripStatus.ASSIGNED;
  }
  
  isTripCompleted(trip: Trip): boolean {
    return trip.status === TripStatus.COMPLETED;
  }
  
  isTripCancelled(trip: Trip): boolean {
    return trip.status === TripStatus.CANCELLED;
  }
  
  hasStops(trip: Trip): boolean {
    return trip.stops && trip.stops.length > 0;
  }
  
  getStopsCount(trip: Trip): number {
    return trip.stops ? trip.stops.length : 0;
  }
  
  // Sort trips by various criteria
  sortByStatus(): Trip[] {
    const statusOrder = [
      TripStatus.IN_PROGRESS,
      TripStatus.DELAYED,
      TripStatus.ASSIGNED,
      TripStatus.PENDING,
      TripStatus.COMPLETED,
      TripStatus.CANCELLED
    ];
    
    return [...this.trips].sort((a, b) => {
      const aIndex = statusOrder.indexOf(a.status);
      const bIndex = statusOrder.indexOf(b.status);
      return aIndex - bIndex;
    });
  }
  
  sortByStartTime(descending: boolean = false): Trip[] {
    return [...this.trips].sort((a, b) => {
      const aTime = this.getDateTimestamp(a.startTime || a.scheduledStartTime);
      const bTime = this.getDateTimestamp(b.startTime || b.scheduledStartTime);
      return descending ? bTime - aTime : aTime - bTime;
    });
  }
  
  sortByEndTime(descending: boolean = false): Trip[] {
    return [...this.trips].sort((a, b) => {
      const aTime = this.getDateTimestamp(a.estimatedEndTime || a.scheduledEndTime);
      const bTime = this.getDateTimestamp(b.estimatedEndTime || b.scheduledEndTime);
      return descending ? bTime - aTime : aTime - bTime;
    });
  }
  
  // Helper method to safely get timestamp from date
  private getDateTimestamp(date: Date | string | undefined): number {
    if (!date) return 0;
    return new Date(date).getTime();
  }
  
  // Filter trips by status
  filterByStatus(status: TripStatus | TripStatus[]): Trip[] {
    if (Array.isArray(status)) {
      return this.trips.filter(trip => status.includes(trip.status));
    }
    return this.trips.filter(trip => trip.status === status);
  }
  
  // Get active trips
  getActiveTrips(): Trip[] {
    return this.filterByStatus([
      TripStatus.IN_PROGRESS,
      TripStatus.DELAYED,
      TripStatus.ASSIGNED
    ]);
  }
  
  // Get upcoming trips
  getUpcomingTrips(): Trip[] {
    return this.trips.filter(trip => {
      const startTime = this.getDateTimestamp(trip.startTime || trip.scheduledStartTime);
      const now = Date.now();
      return startTime > now && trip.status === TripStatus.PENDING;
    });
  }
  
  // Get trips that need attention (delayed or nearing deadline)
  getAttentionRequiredTrips(): Trip[] {
    const now = Date.now();
    return this.trips.filter(trip => {
      // Delayed trips
      if (trip.status === TripStatus.DELAYED) return true;
      
      // Trips nearing deadline (within 1 hour)
      const endTime = this.getDateTimestamp(trip.estimatedEndTime || trip.scheduledEndTime);
      const timeRemaining = endTime - now;
      return timeRemaining > 0 && timeRemaining <= 60 * 60 * 1000;
    });
  }
}