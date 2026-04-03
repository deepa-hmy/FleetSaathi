import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Observable, Subject, BehaviorSubject } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface SocketMessage {
  type: string;
  [key: string]: any;
}

export interface VehicleUpdate {
  vehicleId: string;
  data: {
    location: {
      lat: number;
      lng: number;
    };
    speed: number;
    heading: number;
    timestamp: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class SocketService {
  private socket: Socket | null = null;
  private connectionStatus = new BehaviorSubject<boolean>(false);
  private messages = new Subject<SocketMessage>();
  
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 2000;
  private gaveUpReconnecting = false;
  private connectionErrorLogged = false;
  
  constructor() {
    // Lazy init: socket is created only when reconnect() is called (e.g. when Control Center is opened).
    // This avoids connection errors and console noise when the real-time server (port 5004) is not running.
  }
  
  private initializeSocket(): void {
    if (this.socket) return;
    try {
      this.gaveUpReconnecting = false;
      this.connectionErrorLogged = false;
      this.socket = io(environment.wsUrl, {
        reconnection: true,
        reconnectionAttempts: this.maxReconnectAttempts,
        reconnectionDelay: this.reconnectDelay,
        timeout: 10000,
        transports: ['websocket', 'polling']
      });
      this.setupSocketListeners();
    } catch (error) {
      console.warn('WebSocket init failed (real-time server may be offline):', (error as Error).message);
    }
  }
  
  private setupSocketListeners(): void {
    if (!this.socket) return;
    
    // Connection established
    this.socket.on('connect', () => {
      console.log('✅ WebSocket connected:', this.socket?.id);
      this.reconnectAttempts = 0;
      this.connectionStatus.next(true);
      this.authenticate();
    });
    
    // Connection error
    this.socket.on('connect_error', (error) => {
      this.connectionStatus.next(false);
      if (!this.connectionErrorLogged) {
        this.connectionErrorLogged = true;
        console.warn(
          'Real-time server unavailable (' + environment.wsUrl + '). ' +
          'Control Center live updates will be off. Start the backend on port 5004 if needed.'
        );
      }
      this.handleReconnection();
    });
    
    // Disconnected
    this.socket.on('disconnect', (reason) => {
      console.log('🔌 WebSocket disconnected:', reason);
      this.connectionStatus.next(false);
      
      if (reason === 'io server disconnect') {
        // Server disconnected, try to reconnect
        this.socket?.connect();
      }
    });
    
    // Reconnection attempt (no log spam)
    this.socket.on('reconnect_attempt', (attempt) => {
      this.reconnectAttempts = attempt;
    });
    
    // Reconnection failed
    this.socket.on('reconnect_failed', () => {
      this.gaveUpReconnecting = true;
      this.connectionStatus.next(false);
    });
    
    // Custom events
    this.socket.on('connection_established', (data) => {
      console.log('🔗 Connection established:', data);
    });
    
    this.socket.on('authentication_success', (data) => {
      console.log('🔐 Authentication successful:', data);
    });
    
    this.socket.on('subscription_confirmed', (data) => {
      console.log('📡 Subscription confirmed:', data);
    });
    
    this.socket.on('telemetry_update', (data: VehicleUpdate) => {
      this.messages.next({
        type: 'vehicle_update',
        ...data
      });
    });
    
    this.socket.on('vehicle_update', (data: VehicleUpdate) => {
      this.messages.next({
        type: 'vehicle_update',
        ...data
      });
    });
    
    // Ping/Pong for connection monitoring
    this.socket.on('pong', (data) => {
      console.log('🏓 Pong received:', data);
    });
    
    // Error messages
    this.socket.on('error', (error) => {
      console.error('WebSocket error:', error);
      this.messages.next({
        type: 'error',
        error
      });
    });
  }
  
  private authenticate(): void {
    if (!this.socket) return;
    
    // For demo, use a mock user ID
    // In production, use actual authentication token
    const authData = {
      userId: 'demo_user',
      token: 'demo_token',
      timestamp: new Date().toISOString()
    };
    
    this.socket.emit('authenticate', authData);
  }
  
  private handleReconnection(): void {
    if (this.gaveUpReconnecting || (this.reconnectAttempts >= this.maxReconnectAttempts)) {
      return;
    }
    const delay = this.reconnectDelay * (this.reconnectAttempts + 1);
    setTimeout(() => {
      if (this.socket && !this.socket.connected && !this.gaveUpReconnecting) {
        this.socket.connect();
      }
    }, delay);
  }
  
  // ===================== PUBLIC API =====================
  
  /**
   * Subscribe to vehicle updates
   */
  subscribeToVehicle(vehicleId: string): void {
    if (!this.socket || !this.socket.connected) {
      console.warn('Cannot subscribe: WebSocket not connected');
      return;
    }
    
    this.socket.emit('subscribe_vehicle', { vehicleId });
    console.log(`📡 Subscribed to vehicle: ${vehicleId}`);
  }
  
  /**
   * Unsubscribe from vehicle updates
   */
  unsubscribeFromVehicle(vehicleId: string): void {
    if (!this.socket || !this.socket.connected) {
      console.warn('Cannot unsubscribe: WebSocket not connected');
      return;
    }
    
    this.socket.emit('unsubscribe_vehicle', { vehicleId });
    console.log(`📡 Unsubscribed from vehicle: ${vehicleId}`);
  }
  
  /**
   * Get connection status observable
   */
  getConnectionStatus(): Observable<boolean> {
    return this.connectionStatus.asObservable();
  }
  
  /**
   * Get messages observable
   */
  getMessages(): Observable<SocketMessage> {
    return this.messages.asObservable();
  }
  
  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.socket?.connected || false;
  }
  
  /**
   * Get socket ID
   */
  getSocketId(): string | null {
    return this.socket?.id || null;
  }
  
  /**
   * Send ping to server
   */
  ping(): void {
    if (!this.socket || !this.socket.connected) {
      console.warn('Cannot ping: WebSocket not connected');
      return;
    }
    
    this.socket.emit('ping', { timestamp: Date.now() });
  }
  
  /**
   * Connect or reconnect. Call this when Control Center needs real-time updates.
   * Socket is created only if environment.realTimeSocketEnabled is true (avoids 5004 errors when backend is not running).
   */
  reconnect(): void {
    if ((environment as any).realTimeSocketEnabled !== true) {
      return;
    }
    if (!this.socket) {
      this.initializeSocket();
    } else if (!this.socket.connected && !this.gaveUpReconnecting) {
      this.reconnectAttempts = 0;
      this.connectionErrorLogged = false;
      this.socket.connect();
    }
  }
  
  /**
   * Disconnect manually
   */
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      console.log('WebSocket disconnected manually');
    }
  }
  
  /**
   * Send custom event
   */
  sendEvent(event: string, data: any): void {
    if (!this.socket || !this.socket.connected) {
      console.warn(`Cannot send event ${event}: WebSocket not connected`);
      return;
    }
    
    this.socket.emit(event, data);
  }
}