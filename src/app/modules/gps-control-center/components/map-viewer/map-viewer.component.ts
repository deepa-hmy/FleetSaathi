import { 
  Component, 
  Input, 
  Output, 
  OnInit, 
  OnChanges, 
  SimpleChanges, 
  ElementRef, 
  ViewChild, 
  EventEmitter,
  AfterViewInit,
  OnDestroy 
} from '@angular/core';
import { Loader } from '@googlemaps/js-api-loader';
import { environment } from '../../../../../environments/environment';

import { Vehicle, VehicleStatus, VehicleType, VehicleLocation, FuelType } from '../../models/vehicle.model';
import { Driver, DriverStatus, DriverLocation } from '../../models/driver.model';
import { Trip, TripStatus, TripStop, TripStopType } from '../../models/trip.model';
import { DEFAULT_MAP_CONFIG } from '../../models/map-config.model';

// Import MarkerClusterer if using marker clustering
declare const MarkerClusterer: any;

interface MapMarker {
  id: string;
  type: 'vehicle' | 'driver' | 'stop';
  marker: google.maps.Marker;
  data: any;
  infoWindow?: google.maps.InfoWindow;
}

@Component({
  selector: 'app-map-viewer',
  templateUrl: './map-viewer.component.html',
  styleUrls: ['./map-viewer.component.scss']
})
export class MapViewerComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('mapContainer', { static: true }) mapContainer!: ElementRef;
  
  @Input() vehicles: Vehicle[] = [];
  @Input() drivers: Driver[] = [];
  @Input() trips: Trip[] = [];
  @Input() selectedTrip?: Trip;
  @Input() selectedVehicle?: Vehicle;
  @Input() selectedDriver?: Driver;
  @Input() showAllVehicles: boolean = true;
  @Input() isLoading: boolean = false;

  @Input() showTraffic: boolean = false;
@Input() satelliteView: boolean = false;
@Input() heatmapMode: boolean = false;
@Input() clusteringEnabled: boolean = true;
@Input() darkMode: boolean = false;
  
  @Output() vehicleSelected = new EventEmitter<Vehicle>();
  @Output() driverSelected = new EventEmitter<Driver>();
  @Output() tripSelected = new EventEmitter<Trip>();
  
  // Enum references for template (if needed)
  VehicleStatus = VehicleStatus;
  TripStatus = TripStatus;
  DriverStatus = DriverStatus;
  TripStopType = TripStopType;
  
  private map: google.maps.Map | null = null;
  private markers: Map<string, MapMarker> = new Map();
  private polylines: google.maps.Polyline[] = [];
  private circles: google.maps.Circle[] = [];
  private infoWindow: google.maps.InfoWindow | null = null;
  private markerClusterer: any = null;
  private mapLoader: Loader | null = null;
  private icons: any = null;
  private mapConfig: any = null;
  
  constructor() {}
  
  async ngOnInit() {
    await this.loadGoogleMaps();
  }
  
  ngAfterViewInit() {
    // Small delay to ensure DOM is ready
    setTimeout(() => {
      this.initMap();
    }, 100);
  }
  
  ngOnChanges(changes: SimpleChanges) {
    if (changes['vehicles'] && this.map) {
      this.updateVehicleMarkers();
    }
    
    if (changes['drivers'] && this.map) {
      this.updateDriverMarkers();
    }
    
    if (changes['selectedTrip'] && this.map) {
      this.highlightSelectedTrip();
    }
    
    if (changes['selectedVehicle'] && this.map) {
      this.highlightSelectedVehicle();
    }
    
    if (changes['selectedDriver'] && this.map) {
      this.highlightSelectedDriver();
    }
    
    if (changes['showAllVehicles'] && this.map) {
      this.toggleVehicleVisibility();
    }
  }
  
  ngOnDestroy() {
    this.clearAllMarkers();
    if (this.infoWindow) {
      this.infoWindow.close();
    }
  }
  
  private async loadGoogleMaps() {
    try {
      // FIXED: Loader might have different API in your version
      // Try alternative approach if load() method doesn't exist
      if (environment.googleMapsApiKey) {
        // Option 1: Try loading with promise pattern
        this.mapLoader = new Loader({
          apiKey: environment.googleMapsApiKey,
          version: 'weekly',
          libraries: ['places', 'geometry']
        });
        
        // Different ways to load based on Loader API
        if (typeof (this.mapLoader as any).load === 'function') {
          await (this.mapLoader as any).load();
        } else if (typeof (this.mapLoader as any).loadPromise === 'function') {
          await (this.mapLoader as any).loadPromise();
        } else {
          // Load directly
          await this.loadGoogleMapsDirectly();
        }
        
        console.log('Google Maps API loaded successfully');
      } else {
        console.error('Google Maps API key not configured');
      }
    } catch (error) {
      console.error('Error loading Google Maps API:', error);
      // Try direct loading as fallback
      await this.loadGoogleMapsDirectly();
    }
  }
  
  private loadGoogleMapsDirectly(): Promise<void> {
    return new Promise((resolve, reject) => {
      // Check if already loaded
      if (window.google && window.google.maps) {
        resolve();
        return;
      }
      
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${environment.googleMapsApiKey}&libraries=places,geometry&v=weekly`;
      script.async = true;
      script.defer = true;
      
      script.onload = () => {
        console.log('Google Maps API loaded directly');
        resolve();
      };
      
      script.onerror = (error) => {
        console.error('Failed to load Google Maps API directly:', error);
        reject(error);
      };
      
      document.head.appendChild(script);
    });
  }
  
  private initIcons() {
    if (!google || !google.maps) {
      console.warn('Google Maps not available for icon initialization');
      return;
    }
    
    this.icons = {
      vehicle: {
        default: {
          url: 'assets/icons/vehicle-default.svg',
          scaledSize: new google.maps.Size(40, 40),
          anchor: new google.maps.Point(20, 20)
        },
        moving: {
          url: 'assets/icons/vehicle-moving.svg',
          scaledSize: new google.maps.Size(40, 40),
          anchor: new google.maps.Point(20, 20)
        },
        stopped: {
          url: 'assets/icons/vehicle-stopped.svg',
          scaledSize: new google.maps.Size(40, 40),
          anchor: new google.maps.Point(20, 20)
        },
        selected: {
          url: 'assets/icons/vehicle-selected.svg',
          scaledSize: new google.maps.Size(50, 50),
          anchor: new google.maps.Point(25, 25)
        },
        // Vehicle type specific icons
        mini_truck: {
          url: 'assets/icons/vehicles/mini-truck.svg',
          scaledSize: new google.maps.Size(40, 40),
          anchor: new google.maps.Point(20, 20)
        },
        truck: {
          url: 'assets/icons/vehicles/truck.svg',
          scaledSize: new google.maps.Size(45, 45),
          anchor: new google.maps.Point(22.5, 22.5)
        },
        van: {
          url: 'assets/icons/vehicles/van.svg',
          scaledSize: new google.maps.Size(40, 40),
          anchor: new google.maps.Point(20, 20)
        },
        pickup: {
          url: 'assets/icons/vehicles/pickup.svg',
          scaledSize: new google.maps.Size(40, 40),
          anchor: new google.maps.Point(20, 20)
        },
        car: {
          url: 'assets/icons/vehicles/car.svg',
          scaledSize: new google.maps.Size(35, 35),
          anchor: new google.maps.Point(17.5, 17.5)
        },
        trailer: {
          url: 'assets/icons/vehicles/trailer.svg',
          scaledSize: new google.maps.Size(50, 50),
          anchor: new google.maps.Point(25, 25)
        },
        container: {
          url: 'assets/icons/vehicles/container.svg',
          scaledSize: new google.maps.Size(50, 50),
          anchor: new google.maps.Point(25, 25)
        }
      },
      driver: {
        default: {
          url: 'assets/icons/driver-default.svg',
          scaledSize: new google.maps.Size(32, 32),
          anchor: new google.maps.Point(16, 16)
        },
        selected: {
          url: 'assets/icons/driver-selected.svg',
          scaledSize: new google.maps.Size(40, 40),
          anchor: new google.maps.Point(20, 20)
        }
      },
      stop: {
        pickup: {
          url: 'assets/icons/stop-pickup.svg',
          scaledSize: new google.maps.Size(30, 30),
          anchor: new google.maps.Point(15, 15)
        },
        delivery: {
          url: 'assets/icons/stop-delivery.svg',
          scaledSize: new google.maps.Size(30, 30),
          anchor: new google.maps.Point(15, 15)
        },
        checkpoint: {
          url: 'assets/icons/stop-checkpoint.svg',
          scaledSize: new google.maps.Size(25, 25),
          anchor: new google.maps.Point(12.5, 12.5)
        },
        stop: {
          url: 'assets/icons/stop-generic.svg',
          scaledSize: new google.maps.Size(25, 25),
          anchor: new google.maps.Point(12.5, 12.5)
        }
      }
    };
  }
  
  private initMapConfig() {
    this.mapConfig = {
      ...DEFAULT_MAP_CONFIG,
      zoom: 6,
      styles: this.getMapStyles()
    };
  }
  
  private initMap() {
    if (!this.mapContainer || !google || !google.maps) {
      console.error('Map container or Google Maps not available');
      return;
    }
    
    try {
      // Initialize icons and config if not done
      if (!this.icons) {
        this.initIcons();
      }
      
      if (!this.mapConfig) {
        this.initMapConfig();
      }
      
      this.map = new google.maps.Map(this.mapContainer.nativeElement, this.mapConfig);
      
      // Initialize info window
      this.infoWindow = new google.maps.InfoWindow({
        maxWidth: 300
      });
      
      // Initialize marker clusterer
      this.initMarkerClusterer();
      
      // Add map event listeners
      this.addMapListeners();
      
      console.log('Map initialized successfully');
      
      // Initial render
      setTimeout(() => {
        this.updateVehicleMarkers();
        this.updateDriverMarkers();
      }, 100);
      
    } catch (error) {
      console.error('Error initializing map:', error);
    }
  }
  
  private initMarkerClusterer() {
    if (!this.map || typeof MarkerClusterer === 'undefined') {
      console.warn('MarkerClusterer not available');
      return;
    }
    
    this.markerClusterer = new MarkerClusterer(this.map, [], {
      imagePath: 'https://developers.google.com/maps/documentation/javascript/examples/markerclusterer/m',
      maxZoom: 15,
      gridSize: 60,
      styles: [
        {
          url: 'assets/icons/cluster-1.svg',
          height: 50,
          width: 50,
          textColor: '#ffffff',
          textSize: 14,
          anchorText: [0, 0],
          anchorIcon: [25, 25]
        },
        {
          url: 'assets/icons/cluster-2.svg',
          height: 60,
          width: 60,
          textColor: '#ffffff',
          textSize: 16,
          anchorText: [0, 0],
          anchorIcon: [30, 30]
        },
        {
          url: 'assets/icons/cluster-3.svg',
          height: 70,
          width: 70,
          textColor: '#ffffff',
          textSize: 18,
          anchorText: [0, 0],
          anchorIcon: [35, 35]
        }
      ]
    });
  }
  
  private addMapListeners() {
    if (!this.map) return;
    
    // Add click listener to close info window
    this.map.addListener('click', () => {
      if (this.infoWindow) {
        this.infoWindow.close();
      }
    });
    
    // Add bounds changed listener
    this.map.addListener('bounds_changed', () => {
      // Could implement viewport-based filtering here
    });
  }
  
  private updateVehicleMarkers() {
    if (!this.map || !this.vehicles || !this.icons) return;
    
    // Clear existing vehicle markers
    this.clearMarkersByType('vehicle');
    
    // Add new markers
    this.vehicles.forEach(vehicle => {
      if (vehicle.currentLocation) {
        this.addVehicleMarker(vehicle);
      }
    });
    
    // Update marker clusterer
    this.updateMarkerClusterer();
    
    // Fit bounds if showing all vehicles
    if (this.showAllVehicles && this.vehicles.length > 0) {
      this.fitToVehicles();
    }
  }
  
  private addVehicleMarker(vehicle: Vehicle) {
    if (!this.map || !vehicle.currentLocation || !this.icons) return;
    
    const isSelected = this.selectedVehicle?.id === vehicle.id;
    const isMoving = vehicle.speed && vehicle.speed > 5;
    
    // Choose icon based on vehicle type and status
    let icon;
    if (isSelected) {
      icon = this.icons.vehicle.selected;
    } else if (isMoving) {
      icon = this.icons.vehicle.moving;
    } else {
      // Use vehicle type specific icon if available
      // FIXED LINE 422: Using proper this reference

      const vehicleIcons = this.icons.vehicle;

      const typeIcon = vehicleIcons[vehicle.type as keyof typeof vehicleIcons];

      icon = typeIcon || vehicleIcons.default;

    }
    
    // Create marker
    const marker = new google.maps.Marker({
      position: {
        lat: vehicle.currentLocation.lat,
        lng: vehicle.currentLocation.lng
      },
      map: this.map,
      icon: icon,
      title: vehicle.registrationNumber,
      animation: isMoving ? google.maps.Animation.BOUNCE : undefined,
      zIndex: isSelected ? 1000 : 1
    });
    
    // Add click listener
    marker.addListener('click', () => {
      this.onVehicleMarkerClick(vehicle, marker);
    });
    
    // Store marker
    this.markers.set(`vehicle_${vehicle.id}`, {
      id: vehicle.id,
      type: 'vehicle',
      marker: marker,
      data: vehicle
    });
  }
  
  private updateDriverMarkers() {
    if (!this.map || !this.drivers || !this.icons) return;
    
    // Only show drivers if a specific selection is made
    if (!this.selectedTrip && !this.selectedDriver) {
      this.clearMarkersByType('driver');
      return;
    }
    
    this.clearMarkersByType('driver');
    
    this.drivers.forEach(driver => {
      if (driver.currentLocation) {
        this.addDriverMarker(driver);
      }
    });
  }
  
  private addDriverMarker(driver: Driver) {
    if (!this.map || !driver.currentLocation || !this.icons) return;
    
    const isSelected = this.selectedDriver?.id === driver.id;
    
    const marker = new google.maps.Marker({
      position: {
        lat: driver.currentLocation.lat,
        lng: driver.currentLocation.lng
      },
      map: this.map,
      icon: isSelected ? this.icons.driver.selected : this.icons.driver.default,
      title: driver.name,
      zIndex: isSelected ? 1000 : 2
    });
    
    marker.addListener('click', () => {
      this.onDriverMarkerClick(driver, marker);
    });
    
    this.markers.set(`driver_${driver.id}`, {
      id: driver.id,
      type: 'driver',
      marker: marker,
      data: driver
    });
  }
  
  private highlightSelectedTrip() {
    if (!this.map || !this.selectedTrip) {
      this.clearPolylines();
      this.clearCircles();
      return;
    }
    
    this.clearPolylines();
    this.clearCircles();
    
    // Draw trip route if available
    if (this.selectedTrip.routePolyline) {
      this.drawTripRoute(this.selectedTrip);
    }
    
    // Add stop markers
    if (this.selectedTrip.stops) {
      this.addStopMarkers(this.selectedTrip);
    }
    
    // Fit bounds to show entire trip
    this.fitToTrip(this.selectedTrip);
  }
  
  private drawTripRoute(trip: Trip) {
    if (!this.map || !trip.routePolyline) return;
    
    try {
      // Decode polyline
      const path = this.decodePolyline(trip.routePolyline);
      
      const polyline = new google.maps.Polyline({
        path: path,
        geodesic: true,
        strokeColor: this.getTripColor(trip),
        strokeOpacity: 0.8,
        strokeWeight: 4,
        map: this.map
      });
      
      this.polylines.push(polyline);
      
      // Add start and end markers if coordinates available
      if (trip.originCoords) {
        this.addRouteEndpointMarker(trip.originCoords, 'start', trip);
      }
      if (trip.destinationCoords) {
        this.addRouteEndpointMarker(trip.destinationCoords, 'end', trip);
      }
      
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
  
  private addRouteEndpointMarker(position: { lat: number; lng: number }, type: 'start' | 'end', trip: Trip) {
    if (!this.map || !this.icons) return;
    
    const marker = new google.maps.Marker({
      position: position,
      map: this.map,
      icon: {
        url: type === 'start' ? 'assets/icons/route-start.svg' : 'assets/icons/route-end.svg',
        scaledSize: new google.maps.Size(32, 32)
      },
      title: type === 'start' ? 'Trip Start' : 'Trip End',
      zIndex: 3
    });
    
    this.markers.set(`trip_${type}_${trip.id}`, {
      id: `${type}_${trip.id}`,
      type: 'stop',
      marker: marker,
      data: { type, tripId: trip.id }
    });
  }
  
  private addStopMarkers(trip: Trip) {
    if (!trip.stops || !this.map || !this.icons) return;
    
    trip.stops.forEach((stop, index) => {
      let icon;
      switch (stop.type) {
        case TripStopType.PICKUP:
          icon = this.icons.stop.pickup;
          break;
        case TripStopType.DELIVERY:
          icon = this.icons.stop.delivery;
          break;
        case TripStopType.CHECKPOINT:
          icon = this.icons.stop.checkpoint;
          break;
        default:
          icon = this.icons.stop.stop;
      }
      
      const marker = new google.maps.Marker({
        position: stop.location,
        map: this.map,
        icon: icon,
        title: `${stop.sequence}. ${stop.name}`,
        label: {
          text: (index + 1).toString(),
          color: '#ffffff',
          fontSize: '12px',
          fontWeight: 'bold'
        },
        zIndex: 4
      });
      
      marker.addListener('click', () => {
        this.showStopInfo(stop, marker);
      });
      
      this.markers.set(`stop_${trip.id}_${stop.sequence}`, {
        id: `stop_${stop.sequence}`,
        type: 'stop',
        marker: marker,
        data: { ...stop, tripId: trip.id }
      });
    });
  }
  
  private highlightSelectedVehicle() {
    if (!this.selectedVehicle || !this.map) return;
    
    // Clear previous selections
    this.clearSelectionHighlights();
    
    // Center map on selected vehicle
    if (this.selectedVehicle.currentLocation) {
      this.map.panTo({
        lat: this.selectedVehicle.currentLocation.lat,
        lng: this.selectedVehicle.currentLocation.lng
      });
      this.map.setZoom(12);
      
      // Add accuracy circle
      if (this.selectedVehicle.currentLocation.accuracy) {
        const circle = new google.maps.Circle({
          map: this.map,
          center: {
            lat: this.selectedVehicle.currentLocation.lat,
            lng: this.selectedVehicle.currentLocation.lng
          },
          radius: this.selectedVehicle.currentLocation.accuracy,
          fillColor: '#4285F4',
          fillOpacity: 0.1,
          strokeColor: '#4285F4',
          strokeOpacity: 0.3,
          strokeWeight: 1
        });
        
        this.circles.push(circle);
      }
    }
    
    // Update marker appearance
    this.updateMarkerAppearance();
  }
  
  private highlightSelectedDriver() {
    if (!this.selectedDriver || !this.map) return;
    
    this.clearSelectionHighlights();
    
    if (this.selectedDriver.currentLocation) {
      this.map.panTo({
        lat: this.selectedDriver.currentLocation.lat,
        lng: this.selectedDriver.currentLocation.lng
      });
      this.map.setZoom(14);
    }
    
    this.updateMarkerAppearance();
  }
  
  private updateMarkerAppearance() {
    if (!this.icons) return;
    
    this.markers.forEach((mapMarker, key) => {
      if (mapMarker.type === 'vehicle') {
        const isSelected = this.selectedVehicle?.id === mapMarker.id;
        const isMoving = mapMarker.data.speed && mapMarker.data.speed > 5;
        
        let icon;
        if (isSelected) {
          icon = this.icons.vehicle.selected;
        } else if (isMoving) {
          icon = this.icons.vehicle.moving;
        } else {
          // Use vehicle type specific icon
           const vehicleIcons = this.icons.vehicle;

          const typeIcon = vehicleIcons[mapMarker.data.type as keyof typeof vehicleIcons];

          icon = typeIcon || vehicleIcons.default;
        }
        
        mapMarker.marker.setIcon(icon);
        mapMarker.marker.setZIndex(isSelected ? 1000 : 1);
        
        if (isMoving && !isSelected) {
          mapMarker.marker.setAnimation(google.maps.Animation.BOUNCE);
        } else {
          mapMarker.marker.setAnimation(undefined);
        }
      } else if (mapMarker.type === 'driver') {
        const isSelected = this.selectedDriver?.id === mapMarker.id;
        mapMarker.marker.setIcon(
          isSelected ? this.icons.driver.selected : this.icons.driver.default
        );
        mapMarker.marker.setZIndex(isSelected ? 1000 : 2);
      }
    });
  }
  
  private toggleVehicleVisibility() {
    if (!this.map) return;
    
    this.markers.forEach((mapMarker, key) => {
      if (mapMarker.type === 'vehicle') {
        if (this.showAllVehicles) {
          // FIXED: Type safety for setMap
          mapMarker.marker.setMap(this.map as google.maps.Map);
        } else {
          // Only show vehicles that are selected or part of selected trip
          const shouldShow = 
            this.selectedVehicle?.id === mapMarker.id ||
            (this.selectedTrip && this.selectedTrip.vehicleId === mapMarker.id);
          
          mapMarker.marker.setMap(shouldShow ? (this.map as google.maps.Map) : null);
        }
      }
    });
    
    // Update marker clusterer
    this.updateMarkerClusterer();
  }
  
  // Event handlers
  private onVehicleMarkerClick(vehicle: Vehicle, marker: google.maps.Marker) {
    this.vehicleSelected.emit(vehicle);
    this.showVehicleInfo(vehicle, marker);
  }
  
  private onDriverMarkerClick(driver: Driver, marker: google.maps.Marker) {
    this.driverSelected.emit(driver);
    this.showDriverInfo(driver, marker);
  }
  
  private showVehicleInfo(vehicle: Vehicle, marker: google.maps.Marker) {
    if (!this.infoWindow || !this.map) return;
    
    const status = this.getVehicleStatusText(vehicle.status);
    const capacity = vehicle.specifications?.capacity ? `${vehicle.specifications.capacity} kg` : 'N/A';
    
    const content = `
      <div class="map-info-window">
        <div class="info-header">
          <h4>${vehicle.registrationNumber}</h4>
          <span class="badge status-${vehicle.status}">${status}</span>
        </div>
        <div class="info-content">
          <p><strong>Model:</strong> ${vehicle.make} ${vehicle.model}</p>
          <p><strong>Type:</strong> ${vehicle.type}</p>
          <p><strong>Capacity:</strong> ${capacity}</p>
          ${vehicle.speed ? `<p><strong>Speed:</strong> ${vehicle.speed.toFixed(1)} km/h</p>` : ''}
          ${vehicle.odometer ? `<p><strong>Odometer:</strong> ${vehicle.odometer.toLocaleString()} km</p>` : ''}
          ${vehicle.fuelLevel ? `<p><strong>Fuel Level:</strong> ${vehicle.fuelLevel}%</p>` : ''}
          ${vehicle.currentLocation ? `
            <p><strong>Location:</strong> 
              ${vehicle.currentLocation.lat.toFixed(6)}, ${vehicle.currentLocation.lng.toFixed(6)}
            </p>
          ` : ''}
          ${vehicle.lastUpdated ? `
            <p><strong>Last Updated:</strong> 
              ${this.formatTimeAgo(new Date(vehicle.lastUpdated))}
            </p>
          ` : ''}
        </div>
        <div class="info-actions">
          <button class="btn-select" onclick="window.dispatchEvent(new CustomEvent('selectVehicle', {detail: '${vehicle.id}'}))">
            Select Vehicle
          </button>
          <button class="btn-center" onclick="window.dispatchEvent(new CustomEvent('centerOnVehicle', {detail: '${vehicle.id}'}))">
            Center Map
          </button>
        </div>
      </div>
    `;
    
    this.infoWindow.setContent(content);
    this.infoWindow.open(this.map, marker);
  }
  
  private showDriverInfo(driver: Driver, marker: google.maps.Marker) {
    if (!this.infoWindow || !this.map) return;
    
    const status = this.getDriverStatusText(driver.status);
    
    const content = `
      <div class="map-info-window">
        <div class="info-header">
          <h4>${driver.name}</h4>
          <span class="badge status-${driver.status}">${status}</span>
        </div>
        <div class="info-content">
          <p><strong>License:</strong> ${driver.licenseNumber}</p>
          <p><strong>Contact:</strong> ${driver.contactNumber}</p>
          <p><strong>Employee ID:</strong> ${driver.employeeId}</p>
          ${driver.rating ? `<p><strong>Rating:</strong> ${driver.rating}/5</p>` : ''}
          ${driver.metrics?.totalTrips ? `<p><strong>Total Trips:</strong> ${driver.metrics.totalTrips}</p>` : ''}
          ${driver.metrics?.safetyScore ? `<p><strong>Safety Score:</strong> ${driver.metrics.safetyScore}</p>` : ''}
          ${driver.currentLocation ? `
            <p><strong>Location:</strong> 
              ${driver.currentLocation.lat.toFixed(6)}, ${driver.currentLocation.lng.toFixed(6)}
            </p>
          ` : ''}
          ${driver.lastUpdated ? `
            <p><strong>Last Updated:</strong> ${this.formatTimeAgo(new Date(driver.lastUpdated))}</p>
          ` : ''}
        </div>
        <div class="info-actions">
          <button class="btn-select" onclick="window.dispatchEvent(new CustomEvent('selectDriver', {detail: '${driver.id}'}))">
            Select Driver
          </button>
        </div>
      </div>
    `;
    
    this.infoWindow.setContent(content);
    this.infoWindow.open(this.map, marker);
  }
  
  private showStopInfo(stop: TripStop, marker: google.maps.Marker) {
    if (!this.infoWindow || !this.map) return;
    
    const content = `
      <div class="map-info-window">
        <div class="info-header">
          <h4>${stop.name}</h4>
          <span class="badge stop-${stop.type}">${stop.type}</span>
        </div>
        <div class="info-content">
          <p><strong>Sequence:</strong> ${stop.sequence}</p>
          ${stop.address ? `<p><strong>Address:</strong> ${stop.address}</p>` : ''}
          ${stop.contactPerson ? `<p><strong>Contact:</strong> ${stop.contactPerson} ${stop.contactPhone ? `(${stop.contactPhone})` : ''}</p>` : ''}
          ${stop.arrivedAt ? `<p><strong>Arrived:</strong> ${this.formatDateTime(stop.arrivedAt)}</p>` : ''}
          ${stop.departedAt ? `<p><strong>Departed:</strong> ${this.formatDateTime(stop.departedAt)}</p>` : ''}
          ${stop.status ? `<p><strong>Status:</strong> ${stop.status}</p>` : ''}
        </div>
      </div>
    `;
    
    this.infoWindow.setContent(content);
    this.infoWindow.open(this.map, marker);
  }
  
  // Public API methods
  fitToVehicles() {
  if (!this.map || this.vehicles.length === 0) return;
  
  const bounds = new google.maps.LatLngBounds();
  
  this.vehicles.forEach(vehicle => {
    if (vehicle.currentLocation) {
      bounds.extend({
        lat: vehicle.currentLocation.lat,
        lng: vehicle.currentLocation.lng
      });
    }
  });
  
  if (!bounds.isEmpty()) {
    // FIXED: Use correct Google Maps API types
    const padding: number | google.maps.Padding = 100;
    
    this.map.fitBounds(bounds, padding);
  }
}
  
  fitToTrip(trip: Trip) {
  if (!this.map) return;
  
  const bounds = new google.maps.LatLngBounds();
  
  // Include origin and destination
  if (trip.originCoords) {
    bounds.extend(trip.originCoords);
  }
  if (trip.destinationCoords) {
    bounds.extend(trip.destinationCoords);
  }
  
  // Include stops
  if (trip.stops) {
    trip.stops.forEach(stop => {
      bounds.extend(stop.location);
    });
  }
  
  // Include current vehicle location if available
  const tripVehicle = this.vehicles.find(v => v.id === trip.vehicleId);
  if (tripVehicle?.currentLocation) {
    bounds.extend({
      lat: tripVehicle.currentLocation.lat,
      lng: tripVehicle.currentLocation.lng
    });
  }
  
  if (!bounds.isEmpty()) {
    // FIXED: Use correct padding type
    const padding: number | google.maps.Padding = 50;
    
    this.map.fitBounds(bounds, padding);
  } else {
    // Fallback to default view
    if (this.mapConfig) {
      this.map.setCenter(this.mapConfig.center);
      this.map.setZoom(this.mapConfig.zoom);
    }
  }
}
  
  centerOnLocation(lat: number, lng: number, zoom: number = 14) {
    if (!this.map) return;
    
    this.map.panTo({ lat, lng });
    this.map.setZoom(zoom);
  }
  
  zoomIn() {
    if (!this.map) return;
    const currentZoom = this.map.getZoom();
    if (currentZoom !== undefined) {
      this.map.setZoom(currentZoom + 1);
    }
  }
  
  zoomOut() {
    if (!this.map) return;
    const currentZoom = this.map.getZoom();
    if (currentZoom !== undefined) {
      this.map.setZoom(currentZoom - 1);
    }
  }
  
  resetView() {
    if (!this.map || !this.mapConfig) return;
    this.map.setCenter(this.mapConfig.center);
    this.map.setZoom(this.mapConfig.zoom);
  }
  
  // Cleanup methods
  private clearMarkersByType(type: string) {
    const toRemove: string[] = [];
    
    this.markers.forEach((mapMarker, key) => {
      if (mapMarker.type === type) {
        mapMarker.marker.setMap(null);
        if (mapMarker.infoWindow) {
          mapMarker.infoWindow.close();
        }
        toRemove.push(key);
      }
    });
    
    toRemove.forEach(key => this.markers.delete(key));
  }
  
  private clearAllMarkers() {
    this.markers.forEach(mapMarker => {
      mapMarker.marker.setMap(null);
      if (mapMarker.infoWindow) {
        mapMarker.infoWindow.close();
      }
    });
    this.markers.clear();
    
    if (this.markerClusterer) {
      this.markerClusterer.clearMarkers();
    }
  }
  
  private clearPolylines() {
    this.polylines.forEach(polyline => {
      polyline.setMap(null);
    });
    this.polylines = [];
  }
  
  private clearCircles() {
    this.circles.forEach(circle => {
      circle.setMap(null);
    });
    this.circles = [];
  }
  
  private clearSelectionHighlights() {
    this.clearPolylines();
    this.clearCircles();
    
    // Clear stop markers
    this.clearMarkersByType('stop');
  }
  
  private updateMarkerClusterer() {
    if (!this.markerClusterer || !this.map) return;
    
    const vehicleMarkers = Array.from(this.markers.values())
      .filter(mapMarker => mapMarker.type === 'vehicle')
      .map(mapMarker => mapMarker.marker);
    
    this.markerClusterer.clearMarkers();
    this.markerClusterer.addMarkers(vehicleMarkers);
  }
  
  // Helper methods
  private getVehicleStatusText(status: VehicleStatus): string {
    switch (status) {
      case VehicleStatus.AVAILABLE: return 'Available';
      case VehicleStatus.ON_TRIP: return 'On Trip';
      case VehicleStatus.MAINTENANCE: return 'Maintenance';
      case VehicleStatus.OFFLINE: return 'Offline';
      case VehicleStatus.RESERVED: return 'Reserved';
      default: return status;
    }
  }
  
  private getDriverStatusText(status: DriverStatus): string {
    switch (status) {
      case DriverStatus.AVAILABLE: return 'Available';
      case DriverStatus.ON_TRIP: return 'On Trip';
      case DriverStatus.OFF_DUTY: return 'Off Duty';
      case DriverStatus.BREAK: return 'On Break';
      case DriverStatus.LEAVE: return 'On Leave';
      case DriverStatus.TRAINING: return 'Training';
      case DriverStatus.SUSPENDED: return 'Suspended';
      default: return status;
    }
  }
  
  private getTripColor(trip: Trip): string {
    switch (trip.status) {
      case TripStatus.IN_PROGRESS: return '#34A853'; // Green
      case TripStatus.DELAYED: return '#FBBC05'; // Yellow
      case TripStatus.COMPLETED: return '#4285F4'; // Blue
      case TripStatus.CANCELLED: return '#EA4335'; // Red
      case TripStatus.PENDING: return '#9AA0A6'; // Gray
      case TripStatus.ASSIGNED: return '#4285F4'; // Blue
      default: return '#666666'; // Gray
    }
  }
  
  private formatDateTime(date: Date | string): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
  
  private formatTimeAgo(date: Date): string {
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (seconds < 60) return `${seconds} seconds ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
    return `${Math.floor(seconds / 86400)} days ago`;
  }
  
  private getMapStyles(): google.maps.MapTypeStyle[] {
    return [
      {
        "elementType": "geometry",
        "stylers": [{ "color": "#f5f5f5" }]
      },
      {
        "elementType": "labels.icon",
        "stylers": [{ "visibility": "off" }]
      },
      {
        "elementType": "labels.text.fill",
        "stylers": [{ "color": "#616161" }]
      },
      {
        "elementType": "labels.text.stroke",
        "stylers": [{ "color": "#f5f5f5" }]
      },
      {
        "featureType": "administrative.land_parcel",
        "elementType": "labels.text.fill",
        "stylers": [{ "color": "#bdbdbd" }]
      },
      {
        "featureType": "poi",
        "elementType": "geometry",
        "stylers": [{ "color": "#eeeeee" }]
      },
      {
        "featureType": "poi",
        "elementType": "labels.text.fill",
        "stylers": [{ "color": "#757575" }]
      },
      {
        "featureType": "poi.park",
        "elementType": "geometry",
        "stylers": [{ "color": "#e5e5e5" }]
      },
      {
        "featureType": "poi.park",
        "elementType": "labels.text.fill",
        "stylers": [{ "color": "#9e9e9e" }]
      },
      {
        "featureType": "road",
        "elementType": "geometry",
        "stylers": [{ "color": "#ffffff" }]
      },
      {
        "featureType": "road.arterial",
        "elementType": "labels.text.fill",
        "stylers": [{ "color": "#757575" }]
      },
      {
        "featureType": "road.highway",
        "elementType": "geometry",
        "stylers": [{ "color": "#dadada" }]
      },
      {
        "featureType": "road.highway",
        "elementType": "labels.text.fill",
        "stylers": [{ "color": "#616161" }]
      },
      {
        "featureType": "road.local",
        "elementType": "labels.text.fill",
        "stylers": [{ "color": "#9e9e9e" }]
      },
      {
        "featureType": "transit.line",
        "elementType": "geometry",
        "stylers": [{ "color": "#e5e5e5" }]
      },
      {
        "featureType": "transit.station",
        "elementType": "geometry",
        "stylers": [{ "color": "#eeeeee" }]
      },
      {
        "featureType": "water",
        "elementType": "geometry",
        "stylers": [{ "color": "#c9c9c9" }]
      },
      {
        "featureType": "water",
        "elementType": "labels.text.fill",
        "stylers": [{ "color": "#9e9e9e" }]
      }
    ];
  }
  

  
  // Traffic layer
  private trafficLayer: google.maps.TrafficLayer | null = null;
  
  toggleTrafficLayer() {
    if (!this.map) return;
    
    if (!this.trafficLayer) {
      this.trafficLayer = new google.maps.TrafficLayer();
    }
    
    if (this.trafficLayer.getMap()) {
      this.trafficLayer.setMap(null);
    } else {
      this.trafficLayer.setMap(this.map);
    }
  }

  
toggleSatelliteView(): void {
  // Implementation for toggling satellite view
  console.log('Toggling satellite view');
}

toggleHeatmap(): void {
  // Implementation for toggling heatmap
  console.log('Toggling heatmap');
}

toggleClustering(): void {
  // Implementation for toggling clustering
  console.log('Toggling clustering');
}

toggleDarkMode(): void {
  // Implementation for toggling dark mode
  console.log('Toggling dark mode');
}


}