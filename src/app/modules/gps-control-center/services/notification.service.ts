// services/notification.service.ts
import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

import { Trip, TripStatus } from '../models/trip.model';
import { Vehicle, VehicleStatus } from '../models/vehicle.model';

export interface Notification {
  id: string;
  type: 'trip' | 'vehicle' | 'driver' | 'system';
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  data?: any;
  priority: 'low' | 'medium' | 'high';
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private notificationsSubject = new BehaviorSubject<Notification[]>([]);
  notifications$ = this.notificationsSubject.asObservable();
  
  constructor() {
    this.loadStoredNotifications();
  }
  
  private loadStoredNotifications(): void {
    const stored = localStorage.getItem('gps_notifications');
    if (stored) {
      const notifications = JSON.parse(stored);
      this.notificationsSubject.next(notifications);
    }
  }
  
  private saveNotifications(): void {
    localStorage.setItem('gps_notifications', 
      JSON.stringify(this.notificationsSubject.value));
  }
  
  addNotification(notification: Omit<Notification, 'id' | 'timestamp' | 'read'>): void {
    const newNotification: Notification = {
      ...notification,
      id: this.generateId(),
      timestamp: new Date(),
      read: false
    };
    
    const current = this.notificationsSubject.value;
    this.notificationsSubject.next([newNotification, ...current]);
    this.saveNotifications();
  }
  
  addTripNotification(trip: Trip, event: 'started' | 'delayed' | 'completed' | 'cancelled'): void {
    let title = '';
    let message = '';
    let priority: 'low' | 'medium' | 'high' = 'medium';
    
    switch (event) {
      case 'started':
        title = `Trip Started: ${trip.tripNumber}`;
        message = `Trip from ${trip.origin} to ${trip.destination} has started`;
        priority = 'low';
        break;
      case 'delayed':
        title = `Trip Delayed: ${trip.tripNumber}`;
        message = `Trip from ${trip.origin} is delayed by ${trip.delayMinutes} minutes`;
        priority = 'high';
        break;
      case 'completed':
        title = `Trip Completed: ${trip.tripNumber}`;
        message = `Trip to ${trip.destination} has been completed`;
        priority = 'low';
        break;
      case 'cancelled':
        title = `Trip Cancelled: ${trip.tripNumber}`;
        message = `Trip from ${trip.origin} has been cancelled`;
        priority = 'high';
        break;
    }
    
    this.addNotification({
      type: 'trip',
      title,
      message,
      priority,
      data: { tripId: trip.id }
    });
  }
  
  addVehicleNotification(vehicle: Vehicle, event: 'maintenance' | 'low_fuel' | 'offline'): void {
    let title = '';
    let message = '';
    let priority: 'low' | 'medium' | 'high' = 'medium';
    
    switch (event) {
      case 'maintenance':
        title = `Vehicle Maintenance: ${vehicle.registrationNumber}`;
        message = `${vehicle.model} is due for maintenance`;
        priority = 'medium';
        break;
      case 'low_fuel':
        title = `Low Fuel: ${vehicle.registrationNumber}`;
        message = `${vehicle.model} fuel level is low (${vehicle.fuelLevel}%)`;
        priority = 'medium';
        break;
      case 'offline':
        title = `Vehicle Offline: ${vehicle.registrationNumber}`;
        message = `${vehicle.model} has been offline for more than 1 hour`;
        priority = 'high';
        break;
    }
    
    this.addNotification({
      type: 'vehicle',
      title,
      message,
      priority,
      data: { vehicleId: vehicle.id }
    });
  }
  
  markAsRead(notificationId: string): void {
    const current = this.notificationsSubject.value;
    const updated = current.map(notif => 
      notif.id === notificationId ? { ...notif, read: true } : notif
    );
    this.notificationsSubject.next(updated);
    this.saveNotifications();
  }
  
  markAllAsRead(): void {
    const current = this.notificationsSubject.value;
    const updated = current.map(notif => ({ ...notif, read: true }));
    this.notificationsSubject.next(updated);
    this.saveNotifications();
  }
  
  clearAll(): void {
    this.notificationsSubject.next([]);
    localStorage.removeItem('gps_notifications');
  }
  
  getUnreadCount(): number {
    return this.notificationsSubject.value.filter(n => !n.read).length;
  }
  
  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }
}