// map-viewer.component.ts - FIXED VERSION
import { 
  Component, 
  OnInit, 
  AfterViewInit, 
  OnDestroy, 
  Input, 
  Output, 
  EventEmitter,
  ElementRef,
  ViewChild,
  HostListener,
  SimpleChanges,
  OnChanges,
  ChangeDetectorRef
} from '@angular/core';
import { Subscription, firstValueFrom, interval } from 'rxjs';

// Import model interfaces
import { Vehicle, VehicleStatus, VehicleType, VehicleLocation } from '../../models/vehicle.model';
import { Driver, DriverStatus } from '../../models/driver.model';
import { Trip, TripStatus } from '../../models/trip.model';
import { Jt1078Service } from '../../services/jt1078.service';
import { MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { VideoDialogComponent } from 'src/app/shared/components/video-dialog/video-dialog.component';
import { environment } from 'src/environments/environment';

// Create a compatible Dashcam interface
export interface Dashcam {
  id: string;
  vehicleId: string;
  vehicleName: string;
  snapshotUrl?: string;
  streamUrl?: string;
  isLive: boolean;
  lastUpdate: Date;
  currentLocation: {
    lat: number;
    lng: number;
  };
}

interface MapMarker {
  id: string;
  type: 'vehicle' | 'driver' | 'dashcam';
  position: google.maps.LatLng;
  element: HTMLElement;
  data: any;
  advancedMarker?: any; // Store reference to AdvancedMarkerElement
}


interface TripRoute {
  trip: Trip;
  polyline?: google.maps.Polyline;
  originMarker?: google.maps.marker.AdvancedMarkerElement;
  destinationMarker?: google.maps.marker.AdvancedMarkerElement;
  waypointMarkers?: google.maps.marker.AdvancedMarkerElement[];
}


// Add these new interfaces at the top
interface NavigationRoute {
  trip: Trip;
  route: google.maps.DirectionsRoute;
  polyline: google.maps.Polyline;
  originMarker: google.maps.marker.AdvancedMarkerElement;
  destinationMarker: google.maps.marker.AdvancedMarkerElement;
  waypointMarkers: google.maps.marker.AdvancedMarkerElement[];
  vehicleMarker?: google.maps.marker.AdvancedMarkerElement;
  driverMarker?: google.maps.marker.AdvancedMarkerElement;
  distanceCovered: number;
  remainingDistance: number;
  eta?: Date;
  progressPercentage: number;
  directionsRenderer?: google.maps.DirectionsRenderer;
}

interface NavigationInfo {
  totalDistance: number;
  distanceCovered: number;
  remainingDistance: number;
  eta?: Date;
  progress: number;
  currentSpeed?: number;
}

@Component({
  selector: 'app-map-viewer',
  templateUrl: './map-viewer.component.html',
  styleUrls: ['./map-viewer.component.scss'],
  host: {
    'class': 'app-map-viewer',
    'style': 'display: block; width: 100%; height: 100%;'
  }
})
export class MapViewerComponent implements OnInit, AfterViewInit, OnDestroy, OnChanges {
  @ViewChild('mapContainer') mapContainer!: ElementRef<HTMLDivElement>;
  @ViewChild('mapElement') mapElement!: ElementRef<HTMLDivElement>;

  // Input Properties
  @Input() vehicles: Vehicle[] = [];
  @Input() drivers: Driver[] = [];
  @Input() trips: Trip[] = [];
  @Input() dashcams: Dashcam[] = [];
  @Input() selectedVehicle?: Vehicle;
  @Input() selectedDriver?: Driver;
  @Input() selectedTrip?: Trip;
  @Input() showAllVehicles = false;
  @Input() apiKey = ''; // Google Maps API Key
  @Input() center: { lat: number; lng: number } = { lat: 28.6139, lng: 77.2090 };
  @Input() zoom = 12;
  @Input() mapId: string = 'fleet_map'; // Add mapId for advanced features

  // Output Events
  @Output() vehicleSelect = new EventEmitter<Vehicle | undefined>();
  @Output() driverSelect = new EventEmitter<Driver | undefined>();
  @Output() tripSelect = new EventEmitter<Trip | undefined>();
  @Output() dashcamSelect = new EventEmitter<Dashcam | undefined>();
  @Output() mapClick = new EventEmitter<google.maps.MapMouseEvent>();
  @Output() mapReady = new EventEmitter<boolean>();
  @Output() viewChanged = new EventEmitter<{ center: { lat: number; lng: number }; zoom: number }>();

  // Map State
  private map!: google.maps.Map;
  private markers: MapMarker[] = [];
  private routes: google.maps.Polyline[] = [];
  private trafficLayer?: google.maps.TrafficLayer;
  private mapClickListener?: google.maps.MapsEventListener;
  private boundsListener?: google.maps.MapsEventListener;

  private currentTripRoute?: TripRoute;
private activeTripRoutes: TripRoute[] = [];

private navigationRoutes: Map<string, NavigationRoute> = new Map();
private directionsService?: google.maps.DirectionsService;
private activeNavigationRoute?: NavigationRoute;
private navigationUpdateInterval?: any;
private routeUpdateSubscription?: Subscription;
  
  // UI State
  showTraffic = false;
  showSatellite = false;
  showVehicles = true;
  showTrips = true;
  showDashcams = true;
  selectedItem?: Vehicle | Driver | Trip | Dashcam;
  hoveredDashcam?: Dashcam;
  dashcamPreviewX = 0;
  dashcamPreviewY = 0;
  isLoading = true;
  isMapReady = false;
  hasGoogleMaps = false;
  mapWidth = 0;
  mapHeight = 0;
  loadAttempts = 0;
  maxLoadAttempts = 3;
  
  // Map Settings
  private mapStyles = [
    {
      featureType: 'all',
      elementType: 'geometry',
      stylers: [{ color: '#f5f5f5' }]
    },
    {
      featureType: 'all',
      elementType: 'labels.text.fill',
      stylers: [{ color: '#616161' }]
    },
    {
      featureType: 'poi',
      elementType: 'labels',
      stylers: [{ visibility: 'off' }]
    },
    {
      featureType: 'transit',
      elementType: 'labels',
      stylers: [{ visibility: 'off' }]
    }
  ];

  // Subscriptions
  private updateSubscription?: Subscription;
  private resizeObserver?: ResizeObserver;

  constructor(private cdr: ChangeDetectorRef, private jtService: Jt1078Service,  public dialog: MatDialog) {
    try {
      this.jtService.constructorLog();
    } catch (e) {
      console.warn('Failed to log Jt1078Service base', e);
    }
  }

  ngOnInit() {
    this.checkGoogleMaps();
    this.initializeMapLoader();
  }

  ngAfterViewInit() {
    this.checkElementDimensions();
    
    // Use setTimeout to ensure DOM is ready
    setTimeout(() => {
      this.loadGoogleMap();
    }, 100);

    // Set up resize observer
    this.setupResizeObserver();
  }

  ngOnChanges(changes: SimpleChanges) {
    // Debug dimensions on changes
    this.checkElementDimensions();

    if (changes['vehicles'] && this.map) {
      this.updateVehicleMarkers();
    }
    
    if (changes['drivers'] && this.map) {
      this.updateDriverMarkers();
    }
    
    if (changes['trips'] && this.map) {
      this.updateTripRoutes();
    }
    
    if (changes['dashcams'] && this.map) {
      this.updateDashcamMarkers();
    }
    
    if (changes['selectedVehicle'] || changes['selectedDriver'] || changes['selectedTrip']) {
      this.handleSelectionChange();
    }
    
    if (changes['showAllVehicles'] && this.map) {
   
      setTimeout(() => this.fitToBounds(), 100);
    }

    if ((changes['center'] || changes['zoom']) && this.map) {
      setTimeout(() => {
        this.map.setCenter(this.center);
        this.map.setZoom(this.zoom);
      }, 50);
    }
  }

  ngOnDestroy() {
    this.updateSubscription?.unsubscribe();
    if (this.mapClickListener) {
      google.maps.event.removeListener(this.mapClickListener);
    }
    if (this.boundsListener) {
      google.maps.event.removeListener(this.boundsListener);
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    
    // Clean up markers
    this.markers.forEach(marker => {
      if (marker.advancedMarker) {
        marker.advancedMarker.map = null;
      }
      marker.element.remove();
    });
    this.markers = [];
    
    // Clean up routes
    this.routes.forEach(route => route.setMap(null));
    this.routes = [];

    // Clear trip route animations
  if (this.currentTripRoute?.polyline && (this.currentTripRoute.polyline as any)._animationInterval) {
    clearInterval((this.currentTripRoute.polyline as any)._animationInterval);
  }
  
  this.activeTripRoutes.forEach(route => {
    if (route.polyline && (route.polyline as any)._animationInterval) {
      clearInterval((route.polyline as any)._animationInterval);
    }
  });

  this.clearAllNavigationRoutes();
  
  if (this.routeUpdateSubscription) {
    this.routeUpdateSubscription.unsubscribe();
  }
  }


  //  method to handle selection from parent component
// Add this method to handle selection from parent component
public handleSelection(selection: any): void {
  if (selection.type === 'trip' && selection.data) {
    this.plotTripRoute(selection.data);
  } else if (selection.type === 'vehicle' && selection.data) {
    const vehicle = selection.data;
    if (vehicle.status === VehicleStatus.ON_TRIP) {
      this.plotActiveTripRoute(vehicle);
    } else {
      this.clearTripRoutes();
      // Center on vehicle location if not on trip
      if (vehicle.currentLocation) {
        this.centerOnLocation(
          vehicle.currentLocation.lat,
          vehicle.currentLocation.lng,
          16,'vehicle'
        );
      }
    }
  } else if (selection.type === 'driver' && selection.data) {
    const driver = selection.data;
    if (driver.status === DriverStatus.ON_TRIP) {
      this.plotActiveTripRoute(undefined, driver);
    } else {
      this.clearTripRoutes();
      // Center on driver location if not on trip
      if (driver.currentLocation) {
        this.centerOnLocation(
          driver.currentLocation.lat,
          driver.currentLocation.lng,
          16,'driver'
        );
      }
    }
  } else if (selection.type === 'all') {
    this.clearTripRoutes();
    this.showAllVehicles = true;
    this.updateVehicleMarkers();
    this.updateDriverMarkers();
    setTimeout(() => this.fitToBounds(), 100);
  } else if (selection.type === 'none') {
    this.clearTripRoutes();
  }
}

  // ========== DEBUG HELPER METHODS ==========
  private checkGoogleMaps(): void {
    this.hasGoogleMaps = !!(window.google?.maps);
    console.log('Google Maps available:', this.hasGoogleMaps);
  }

  public checkElementDimensions(): void {
    if (this.mapElement?.nativeElement) {
      const rect = this.mapElement.nativeElement.getBoundingClientRect();
      this.mapWidth = Math.round(rect.width);
      this.mapHeight = Math.round(rect.height);
      console.log('Map element dimensions:', this.mapWidth, 'x', this.mapHeight);
    }
  }

  private setupResizeObserver(): void {
    if ('ResizeObserver' in window && this.mapContainer?.nativeElement) {
      this.resizeObserver = new ResizeObserver(() => {
        if (this.map) {
          setTimeout(() => {
            google.maps.event.trigger(this.map, 'resize');
            console.log('Map resized due to container change');
          }, 100);
        }
        this.checkElementDimensions();
      });
      
      this.resizeObserver.observe(this.mapContainer.nativeElement);
    }
  }

  // ========== PUBLIC METHODS FOR DEBUGGING ==========
  forceLoadMap(): void {
    console.log('Force loading map...');
    this.isLoading = true;
    this.isMapReady = false;
    this.loadAttempts = 0;
    this.loadGoogleMap();
  }

  retryLoadMap(): void {
    console.log('Retrying map load...');
    this.isLoading = true;
    this.loadGoogleMap();
  }

  refreshMap(): void {
    if (this.map) {
      google.maps.event.trigger(this.map, 'resize');
      this.map.setCenter(this.center);
      this.map.setZoom(this.zoom);
      console.log('Map refreshed');
    }
  }

  // ========== MAP INITIALIZATION ==========
  private initializeMapLoader() {
    // Start periodic updates for markers
    this.updateSubscription = interval(5000).subscribe(() => {
      if (this.map && this.isMapReady) {
        this.updateMarkerPositions();
      }
    });
  }

  private async loadGoogleMap() {
    this.loadAttempts++;
    console.log(`Loading Google Map (attempt ${this.loadAttempts}/${this.maxLoadAttempts})`);

    // Check if max attempts reached
    if (this.loadAttempts > this.maxLoadAttempts) {
      console.error('Max load attempts reached');
      this.isLoading = false;
      this.cdr.detectChanges();
      return;
    }

    // Check element exists and has dimensions
    if (!this.mapElement?.nativeElement) {
      console.error('Map element not found in DOM');
      this.isLoading = false;
      this.cdr.detectChanges();
      return;
    }

    this.checkElementDimensions();

    // Check if element has dimensions
    if (this.mapWidth === 0 || this.mapHeight === 0) {
      console.warn('Map element has zero dimensions, retrying in 500ms');
      setTimeout(() => this.loadGoogleMap(), 500);
      return;
    }

    try {
      await this.waitForGoogleMaps();
      await this.initializeMap();
    } catch (error) {
      console.error('Error loading Google Maps:', error);
      this.isLoading = false;
      this.isMapReady = false;
      this.cdr.detectChanges();
      
      // Retry if needed
      if (this.loadAttempts < this.maxLoadAttempts) {
        console.log('Retrying map load in 1 second...');
        setTimeout(() => this.loadGoogleMap(), 1000);
      }
    }
  }

  private waitForGoogleMaps(): Promise<void> {
    return new Promise((resolve, reject) => {
      // If already loaded, resolve immediately
      if (window.google?.maps) {
        console.log('Google Maps already loaded');
        resolve();
        return;
      }

      // Check if script is already being loaded
      if (document.querySelector('script[src*="maps.googleapis.com"]')) {
        console.log('Google Maps script already loading, waiting...');
        const checkLoaded = () => {
          if (window.google?.maps) {
            resolve();
          } else {
            setTimeout(checkLoaded, 100);
          }
        };
        setTimeout(checkLoaded, 100);
        return;
      }

      // Load Google Maps script
      console.log('Loading Google Maps script...');
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${this.apiKey}&libraries=marker,geometry&loading=async&callback=initMap`;
      script.async = true;
      script.defer = true;
      
      // Set timeout
      const timeoutId = setTimeout(() => {
        reject(new Error('Google Maps failed to load within 30 seconds'));
      }, 30000);

      // Define callback
      (window as any).initMap = () => {
        clearTimeout(timeoutId);
        console.log('Google Maps script loaded');
        resolve();
      };

      script.onerror = () => {
        clearTimeout(timeoutId);
        reject(new Error('Failed to load Google Maps script'));
      };

      document.head.appendChild(script);
    });
  }

  private async initializeMap() {
    console.log('Initializing map...');
    
    if (!window.google?.maps) {
      throw new Error('Google Maps API not loaded');
    }

    if (!this.mapElement?.nativeElement) {
      throw new Error('Map element not found');
    }

    // Create map with error handling
    try {
      this.map = new google.maps.Map(this.mapElement.nativeElement, {
        center: this.center,
        zoom: this.zoom,
        styles: this.mapStyles,
        mapId: this.mapId,
        disableDefaultUI: true,
        zoomControl: false,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        backgroundColor: '#f5f5f5',
        gestureHandling: 'greedy'
      });

      console.log('Map instance created:', this.map);

      // Add click listener
      this.mapClickListener = this.map.addListener('click', (event: google.maps.MapMouseEvent) => {
        this.mapClick.emit(event);
      });

      // Add bounds changed listener
      this.boundsListener = this.map.addListener('bounds_changed', () => {
        const center = this.map.getCenter();
        const zoom = this.map.getZoom();
        if (center && zoom !== undefined) {
          this.viewChanged.emit({
            center: { lat: center.lat(), lng: center.lng() },
            zoom: zoom
          });
        }
      });

      // Add idle event listener to ensure map is fully loaded
      this.map.addListener('idle', () => {
        console.log('Map is idle (fully loaded)');
        if (!this.isMapReady) {
          this.isMapReady = true;
          this.mapReady.emit(true);
          this.updateAllMapElements();
        }
      });

      // Trigger resize after a short delay to ensure proper rendering
      setTimeout(() => {
        if (this.map) {
          google.maps.event.trigger(this.map, 'resize');
          this.map.setCenter(this.center);
          this.map.setZoom(this.zoom);
          console.log('Map resize triggered');
        }
      }, 300);

      this.isLoading = false;
      this.hasGoogleMaps = true;
      this.cdr.detectChanges();

    } catch (error) {
      console.error('Error creating map instance:', error);
      throw error;
    }
  }

  // ========== MAP ELEMENT MANAGEMENT ==========
  private updateAllMapElements() {
    console.log('Updating all map elements');
    this.updateVehicleMarkers();
    this.updateDriverMarkers();
    this.updateTripRoutes();
    this.updateDashcamMarkers();
    setTimeout(() => this.fitToBounds(), 100);
  }

  private updateVehicleMarkers() {
    if (!this.map || !this.isMapReady || !this.showVehicles) return;

    console.log('Updating vehicle markers:', this.vehicles.length);

    // Remove old vehicle markers
    this.markers = this.markers.filter(marker => {
      if (marker.type === 'vehicle') {
        if (marker.advancedMarker) {
          marker.advancedMarker.map = null;
        }
        marker.element.remove();
        return false;
      }
      return true;
    });
    if (this.selectedVehicle) {
      this.createVehicleMarker(this.selectedVehicle);
    } else {
      // Add new vehicle markers
      this.vehicles.forEach(vehicle => {
        if (vehicle.currentLocation) {
          this.createVehicleMarker(vehicle);
        }
      });
    }
  }

   createVehicleMarker(vehicle: Vehicle) {
    
    if (!vehicle.currentLocation) return;
    this.showVehicles=true;
    const position = new google.maps.LatLng(
      vehicle.currentLocation.lat,
      vehicle.currentLocation.lng
    );

    const markerElement = this.createMarkerElement('vehicle', vehicle);
    const advancedMarker = new google.maps.marker.AdvancedMarkerElement({
      position,
      map: this.map,
      content: markerElement,
      title: `${vehicle.registrationNumber} - ${vehicle.make} ${vehicle.model}`,
      gmpClickable: true
    });

    // Add click listener
    advancedMarker.addListener('click', (event: any) => {
      event.stop();
      this.vehicleSelect.emit(vehicle);    
      this.highlightMarker(markerElement);
    });

    // Add hover listener for dashcam preview
    if (vehicle.hasDashcam) {
      markerElement.addEventListener('mouseenter', (event: MouseEvent) => {
        const dashcam = this.dashcams.find(d => d.vehicleId === vehicle.id);
        if (dashcam) {
          this.showDashcamPreview(dashcam, event);
        }
      });

      markerElement.addEventListener('mouseleave', () => {
        this.hideDashcamPreview();
      });
    }

    this.markers.push({
      id: vehicle.id,
      type: 'vehicle',
      position,
      element: markerElement,
      data: vehicle,
      advancedMarker
    });
  }

  private createMarkerElement(type: 'vehicle' | 'driver' | 'dashcam', data: any): HTMLElement {
    const container = document.createElement('div');
    container.className = `custom-marker ${type}-marker`;
    
    const avatar = document.createElement('div');
    avatar.className = 'marker-avatar';
    
    const icon = document.createElement('i');
    
    // Set icon based on type
    switch (type) {
      case 'vehicle':
        avatar.classList.add(`vehicle-${data.type}`);
        icon.className = this.getVehicleIcon(data.type);
        break;
      case 'driver':
        icon.className = 'fas fa-user';
        break;
      case 'dashcam':
        icon.className = 'fas fa-video';
        break;
    }
    
    icon.classList.add('marker-icon');
    avatar.appendChild(icon);
    
    // Add direction arrow for vehicles with heading
    if (type === 'vehicle' && data.heading !== undefined) {
      const arrow = document.createElement('i');
      arrow.className = 'fas fa-arrow-up direction-arrow';
      arrow.style.transform = `rotate(${data.heading}deg)`;
      avatar.appendChild(arrow);
    }
    
    // Add fuel indicator for vehicles
    if (type === 'vehicle' && data.fuelLevel !== undefined) {
      const fuelIndicator = document.createElement('div');
      fuelIndicator.className = 'fuel-indicator';
      
      const fuelLevel = document.createElement('div');
      fuelLevel.className = 'fuel-level';
      fuelLevel.classList.add(this.getFuelStatusClass(data.fuelLevel));
      
      fuelIndicator.appendChild(fuelLevel);
      avatar.appendChild(fuelIndicator);
    }
    
    container.appendChild(avatar);
    
    // Add status badge
    if (data.status === VehicleStatus.ON_TRIP) {
      const badge = document.createElement('div');
      badge.className = 'marker-badge status-badge';
      badge.textContent = data.status === VehicleStatus.ON_TRIP ? '🚚' : '✓';
      container.appendChild(badge);
    }
    
    // Add alert badge for critical status
    if ((type === 'vehicle' && data.fuelLevel && data.fuelLevel < 10) || 
        (type === 'vehicle' && data.speed && data.speed > 100)) {
      const alertBadge = document.createElement('div');
      alertBadge.className = 'marker-badge alert-badge';
      alertBadge.textContent = '!';
      container.appendChild(alertBadge);
    }
    
    // Add tooltip
    const tooltip = document.createElement('div');
    tooltip.className = 'marker-tooltip';
    tooltip.textContent = this.getMarkerTooltip(type, data);
    container.appendChild(tooltip);
    
    return container;
  }

  private getVehicleIcon(type: VehicleType): string {
    const icons: Record<VehicleType, string> = {
      [VehicleType.MINI_TRUCK]: 'fas fa-truck-pickup',
      [VehicleType.TRUCK]: 'fas fa-truck',
      [VehicleType.VAN]: 'fas fa-shuttle-van',
      [VehicleType.PICKUP]: 'fas fa-truck-pickup',
      [VehicleType.CAR]: 'fas fa-car',
      [VehicleType.TRAILER]: 'fas fa-trailer',
      [VehicleType.CONTAINER]: 'fas fa-box'
    };
    return icons[type] || 'fas fa-car';
  }

  private getFuelStatusClass(level: number): string {
    if (level < 10) return 'fuel-critical';
    if (level < 25) return 'fuel-warning';
    return 'fuel-normal';
  }

  private getMarkerTooltip(type: string, data: any): string {
    switch (type) {
      case 'vehicle':
        return `${data.registrationNumber}\n${data.make} ${data.model}`;
      case 'driver':
        return data.name;
      case 'dashcam':
        return `Dashcam: ${data.vehicleName}`;
      default:
        return '';
    }
  }

  private updateDriverMarkers() {
    if (!this.map || !this.isMapReady) return;

    console.log('Updating driver markers:', this.drivers.length);

    // Remove old driver markers
    this.markers = this.markers.filter(marker => {
      if (marker.type === 'driver') {
        if (marker.advancedMarker) {
          marker.advancedMarker.map = null;
        }
        marker.element.remove();
        return false;
      }
      return true;
    });

    // Add new driver markers
    this.drivers.forEach(driver => {
      if (driver.currentLocation) {
        this.createDriverMarker(driver);
      }
    });
  }

  private createDriverMarker(driver: Driver) {
    if (!driver.currentLocation) return;

    const position = new google.maps.LatLng(
      driver.currentLocation.lat,
      driver.currentLocation.lng
    );

    const markerElement = this.createMarkerElement('driver', driver);
    const advancedMarker = new google.maps.marker.AdvancedMarkerElement({
      position,
      map: this.map,
      content: markerElement,
      title: driver.name,
      gmpClickable: true
    });

    advancedMarker.addListener('click', (event: any) => {
      event.stop();
      this.driverSelect.emit(driver);
      this.highlightMarker(markerElement);
    });

    this.markers.push({
      id: driver.id,
      type: 'driver',
      position,
      element: markerElement,
      data: driver,
      advancedMarker
    });
  }

  private updateTripRoutes() {
    if (!this.map || !this.isMapReady || !this.showTrips) return;

    console.log('Updating trip routes:', this.trips.length);

    // Remove old routes
    this.routes.forEach(route => route.setMap(null));
    this.routes = [];

    // Add new routes
    this.trips.forEach(trip => {
      if (trip.routePolyline) {
        this.drawTripRoute(trip);
      }
    });
  }

  private drawTripRoute(trip: Trip) {
    if (!this.map || !trip.routePolyline) return;

    try {
      // Decode polyline
      const path = this.decodePolyline(trip.routePolyline);
      
      const route = new google.maps.Polyline({
        path,
        geodesic: true,
        strokeColor: this.getTripColor(trip.status),
        strokeOpacity: 0.7,
        strokeWeight: 3,
        map: this.map,
        zIndex: 1
      });

      // Add click listener
      route.addListener('click', () => {
        this.tripSelect.emit(trip);
      });

      this.routes.push(route);
    } catch (error) {
      console.error('Error drawing trip route:', error);
    }
  }

  private decodePolyline(encoded: string): google.maps.LatLngLiteral[] {
    const points: google.maps.LatLngLiteral[] = [];
    let index = 0, lat = 0, lng = 0;
    
    while (index < encoded.length) {
      let b, shift = 0, result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlat = ((result & 1) ? ~(result >> 1) : (result >> 1));
      lat += dlat;
      
      shift = 0;
      result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlng = ((result & 1) ? ~(result >> 1) : (result >> 1));
      lng += dlng;
      
      points.push({ lat: lat / 1e5, lng: lng / 1e5 });
    }
    
    return points;
  }

  private getTripColor(status: TripStatus): string {
    const colors: Record<TripStatus, string> = {
      [TripStatus.PENDING]: '#94a3b8',
      [TripStatus.ASSIGNED]: '#3b82f6',
      [TripStatus.IN_PROGRESS]: '#3b82f6',
      [TripStatus.COMPLETED]: '#22c55e',
      [TripStatus.CANCELLED]: '#ef4444',
      [TripStatus.DELAYED]: '#f97316'
    };
    return colors[status] || '#94a3b8';
  }

  private updateDashcamMarkers() {
    if (!this.map || !this.isMapReady || !this.showDashcams) return;

    console.log('Updating dashcam markers:', this.dashcams.length);

    // Remove old dashcam markers
    this.markers = this.markers.filter(marker => {
      if (marker.type === 'dashcam') {
        if (marker.advancedMarker) {
          marker.advancedMarker.map = null;
        }
        marker.element.remove();
        return false;
      }
      return true;
    });

    // Add new dashcam markers
    this.dashcams.forEach(dashcam => {
      this.createDashcamMarker(dashcam);
    });
  }

  private createDashcamMarker(dashcam: Dashcam) {
    const position = new google.maps.LatLng(
      dashcam.currentLocation.lat,
      dashcam.currentLocation.lng
    );

    const markerElement = this.createMarkerElement('dashcam', dashcam);
    const advancedMarker = new google.maps.marker.AdvancedMarkerElement({
      position,
      map: this.map,
      content: markerElement,
      title: `Dashcam: ${dashcam.vehicleName}`,
      gmpClickable: true
    });

    advancedMarker.addListener('click', (event: any) => {
      event.stop();
      this.dashcamSelect.emit(dashcam);
      this.highlightMarker(markerElement);
    });

    // Add hover listener for preview
    markerElement.addEventListener('mouseenter', (event: MouseEvent) => {
      this.showDashcamPreview(dashcam, event);
    });

    markerElement.addEventListener('mouseleave', () => {
      this.hideDashcamPreview();
    });

    this.markers.push({
      id: dashcam.id,
      type: 'dashcam',
      position,
      element: markerElement,
      data: dashcam,
      advancedMarker
    });
  }

  private showDashcamPreview(dashcam: Dashcam, event: MouseEvent) {
    if (!this.mapContainer?.nativeElement) return;
    
    const rect = this.mapContainer.nativeElement.getBoundingClientRect();
    this.hoveredDashcam = dashcam;
    this.dashcamPreviewX = event.clientX - rect.left + 20;
    this.dashcamPreviewY = event.clientY - rect.top + 20;
    this.cdr.detectChanges();
  }

  private hideDashcamPreview() {
    this.hoveredDashcam = undefined;
    this.cdr.detectChanges();
  }

  private highlightMarker(markerElement: HTMLElement) {
    // Remove highlight from all markers
    this.markers.forEach(marker => {
      marker.element.classList.remove('highlighted');
    });
    
    // Add highlight to selected marker
    markerElement.classList.add('highlighted');
    
    // Add selected class to parent
    markerElement.parentElement?.classList.add('selected');
  }

  private handleSelectionChange() {
    // Remove all highlights first
    this.markers.forEach(marker => {
      marker.element.classList.remove('highlighted');
      marker.element.parentElement?.classList.remove('selected');
    });

    // Highlight selected item
    if (this.selectedVehicle) {
      const marker = this.markers.find(m => 
        m.type === 'vehicle' && m.id === this.selectedVehicle?.id
      );
      if (marker) {
        this.highlightMarker(marker.element);
        this.panToMarker(marker);
      }
    } else if (this.selectedDriver) {
      const marker = this.markers.find(m => 
        m.type === 'driver' && m.id === this.selectedDriver?.id
      );
      if (marker) {
        this.highlightMarker(marker.element);
        this.panToMarker(marker);
      }
    } else if (this.selectedTrip) {
      // Center on trip route if it has coordinates
      if (this.selectedTrip.originCoords && this.selectedTrip.destinationCoords) {
        const bounds = new google.maps.LatLngBounds();
        bounds.extend(new google.maps.LatLng(
          this.selectedTrip.originCoords.lat,
          this.selectedTrip.originCoords.lng
        ));
        bounds.extend(new google.maps.LatLng(
          this.selectedTrip.destinationCoords.lat,
          this.selectedTrip.destinationCoords.lng
        ));
        this.map.fitBounds(bounds, { top: 50, bottom: 50, left: 50, right: 50 });
      }
    }
  }

  private panToMarker(marker: MapMarker) {
    if (!this.map) return;
    this.map.panTo(marker.position);
    this.map.setZoom(15);
  }

  private updateMarkerPositions() {
    if (!this.map || !this.isMapReady) return;

    // Update vehicle positions
    this.vehicles.forEach(vehicle => {
      const marker = this.markers.find(m => 
        m.type === 'vehicle' && m.id === vehicle.id
      );
      if (marker && vehicle.currentLocation) {
        const newPosition = new google.maps.LatLng(
          vehicle.currentLocation.lat,
          vehicle.currentLocation.lng
        );
        marker.position = newPosition;
        
        // Update AdvancedMarker position
        if (marker.advancedMarker) {
          marker.advancedMarker.position = newPosition;
        }

        // Update direction arrow if heading exists
        if (vehicle.heading !== undefined) {
          const arrow = marker.element.querySelector('.direction-arrow');
          if (arrow instanceof HTMLElement) {
            arrow.style.transform = `rotate(${vehicle.heading}deg)`;
          }
        }

        // Update fuel indicator if exists
        if (vehicle.fuelLevel !== undefined) {
          const fuelLevel = marker.element.querySelector('.fuel-level');
          if (fuelLevel) {
            fuelLevel.className = 'fuel-level';
            fuelLevel.classList.add(this.getFuelStatusClass(vehicle.fuelLevel));
          }
        }
      }
    });

    // Update driver positions
    this.drivers.forEach(driver => {
      const marker = this.markers.find(m => 
        m.type === 'driver' && m.id === driver.id
      );
      if (marker && driver.currentLocation) {
        const newPosition = new google.maps.LatLng(
          driver.currentLocation.lat,
          driver.currentLocation.lng
        );
        marker.position = newPosition;
        
        // Update AdvancedMarker position
        if (marker.advancedMarker) {
          marker.advancedMarker.position = newPosition;
        }
      }
    });
  }

  public fitToBounds() {
    if (!this.map || !this.isMapReady || this.markers.length === 0) return;

    const bounds = new google.maps.LatLngBounds();
    
    if (this.showAllVehicles) {
      // Fit to all markers
      this.markers.forEach(marker => {
        bounds.extend(marker.position);
      });
    } else {
      // Fit to visible markers based on toggles
      this.markers.forEach(marker => {
        if ((marker.type === 'vehicle' && this.showVehicles) ||
            (marker.type === 'driver') ||
            (marker.type === 'dashcam' && this.showDashcams)) {
          bounds.extend(marker.position);
        }
      });
    }

    // Also include trip routes if showing
    if (this.showTrips) {
      this.trips.forEach(trip => {
        if (trip.originCoords) {
          bounds.extend(new google.maps.LatLng(
            trip.originCoords.lat,
            trip.originCoords.lng
          ));
        }
        if (trip.destinationCoords) {
          bounds.extend(new google.maps.LatLng(
            trip.destinationCoords.lat,
            trip.destinationCoords.lng
          ));
        }
      });
    }

    // If bounds are valid, fit to them
    if (!bounds.isEmpty()) {
      try {
        this.map.fitBounds(bounds, { top: 50, bottom: 50, left: 50, right: 50 });
      } catch (error) {
        console.warn('Error fitting bounds:', error);
      }
    }
  }

  // ========== UI CONTROL METHODS ==========
  toggleTraffic() {
    if (!this.map || !this.isMapReady) return;
    
    this.showTraffic = !this.showTraffic;
    if (this.showTraffic) {
      this.trafficLayer = new google.maps.TrafficLayer();
      this.trafficLayer.setMap(this.map);
    } else {
      this.trafficLayer?.setMap(null);
    }
  }

  toggleSatellite() {
    if (!this.map || !this.isMapReady) return;
    
    this.showSatellite = !this.showSatellite;
    if (this.showSatellite) {
      this.map.setMapTypeId(google.maps.MapTypeId.SATELLITE);
    } else {
      this.map.setMapTypeId(google.maps.MapTypeId.ROADMAP);
    }
  }

  toggleVehicles() {
    this.showVehicles = !this.showVehicles;
    if(this.showVehicles ===true){
      this.selectedVehicle=undefined;
      this.updateVehicleMarkers();
      setTimeout(() => this.fitToBounds(), 100);
    }else{
      this.markers = this.markers.filter(marker => {
        if (marker.type === 'vehicle') {
          if (marker.advancedMarker) {
            marker.advancedMarker.map = null;
          }
          marker.element.remove();
          return false;
        }
        return true;
      });
    }
 
  }

  showAllVehiclesData() {
  
    if(this.showVehicles ===true){
      this.selectedVehicle=undefined;
      this.updateVehicleMarkers();
      setTimeout(() => this.fitToBounds(), 100);
    }
 
  }

  toggleTrips() {
    this.showTrips = !this.showTrips;
    this.updateTripRoutes();
  }

  toggleDashcams() {
    this.showDashcams = !this.showDashcams;
    this.updateDashcamMarkers();
    setTimeout(() => this.fitToBounds(), 100);
    this.openVideoDialog('846062404842',this.selectedVehicle);
  }

   // Device selection and start/stop controls have been removed from the right-side panel.

  //  openVideoDialog(docId: string, element: any): void {
  //   // Always use the hard-coded device ID for now (846062404842)
  //   const effectiveId = this.jtService.getEffectiveDeviceId(docId);
  //   const streamUrl = this.jtService.getStreamUrl(docId);
    
  //   console.log('Live video requested — calling startVideo API; effective id used:', effectiveId);
  //   console.log('Stream URL:', streamUrl);
    
  //   // Start video stream
  //   try {
  //     firstValueFrom(this.jtService.startVideo(docId)).then((res) => {
  //       console.log('startVideo API call successful for effective id:', effectiveId, res);
  //     }).catch((e) => {
  //       console.warn('startVideo failed', e);
  //     });
  //   } catch (e) {
  //     console.warn('startVideo threw', e);
  //   }

  //   // Open video dialog with correct stream URL
  //   const dialogConfig = new MatDialogConfig();
  //   dialogConfig.width = '900px';
  //   dialogConfig.maxWidth = '100vw';
  //   dialogConfig.height = '550px';
  //   dialogConfig.data = {
  //     id: effectiveId,
  //     name: element?.name || element?.fullName || element?.userName || 'Live Video',
  //     hlsUrl: streamUrl, // Always use the service's getStreamUrl to ensure correct URL
  //   };

  //   console.log('Opening video dialog with config:', dialogConfig.data);

  //   const ref = this.dialog.open(VideoDialogComponent, dialogConfig);
    
  //   // When dialog closes, stop the stream
  //   ref.afterClosed().subscribe(() => {
  //     const effectiveStopId = this.jtService.getEffectiveDeviceId(docId);
  //     console.log('Live dialog closed — calling stopVideo API; effective id used:', effectiveStopId);
  //     try {
  //       firstValueFrom(this.jtService.stopVideo(docId)).then((res) => {
  //         console.log('stopVideo API call successful for effective id:', effectiveStopId, res);
  //       }).catch((e) => console.warn('stopVideo failed', e));
  //     } catch (e) {
  //       console.warn('stopVideo threw', e);
  //     }
  //   });
  // }
  openVideoDialog(docId: string, element: any): void {
    // Use JT808 device ID (phone/imei) when present; otherwise docId; service falls back to default if not numeric
    const rowDeviceId = element?.deviceId ?? element?.imei ?? element?.devicePhone ?? docId;
    const effectiveId = this.jtService.getEffectiveDeviceId(rowDeviceId);
    const streamUrl = this.jtService.getStreamUrl(docId);

    console.log(
      'Live video requested — calling startVideo API; effective id used:',
      effectiveId
    );
    console.log('Stream URL:', streamUrl);

    // Start video stream (use effectiveId so server starts stream for correct device)
    try {
      firstValueFrom(this.jtService.startVideo(effectiveId))
        .then(res => {
          console.log(
            'startVideo API call successful for effective id:',
            effectiveId,
            res
          );
        })
        .catch(e => {
          console.warn('startVideo failed', e);
        });
    } catch (e) {
      console.warn('startVideo threw', e);
    }

    // Open video dialog with correct stream URL
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '98vw';
    dialogConfig.maxWidth = '1400px';
    dialogConfig.height = '98vh';
    dialogConfig.maxHeight = '98vh';
    dialogConfig.panelClass = 'video-dialog-panel';
    const simulateVideo = typeof window !== 'undefined' && window.location?.search?.includes('simulateVideo=1');
    dialogConfig.data = {
      id: effectiveId,
      deviceId: effectiveId,
      name:
        element?.name || element?.fullName || element?.userName || 'Live Video',
      hlsUrl: streamUrl,
      apiBase: this.jtService.getApiBase?.() ?? (environment as { hlsServer?: string }).hlsServer ?? '',
      defaultChannels: [2],
      ...(simulateVideo ? { simulate: true } : {}),
    };

    console.log('Opening video dialog with config:', dialogConfig.data);

    const ref = this.dialog.open(VideoDialogComponent, dialogConfig);

    // When dialog closes, stop the stream
    ref.afterClosed().subscribe(() => {
      const effectiveStopId = this.jtService.getEffectiveDeviceId(docId);
      console.log(
        'Live dialog closed — calling stopVideo API; effective id used:',
        effectiveStopId
      );
      try {
        firstValueFrom(this.jtService.stopVideo(effectiveStopId))
          .then(res => {
            console.log(
              'stopVideo API call successful for effective id:',
              effectiveStopId,
              res
            );
          })
          .catch(e => console.warn('stopVideo failed', e));
      } catch (e) {
        console.warn('stopVideo threw', e);
      }
    });
  }


  zoomIn() {
    if (!this.map || !this.isMapReady) return;
    const zoom = this.map.getZoom();
    if (zoom !== undefined) {
      this.map.setZoom(zoom + 1);
    }
  }

  zoomOut() {
    if (!this.map || !this.isMapReady) return;
    const zoom = this.map.getZoom();
    if (zoom !== undefined) {
      this.map.setZoom(zoom - 1);
    }
  }

  resetView() {
    if (!this.map || !this.isMapReady) return;
    this.map.setCenter(this.center);
    this.map.setZoom(this.zoom);
  }

  clearSelection(): void {
    this.selectedVehicle = undefined;
    this.selectedDriver = undefined;
    this.selectedTrip = undefined;
    this.selectedItem = undefined;

    // Remove highlights from all markers
    this.markers.forEach(marker => {
      marker.element.classList.remove('highlighted');
      marker.element.parentElement?.classList.remove('selected');
    });

    // Emit undefined to parent component to clear selection
    this.vehicleSelect.emit(undefined);
    this.driverSelect.emit(undefined);
    this.tripSelect.emit(undefined);
    this.dashcamSelect.emit(undefined);

    // Reset map view if needed
    this.resetView();
  }

  openDashcamStream(dashcam: Dashcam): void {
    if (!dashcam) return;

    this.dashcamSelect.emit(dashcam);

    if (dashcam.streamUrl) {
      window.open(dashcam.streamUrl, '_blank', 'noopener,noreferrer');
    } else if (dashcam.snapshotUrl) {
      window.open(dashcam.snapshotUrl, '_blank', 'noopener,noreferrer');
    } else {
      console.warn('No stream or snapshot URL available for this dashcam');
    }

    this.hideDashcamPreview();
  }

  formatTime(date: Date | string | undefined): string {
    if (!date) return 'N/A';
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(dateObj.getTime())) return 'Invalid date';

    const now = new Date();
    const diffMs = now.getTime() - dateObj.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes} min ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    
    return dateObj.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: dateObj.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
  }

  fitToTrip(trip: Trip): void {
    if (!this.map || !this.isMapReady || !trip.originCoords || !trip.destinationCoords) return;
    
    const bounds = new google.maps.LatLngBounds();
    
    // Include origin and destination
    bounds.extend(new google.maps.LatLng(
      trip.originCoords.lat,
      trip.originCoords.lng
    ));
    bounds.extend(new google.maps.LatLng(
      trip.destinationCoords.lat,
      trip.destinationCoords.lng
    ));
    
    // Fit bounds with padding
    this.map.fitBounds(bounds, { top: 50, bottom: 50, left: 50, right: 50 });
  }

  centerOnLocation(lat: number, lng: number, zoom: number = 14,type?:string): void {
    if (!this.map || !this.isMapReady) return;
    if(type==='vehicle'){     
      this.showVehicles = true;
      console.log('selectedvehicle',this.selectedVehicle)
      this.updateVehicleMarkers();     
      setTimeout(() => this.fitToBounds(), 100);
     
    }else{
    this.map.panTo({ lat, lng });   
    }
    this.map.setZoom(zoom);
  
  }


  private createTripRoute(trip: Trip): TripRoute {
  if (!trip.originCoords || !trip.destinationCoords) {
    console.warn('Trip missing coordinates:', trip.id);
    return { trip };
  }

  const route: TripRoute = { trip };

  // Create origin marker
  const originPosition = new google.maps.LatLng(
    trip.originCoords.lat,
    trip.originCoords.lng
  );
  
  route.originMarker = new google.maps.marker.AdvancedMarkerElement({
    position: originPosition,
    map: this.map,
    content: this.createWaypointMarkerElement('origin', 'A', '#10b981'),
    title: `Origin: ${trip.origin}`,
    zIndex: 1000
  });

  // Create destination marker
  const destinationPosition = new google.maps.LatLng(
    trip.destinationCoords.lat,
    trip.destinationCoords.lng
  );
  
  route.destinationMarker = new google.maps.marker.AdvancedMarkerElement({
    position: destinationPosition,
    map: this.map,
    content: this.createWaypointMarkerElement('destination', 'B', '#ef4444'),
    title: `Destination: ${trip.destination}`,
    zIndex: 1000
  });

  // Create polyline options
  const polylineOptions: any = {
    path: [],
    geodesic: true,
    strokeColor: this.getTripColor(trip.status),
    strokeOpacity: 0.8,
    strokeWeight: 4,
    map: this.map,
    zIndex: 100
  };

  // If there's a route polyline, use it
  if (trip.routePolyline) {
    try {
      polylineOptions.path = this.decodePolyline(trip.routePolyline);
    } catch (error) {
      console.error('Error decoding polyline:', error);
      // Fallback to straight line
      polylineOptions.path = [originPosition, destinationPosition];
    }
  } else {
    // If no polyline, draw a straight line
    polylineOptions.path = [originPosition, destinationPosition];
  }

  // Create the polyline
  route.polyline = new google.maps.Polyline(polylineOptions);

  // Add dash effect for in-progress trips
  if (trip.status === TripStatus.IN_PROGRESS) {
    // Use type assertion to bypass TypeScript checking
    (route.polyline as any).setOptions({ strokeDasharray: [10, 10] });
    this.animateTripRoute(route.polyline);
  }

  return route;
}

private animateTripRoute(polyline: google.maps.Polyline) {
  let count = 0;
  const interval = setInterval(() => {
    count = (count + 1) % 20;
    const dashArray = [count, 20 - count];
    // Use type assertion
    (polyline as any).setOptions({ strokeDasharray: dashArray });
  }, 100);
  
  // Store interval ID for cleanup
  (polyline as any)._animationInterval = interval;
}

// Add method to create waypoint marker element
private createWaypointMarkerElement(type: 'origin' | 'destination' | 'waypoint', label: string, color: string): HTMLElement {
  const container = document.createElement('div');
  container.className = `waypoint-marker ${type}-marker`;
  
  const marker = document.createElement('div');
  marker.className = 'waypoint-circle';
  marker.style.cssText = `
    width: 36px;
    height: 36px;
    background: ${color};
    border-radius: 50%;
    border: 3px solid white;
    box-shadow: 0 2px 6px rgba(0,0,0,0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-weight: bold;
    font-size: 14px;
  `;
  marker.textContent = label;
  
  container.appendChild(marker);
  
  // Add pulsing animation for active trips
  if (type === 'origin') {
    const pulse = document.createElement('div');
    pulse.className = 'pulse-ring';
    pulse.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: ${color};
      animation: pulse 2s infinite;
      opacity: 0.4;
    `;
    container.appendChild(pulse);
  }
  
  return container;
}

// Add method to clear active trip routes
public clearTripRoutes(): void {
  // Clear current trip route
  if (this.currentTripRoute) {
    this.clearSingleTripRoute(this.currentTripRoute);
    this.currentTripRoute = undefined;
  }
  
  // Clear all active trip routes
  this.activeTripRoutes.forEach(route => this.clearSingleTripRoute(route));
  this.activeTripRoutes = [];
}

// Add method to clear single trip route
private clearSingleTripRoute(route: TripRoute): void {
  if (route.polyline) {
    route.polyline.setMap(null);
    // Clear animation interval if exists
    if ((route.polyline as any)._animationInterval) {
      clearInterval((route.polyline as any)._animationInterval);
    }
  }
  if (route.originMarker) {
    route.originMarker.map = null;
  }
  if (route.destinationMarker) {
    route.destinationMarker.map = null;
  }
  if (route.waypointMarkers) {
    route.waypointMarkers.forEach(marker => marker.map = null);
  }
}

// Add method to plot a trip route
public plotTripRoute(trip: Trip): void {
  // Clear any existing trip route first
  this.clearTripRoutes();
  
  // Create and store the new route
  this.currentTripRoute = this.createTripRoute(trip);
  
  // Fit map to show the entire route
  if (trip.originCoords && trip.destinationCoords) {
    const bounds = new google.maps.LatLngBounds();
    bounds.extend(new google.maps.LatLng(trip.originCoords.lat, trip.originCoords.lng));
    bounds.extend(new google.maps.LatLng(trip.destinationCoords.lat, trip.destinationCoords.lng));
    
    // Add padding and fit bounds
    this.map?.fitBounds(bounds, {
      top: 100,
      bottom: 100,
      left: 100,
      right: 100
    });
  }
}

// Add method to plot active vehicle/driver trip route
// Update the plotActiveTripRoute method
public plotActiveTripRoute(vehicle?: Vehicle, driver?: Driver, trip?: Trip): void {
  // Only proceed if we have a valid item (vehicle or driver)
  if (!vehicle && !driver) return;
  
  let activeTrip = trip;
  
  if (!activeTrip && vehicle) {
    // Find trip for this vehicle
    activeTrip = this.trips.find(t => 
      t.vehicleId === vehicle.id && 
      t.status === TripStatus.IN_PROGRESS
    );
  }
  
  if (!activeTrip && driver) {
    // Find trip for this driver
    activeTrip = this.trips.find(t => 
      t.driverId === driver.id && 
      t.status === TripStatus.IN_PROGRESS
    );
  }
  
  if (activeTrip) {
    const route = this.createTripRoute(activeTrip);
    this.activeTripRoutes.push(route);
    
    // Zoom to show both the vehicle/driver and the route
    this.centerOnActiveTrip(vehicle || driver, activeTrip);
  }
}

// Add method to center on active trip with vehicle/driver
private centerOnActiveTrip(item: Vehicle | Driver | undefined, trip: Trip): void {
  if (!this.map || !trip.originCoords || !trip.destinationCoords) return;
  
  const bounds = new google.maps.LatLngBounds();
  
  // Add item current location if available
  if (item && item.currentLocation) {
    bounds.extend(new google.maps.LatLng(
      item.currentLocation.lat,
      item.currentLocation.lng
    ));
  }
  
  // Add trip origin and destination
  bounds.extend(new google.maps.LatLng(
    trip.originCoords.lat,
    trip.originCoords.lng
  ));
  bounds.extend(new google.maps.LatLng(
    trip.destinationCoords.lat,
    trip.destinationCoords.lng
  ));
  
  // Fit bounds with padding
  this.map.fitBounds(bounds, {
    top: 100,
    bottom: 100,
    left: 100,
    right: 100
  });
  
  // Zoom out a bit for better view
  setTimeout(() => {
    const currentZoom = this.map.getZoom();
    if (currentZoom && currentZoom > 10) {
      this.map.setZoom(currentZoom - 1);
    }
  }, 500);
}

  // Handle window resize
  @HostListener('window:resize')
  onWindowResize() {
    if (this.map && this.isMapReady && window.google?.maps?.event) {
      setTimeout(() => {
        try {
          google.maps.event.trigger(this.map, 'resize');
          console.log('Window resize triggered map resize');
        } catch (error) {
          console.warn('Could not trigger map resize:', error);
        }
      }, 100);
    }
  }


  // Add these methods for navigation routing
private async plotNavigationRoute(trip: Trip, vehicle?: Vehicle, driver?: Driver, showSpeed: boolean = true): Promise<void> {
  console.log(trip.originCoords,trip.destinationCoords)
  if (!this.map || !this.isMapReady || !trip.originCoords || !trip.destinationCoords) {
    return;
  }

  // Clear existing navigation for this trip
  if (this.navigationRoutes.has(trip.id)) {
    this.clearNavigationRoute(trip.id);
  }

  // Create directions service if not exists
  if (!this.directionsService) {
    this.directionsService = new google.maps.DirectionsService();
  }

  // Prepare waypoints if trip has stops
  const waypoints: google.maps.DirectionsWaypoint[] = [];
  if (trip.stops && trip.stops.length > 0) {
    console.log('Plotting trip with', trip.stops.length, 'waypoints');
    
    // Sort stops by sequence if not already sorted
    const sortedStops = [...trip.stops].sort((a, b) => a.sequence - b.sequence);
    
    sortedStops.forEach((stop, index) => {
      // Use the coordinates from the TripStop interface
      if (stop.coordinates) {
        waypoints.push({
          location: new google.maps.LatLng(stop.coordinates.lat, stop.coordinates.lng),
          stopover: true
        });
      }
    });
  }

  // Request directions with waypoints
  try {
    const result = await this.directionsService.route({
      origin: new google.maps.LatLng(trip.originCoords.lat, trip.originCoords.lng),
      destination: new google.maps.LatLng(trip.destinationCoords.lat, trip.destinationCoords.lng),
      waypoints: waypoints.length > 0 ? waypoints : [],
      travelMode: google.maps.TravelMode.DRIVING,
      optimizeWaypoints: false, // Keep original order
      provideRouteAlternatives: false
    });

    if (result.routes.length > 0) {
      const route = result.routes[0];
      const navigationRoute = this.createNavigationRoute(trip, route, vehicle, driver, showSpeed);
      this.navigationRoutes.set(trip.id, navigationRoute);
      this.activeNavigationRoute = navigationRoute;
      
      // Start updating navigation info
      this.startNavigationUpdates(trip.id);
      
      // Fit bounds to show entire route
      this.fitToNavigationRoute(navigationRoute);
      
      // Add info window with ETA
      this.showNavigationInfo(navigationRoute);
    }
  } catch (error) {
    console.error('Error getting directions:', error);
    // Fallback to straight line polyline without waypoints
    this.plotFallbackRoute(trip, vehicle, driver, showSpeed);
  }
}

private createNavigationRoute(
  trip: Trip, 
  route: google.maps.DirectionsRoute, 
  vehicle?: Vehicle, 
  driver?: Driver,
  showSpeed: boolean = true
): NavigationRoute {
  // Create polyline from route
  const polyline = new google.maps.Polyline({
    path: route.overview_path,
    geodesic: true,
    strokeColor: '#3b82f6',
    strokeOpacity: 0.8,
    strokeWeight: 5,
    map: this.map,
    zIndex: 100
  });

  // Add animation for active routes
  if (trip.status === TripStatus.IN_PROGRESS) {
    this.animateNavigationRoute(polyline);
  }

  // Create origin marker
  const originMarker = new google.maps.marker.AdvancedMarkerElement({
    position: route.legs[0].start_location,
    map: this.map,
    content: this.createWaypointMarkerElement('origin', 'A', '#10b981'),
    title: `Origin: ${trip.origin}`,
    zIndex: 1000
  });

  // Create destination marker
  const destinationMarker = new google.maps.marker.AdvancedMarkerElement({
    position: route.legs[route.legs.length - 1].end_location,
    map: this.map,
    content: this.createWaypointMarkerElement('destination', 'B', '#ef4444'),
    title: `Destination: ${trip.destination}`,
    zIndex: 1000
  });

  // Create waypoint markers (only if there are actual waypoints in the route)
  const waypointMarkers: google.maps.marker.AdvancedMarkerElement[] = [];
  
  // If the trip has stops, create markers for them
  if (trip.stops && trip.stops.length > 0) {
    // Sort stops by sequence
    const sortedStops = [...trip.stops].sort((a, b) => a.sequence - b.sequence);
    
    // Create markers for each stop (excluding origin and destination)
    sortedStops.forEach((stop, index) => {
      if (index < route.legs.length - 1) { // Exclude destination leg
        const waypointMarker = new google.maps.marker.AdvancedMarkerElement({
          position: new google.maps.LatLng(stop.coordinates.lat, stop.coordinates.lng),
          map: this.map,
          content: this.createWaypointMarkerElement('waypoint', `${stop.sequence}`, '#f59e0b'),
          title: `Stop ${stop.sequence}: ${stop.name}`,
          zIndex: 900
        });
        waypointMarkers.push(waypointMarker);
      }
    });
  }

  // Calculate initial distances
  const totalDistance = route.legs.reduce((sum, leg) => sum + (leg.distance?.value || 0), 0);
  
  // Create vehicle marker if vehicle is on this trip
  let vehicleMarker: google.maps.marker.AdvancedMarkerElement | undefined;
  if (vehicle && vehicle.currentLocation) {
    vehicleMarker = this.createVehicleNavigationMarker(vehicle, route, showSpeed);
  }

  // Create driver marker if driver is on this trip
  let driverMarker: google.maps.marker.AdvancedMarkerElement | undefined;
  if (driver && driver.currentLocation) {
    driverMarker = this.createDriverNavigationMarker(driver, route);
  }

  // Calculate ETA
  const eta = this.calculateETA(trip, totalDistance, vehicle?.speed);

  return {
    trip,
    route,
    polyline,
    originMarker,
    destinationMarker,
    waypointMarkers,
    vehicleMarker,
    driverMarker,
    distanceCovered: 0,
    remainingDistance: totalDistance,
    eta,
    progressPercentage: 0
  };
}

private createVehicleNavigationMarker(
  vehicle: Vehicle, 
  route: google.maps.DirectionsRoute,
  showSpeed: boolean = true
): google.maps.marker.AdvancedMarkerElement {
  const markerElement = this.createNavigationVehicleElement(vehicle, showSpeed);
  
  const marker = new google.maps.marker.AdvancedMarkerElement({
    position: new google.maps.LatLng(vehicle.currentLocation!.lat, vehicle.currentLocation!.lng),
    map: this.map,
    content: markerElement,
    title: `${vehicle.registrationNumber} - On Route`,
    zIndex: 2000
  });

  // Add route progress indicator
  this.updateVehiclePositionOnRoute(marker, vehicle, route);

  return marker;
}

private createDriverNavigationMarker(driver: Driver, route: google.maps.DirectionsRoute): google.maps.marker.AdvancedMarkerElement {
  const markerElement = this.createNavigationDriverElement(driver);
  
  const marker = new google.maps.marker.AdvancedMarkerElement({
    position: new google.maps.LatLng(driver.currentLocation!.lat, driver.currentLocation!.lng),
    map: this.map,
    content: markerElement,
    title: `${driver.name} - On Route`,
    zIndex: 2000
  });

  return marker;
}

private createNavigationVehicleElement(vehicle: Vehicle, showSpeed: boolean = true): HTMLElement {
  const container = document.createElement('div');
  container.className = 'navigation-vehicle-marker';
  
  const avatar = document.createElement('div');
  avatar.className = 'vehicle-navigation-avatar';
  avatar.style.cssText = `
    width: 50px;
    height: 50px;
    background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
    border-radius: 50%;
    border: 3px solid white;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
  `;
  
  const icon = document.createElement('i');
  icon.className = this.getVehicleIcon(vehicle.type);
  icon.style.cssText = 'color: white; font-size: 20px;';
  avatar.appendChild(icon);
  
  // Add direction arrow
  if (vehicle.heading !== undefined) {
    const arrow = document.createElement('div');
    arrow.className = 'navigation-arrow';
    arrow.style.cssText = `
      position: absolute;
      top: -10px;
      font-size: 16px;
      color: #3b82f6;
      transform: rotate(${vehicle.heading}deg);
    `;
    arrow.innerHTML = '↑';
    avatar.appendChild(arrow);
  }
  
  // Add progress ring for active trips
  if (vehicle.status === VehicleStatus.ON_TRIP) {
    const progressRing = document.createElement('div');
    progressRing.className = 'progress-ring';
    progressRing.style.cssText = `
      position: absolute;
      top: -5px;
      left: -5px;
      width: 60px;
      height: 60px;
      border-radius: 50%;
      border: 3px solid #10b981;
      border-top-color: transparent;
      transform: rotate(-90deg);
      animation: rotate 2s linear infinite;
    `;
    avatar.appendChild(progressRing);
  }
  
  container.appendChild(avatar);
  
  // Add info badge with speed
  const infoBadge = document.createElement('div');
  infoBadge.className = 'navigation-info-badge';
  infoBadge.style.cssText = `
    position: absolute;
    bottom: -10px;
    left: 50%;
    transform: translateX(-50%);
    background: white;
    color: #1f2937;
    padding: 2px 8px;
    border-radius: 12px;
    font-size: 10px;
    font-weight: bold;
    white-space: nowrap;
    box-shadow: 0 2px 4px rgba(0,0,0,0.2);
    border: 1px solid #e5e7eb;
  `;
  
  if (showSpeed && vehicle.speed) {
    infoBadge.textContent = `${vehicle.speed} km/h`;
  } else if (vehicle.registrationNumber) {
    infoBadge.textContent = vehicle.registrationNumber;
  }
  
  container.appendChild(infoBadge);
  
  // Add speed indicator if available
  if (showSpeed && vehicle.speed) {
    const speedIndicator = document.createElement('div');
    speedIndicator.className = 'speed-indicator';
    speedIndicator.style.cssText = `
      position: absolute;
      top: -15px;
      right: -15px;
      background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
      color: white;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 9px;
      font-weight: bold;
      border: 2px solid white;
      box-shadow: 0 2px 4px rgba(0,0,0,0.3);
    `;
    
    // Color code based on speed
    if (vehicle.speed > 100) {
      speedIndicator.style.background = 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)';
    } else if (vehicle.speed > 80) {
      speedIndicator.style.background = 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)';
    } else {
      speedIndicator.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
    }
    
    speedIndicator.textContent = vehicle.speed > 99 ? '99+' : vehicle.speed.toString();
    container.appendChild(speedIndicator);
  }
  
  return container;
}

private createNavigationDriverElement(driver: Driver): HTMLElement {
  const container = document.createElement('div');
  container.className = 'navigation-driver-marker';
  
  const avatar = document.createElement('div');
  avatar.className = 'driver-navigation-avatar';
  avatar.style.cssText = `
    width: 50px;
    height: 50px;
    background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
    border-radius: 50%;
    border: 3px solid white;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
  `;
  
  const icon = document.createElement('i');
  icon.className = 'fas fa-user';
  icon.style.cssText = 'color: white; font-size: 20px;';
  avatar.appendChild(icon);
  
  // Add live indicator for active drivers
  if (driver.status === DriverStatus.ON_TRIP) {
    const liveIndicator = document.createElement('div');
    liveIndicator.className = 'live-indicator';
    liveIndicator.style.cssText = `
      position: absolute;
      top: -3px;
      right: -3px;
      width: 14px;
      height: 14px;
      background: #ef4444;
      border-radius: 50%;
      border: 2px solid white;
      animation: pulse 1.5s infinite;
    `;
    avatar.appendChild(liveIndicator);
  }
  
  // Add driver ID badge
  const driverBadge = document.createElement('div');
  driverBadge.className = 'driver-id-badge';
  driverBadge.style.cssText = `
    position: absolute;
    bottom: -10px;
    left: 50%;
    transform: translateX(-50%);
    background: white;
    color: #7c3aed;
    padding: 2px 8px;
    border-radius: 12px;
    font-size: 9px;
    font-weight: bold;
    white-space: nowrap;
    box-shadow: 0 2px 4px rgba(0,0,0,0.2);
    border: 1px solid #e5e7eb;
  `;
  
  if (driver.employeeId) {
    driverBadge.textContent = driver.employeeId;
  } else {
    driverBadge.textContent = driver.name.split(' ')[0];
  }
  
  container.appendChild(avatar);
  container.appendChild(driverBadge);
  
  return container;
}

private calculateETA(trip: Trip, totalDistance: number, currentSpeed?: number): Date {
  const now = new Date();
  
  // Use current speed if available, otherwise use average speed (e.g., 40 km/h)
  const speed = currentSpeed || 40; // km/h
  const speedMetersPerSecond = (speed * 1000) / 3600;
  
  // Calculate time in seconds
  const timeSeconds = totalDistance / speedMetersPerSecond;
  
  // Add to current time
  const eta = new Date(now.getTime() + (timeSeconds * 1000));
  
  return eta;
}

private updateVehiclePositionOnRoute(
  marker: google.maps.marker.AdvancedMarkerElement, 
  vehicle: Vehicle, 
  route: google.maps.DirectionsRoute
): void {
  if (!vehicle.currentLocation) return;
  
  const vehiclePos = new google.maps.LatLng(
    vehicle.currentLocation.lat,
    vehicle.currentLocation.lng
  );
  
  // Find nearest point on route
  let nearestPoint = route.overview_path[0];
  let minDistance = Infinity;
  
  route.overview_path.forEach(point => {
    const distance = google.maps.geometry.spherical.computeDistanceBetween(
      vehiclePos,
      point
    );
    
    if (distance < minDistance) {
      minDistance = distance;
      nearestPoint = point;
    }
  });
  
  // Update marker position
  marker.position = nearestPoint;
  
  // Update distance covered
  const navRoute = this.activeNavigationRoute;
  if (navRoute) {
    const distanceCovered = this.calculateDistanceCovered(vehiclePos, navRoute.route);
    navRoute.distanceCovered = distanceCovered;
    navRoute.remainingDistance = Math.max(0, navRoute.route.legs.reduce((sum, leg) => 
      sum + (leg.distance?.value || 0), 0) - distanceCovered);
    navRoute.progressPercentage = (distanceCovered / 
      navRoute.route.legs.reduce((sum, leg) => sum + (leg.distance?.value || 0), 0)) * 100;
    
    // Update ETA based on current speed
    if (vehicle.speed) {
      navRoute.eta = this.calculateETA(navRoute.trip, navRoute.remainingDistance, vehicle.speed);
    }
    
    this.updateNavigationInfoWindow(navRoute);
  }
}

private calculateDistanceCovered(position: google.maps.LatLng, route: google.maps.DirectionsRoute): number {
  let totalCovered = 0;
  let foundPosition = false;
  
  for (const leg of route.legs) {
    const path = leg.steps.reduce((points: google.maps.LatLng[], step) => {
      return points.concat(step.path);
    }, []);
    
    for (let i = 0; i < path.length - 1; i++) {
      const segmentStart = path[i];
      const segmentEnd = path[i + 1];
      
      // Check if vehicle has passed this segment
      const distanceToSegmentStart = google.maps.geometry.spherical.computeDistanceBetween(
        position,
        segmentStart
      );
      
      const distanceToSegmentEnd = google.maps.geometry.spherical.computeDistanceBetween(
        position,
        segmentEnd
      );
      
      const segmentLength = google.maps.geometry.spherical.computeDistanceBetween(
        segmentStart,
        segmentEnd
      );
      
      // If vehicle is closer to the end of the segment than to the start,
      // consider this segment as covered
      if (distanceToSegmentEnd < distanceToSegmentStart && distanceToSegmentEnd < 100) {
        totalCovered += segmentLength;
        foundPosition = true;
      } else if (foundPosition) {
        // Vehicle has passed this point
        totalCovered += segmentLength;
      }
    }
    
    if (foundPosition) break;
  }
  
  return totalCovered;
}

private animateNavigationRoute(polyline: google.maps.Polyline): void {
  let count = 0;
  const interval = setInterval(() => {
    count = (count + 1) % 20;
    const dashArray = [count, 20 - count];
    (polyline as any).setOptions({ strokeDasharray: dashArray });
  }, 100);
  
  (polyline as any)._animationInterval = interval;
}

private showNavigationInfo(route: NavigationRoute): void {
  // Create info window content
  const content = this.createNavigationInfoContent(route);
  
  // Position info window near origin
  const infoWindow = new google.maps.InfoWindow({
    content,
    position: route.route.legs[0].start_location,
    pixelOffset: new google.maps.Size(0, -40)
  });
  
  infoWindow.open(this.map);
  
  // Store reference
  (route as any).infoWindow = infoWindow;
}

private createNavigationInfoContent(route: NavigationRoute): string {
  const totalDistance = (route.route.legs.reduce((sum, leg) => 
    sum + (leg.distance?.value || 0), 0) / 1000).toFixed(1);
  
  const distanceCovered = (route.distanceCovered / 1000).toFixed(1);
  const remainingDistance = (route.remainingDistance / 1000).toFixed(1);
  
  const etaTime = route.eta ? route.eta.toLocaleTimeString([], { 
    hour: '2-digit', 
    minute: '2-digit' 
  }) : 'Calculating...';
  
  const duration = route.route.legs.reduce((sum, leg) => 
    sum + (leg.duration?.value || 0), 0);
  const durationHours = Math.floor(duration / 3600);
  const durationMinutes = Math.floor((duration % 3600) / 60);
  
  // Get vehicle speed if available
  let speedInfo = '';
  const vehicle = this.vehicles.find(v => v.id === route.trip.vehicleId);
  if (vehicle && vehicle.speed) {
    speedInfo = `
      <div class="nav-info-row">
        <span class="nav-label">Current Speed:</span>
        <span class="nav-value speed-value ${vehicle.speed > 100 ? 'speed-high' : vehicle.speed > 80 ? 'speed-medium' : 'speed-normal'}">
          ${vehicle.speed} km/h
        </span>
      </div>
    `;
  }
  
  // Create stops list if there are waypoints
  let stopsInfo = '';
  if (route.waypointMarkers.length > 0) {
    const stopsList = route.trip.stops?.sort((a, b) => a.sequence - b.sequence)
      .map(stop => `<li>${stop.sequence}. ${stop.name}</li>`)
      .join('');
    
    stopsInfo = `
      <div class="nav-info-section">
        <div class="nav-info-label">Stops (${route.waypointMarkers.length}):</div>
        <ul class="stops-list">
          ${stopsList}
        </ul>
      </div>
    `;
  }
  
  return `
    <div class="navigation-info-window">
      <div class="nav-info-header">
        <h4>${route.trip.tripNumber} - ${route.trip.origin} to ${route.trip.destination}</h4>
      </div>
      <div class="nav-info-body">
        <div class="nav-info-row">
          <span class="nav-label">Total Distance:</span>
          <span class="nav-value">${totalDistance} km</span>
        </div>
        <div class="nav-info-row">
          <span class="nav-label">Covered:</span>
          <span class="nav-value">${distanceCovered} km (${route.progressPercentage.toFixed(1)}%)</span>
        </div>
        <div class="nav-info-row">
          <span class="nav-label">Remaining:</span>
          <span class="nav-value">${remainingDistance} km</span>
        </div>
        ${speedInfo}
        <div class="nav-info-row">
          <span class="nav-label">ETA:</span>
          <span class="nav-value eta">${etaTime}</span>
        </div>
        <div class="nav-info-row">
          <span class="nav-label">Est. Duration:</span>
          <span class="nav-value">${durationHours}h ${durationMinutes}m</span>
        </div>
        ${stopsInfo}
      </div>
      <div class="nav-progress-bar">
        <div class="progress-track"></div>
        <div class="progress-fill" style="width: ${route.progressPercentage}%"></div>
      </div>
    </div>
  `;
}

private updateNavigationInfoWindow(route: NavigationRoute): void {
  const infoWindow = (route as any).infoWindow;
  if (infoWindow) {
    infoWindow.setContent(this.createNavigationInfoContent(route));
  }
}

private fitToNavigationRoute(route: NavigationRoute): void {
  if (!this.map) return;
  
  const bounds = new google.maps.LatLngBounds();
  
  // Add route bounds
  route.route.overview_path.forEach(point => {
    bounds.extend(point);
  });
  
  // Add markers
  bounds.extend(route.originMarker.position!);
  bounds.extend(route.destinationMarker.position!);
  
  route.waypointMarkers.forEach(marker => {
    bounds.extend(marker.position!);
  });
  
  if (route.vehicleMarker) {
    bounds.extend(route.vehicleMarker.position!);
  }
  
  if (route.driverMarker) {
    bounds.extend(route.driverMarker.position!);
  }
  
  this.map.fitBounds(bounds, {
    top: 100,
    bottom: 100,
    left: 100,
    right: 100
  });
}

private plotFallbackRoute(trip: Trip, vehicle?: Vehicle, driver?: Driver, showSpeed: boolean = true): void {
  // Fallback to simple polyline if directions service fails
  if (!trip.originCoords || !trip.destinationCoords) return;
  
  // Create path including all stops
  const path: google.maps.LatLng[] = [];
  
  // Add origin
  path.push(new google.maps.LatLng(trip.originCoords.lat, trip.originCoords.lng));
  
  // Add stops if available
  if (trip.stops && trip.stops.length > 0) {
    const sortedStops = [...trip.stops].sort((a, b) => a.sequence - b.sequence);
    sortedStops.forEach(stop => {
      path.push(new google.maps.LatLng(stop.coordinates.lat, stop.coordinates.lng));
    });
  }
  
  // Add destination
  path.push(new google.maps.LatLng(trip.destinationCoords.lat, trip.destinationCoords.lng));
  
  const polyline = new google.maps.Polyline({
    path: path,
    geodesic: true,
    strokeColor: '#3b82f6',
    strokeOpacity: 0.6,
    strokeWeight: 3,
    map: this.map,
    zIndex: 100
  });
  
  // Create origin marker
  const originMarker = new google.maps.marker.AdvancedMarkerElement({
    position: new google.maps.LatLng(trip.originCoords.lat, trip.originCoords.lng),
    map: this.map,
    content: this.createWaypointMarkerElement('origin', 'A', '#10b981'),
    title: `Origin: ${trip.origin}`,
    zIndex: 1000
  });
  
  // Create destination marker
  const destinationMarker = new google.maps.marker.AdvancedMarkerElement({
    position: new google.maps.LatLng(trip.destinationCoords.lat, trip.destinationCoords.lng),
    map: this.map,
    content: this.createWaypointMarkerElement('destination', 'B', '#ef4444'),
    title: `Destination: ${trip.destination}`,
    zIndex: 1000
  });
  
  // Create stop markers
  const waypointMarkers: google.maps.marker.AdvancedMarkerElement[] = [];
  if (trip.stops && trip.stops.length > 0) {
    const sortedStops = [...trip.stops].sort((a, b) => a.sequence - b.sequence);
    sortedStops.forEach((stop, index) => {
      const waypointMarker = new google.maps.marker.AdvancedMarkerElement({
        position: new google.maps.LatLng(stop.coordinates.lat, stop.coordinates.lng),
        map: this.map,
        content: this.createWaypointMarkerElement('waypoint', `${stop.sequence}`, '#f59e0b'),
        title: `Stop ${stop.sequence}: ${stop.name}`,
        zIndex: 900
      });
      waypointMarkers.push(waypointMarker);
    });
  }
  
  // Create vehicle marker
  let vehicleMarker: google.maps.marker.AdvancedMarkerElement | undefined;
  if (vehicle && vehicle.currentLocation) {
    vehicleMarker = this.createVehicleNavigationMarker(vehicle, {} as google.maps.DirectionsRoute, showSpeed);
  }
  
  // Create driver marker
  let driverMarker: google.maps.marker.AdvancedMarkerElement | undefined;
  if (driver && driver.currentLocation) {
    driverMarker = this.createDriverNavigationMarker(driver, {} as google.maps.DirectionsRoute);
  }
  
  const route: NavigationRoute = {
    trip,
    route: {} as google.maps.DirectionsRoute,
    polyline,
    originMarker,
    destinationMarker,
    waypointMarkers,
    vehicleMarker,
    driverMarker,
    distanceCovered: 0,
    remainingDistance: this.calculateFallbackDistance(path),
    progressPercentage: 0
  };
  
  this.navigationRoutes.set(trip.id, route);
}

// Helper method to calculate distance for fallback route
private calculateFallbackDistance(path: google.maps.LatLng[]): number {
  let totalDistance = 0;
  for (let i = 0; i < path.length - 1; i++) {
    totalDistance += google.maps.geometry.spherical.computeDistanceBetween(path[i], path[i + 1]);
  }
  return totalDistance;
}

private startNavigationUpdates(tripId: string): void {
  // Clear existing interval
  if (this.navigationUpdateInterval) {
    clearInterval(this.navigationUpdateInterval);
  }
  
  // Update navigation info every 5 seconds
  this.navigationUpdateInterval = setInterval(() => {
    const route = this.navigationRoutes.get(tripId);
    if (route && route.trip.status === TripStatus.IN_PROGRESS) {
      this.updateNavigationProgress(route);
    }
  }, 5000);
}

private updateNavigationProgress(route: NavigationRoute): void {
  // Find associated vehicle or driver
  const vehicle = this.vehicles.find(v => v.id === route.trip.vehicleId);
  const driver = this.drivers.find(d => d.id === route.trip.driverId);
  
  if (vehicle && vehicle.currentLocation && route.vehicleMarker) {
    this.updateVehiclePositionOnRoute(route.vehicleMarker, vehicle, route.route);
  }
  
  if (driver && driver.currentLocation && route.driverMarker) {
    route.driverMarker.position = new google.maps.LatLng(
      driver.currentLocation.lat,
      driver.currentLocation.lng
    );
  }
}

private clearNavigationRoute(tripId: string): void {
  const route = this.navigationRoutes.get(tripId);
  if (route) {
    // Clear polyline
    route.polyline.setMap(null);
    
    // Clear markers
    route.originMarker.map = null;
    route.destinationMarker.map = null;
    route.waypointMarkers.forEach(marker => marker.map = null);
    
    if (route.vehicleMarker) {
      route.vehicleMarker.map = null;
    }
    
    if (route.driverMarker) {
      route.driverMarker.map = null;
    }
    
    // Clear info window
    if ((route as any).infoWindow) {
      (route as any).infoWindow.close();
    }
    
    // Clear animation interval
    if ((route.polyline as any)._animationInterval) {
      clearInterval((route.polyline as any)._animationInterval);
    }
    
    this.navigationRoutes.delete(tripId);
    
    if (this.activeNavigationRoute?.trip.id === tripId) {
      this.activeNavigationRoute = undefined;
    }
  }
}

public clearAllNavigationRoutes(): void {
  this.navigationRoutes.forEach((route, tripId) => {
    this.clearNavigationRoute(tripId);
  });
  
  if (this.navigationUpdateInterval) {
    clearInterval(this.navigationUpdateInterval);
    this.navigationUpdateInterval = undefined;
  }
}

// Public method to plot navigation
public plotNavigation(trip: Trip, vehicle?: Vehicle, driver?: Driver, showSpeed: boolean = true): void {
  // Clear all existing navigation routes first
  this.clearAllNavigationRoutes();
  
  // Then plot the new navigation route
  this.plotNavigationRoute(trip, vehicle, driver, showSpeed);
}


}