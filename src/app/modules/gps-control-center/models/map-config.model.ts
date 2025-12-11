export enum MapType {
  ROADMAP = 'roadmap',
  SATELLITE = 'satellite',
  HYBRID = 'hybrid',
  TERRAIN = 'terrain'
}

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

// Define the actual Google Maps style element types
export type MapStyleElementType = 
  | 'all'
  | 'geometry'
  | 'geometry.fill'
  | 'geometry.stroke'
  | 'labels'
  | 'labels.icon'
  | 'labels.text'
  | 'labels.text.fill'
  | 'labels.text.stroke';

export interface MapStyle {
  elementType?: MapStyleElementType;
  featureType?: string;
  stylers: Array<{
    [key: string]: string | number | boolean;
  }>;
}

export interface MapMarkerConfig {
  icon?: string | {
    url: string;
    scaledSize?: { width: number; height: number };
    anchor?: { x: number; y: number };
  };
  label?: string;
  animation?: 'BOUNCE' | 'DROP';
  draggable?: boolean;
  visible?: boolean;
}

export interface MapRouteConfig {
  strokeColor: string;
  strokeOpacity: number;
  strokeWeight: number;
  geodesic?: boolean;
  icons?: Array<{
    icon: { path: string };
    offset: string;
    repeat: string;
  }>;
}

export interface MapClusterConfig {
  gridSize?: number;
  maxZoom?: number;
  styles?: Array<{
    url: string;
    height: number;
    width: number;
    textColor?: string;
    textSize?: number;
  }>;
}

export interface MapConfig {
  // Initial view
  center: {
    lat: number;
    lng: number;
  };
  zoom: number;
  bounds?: MapBounds;
  
  // Zoom limits
  minZoom: number;
  maxZoom: number;
  
  // Controls
  mapTypeControl: boolean;
  streetViewControl: boolean;
  zoomControl: boolean;
  fullscreenControl: boolean;
  scaleControl: boolean;
  rotateControl: boolean;
  
  // Interaction
  draggable: boolean;
  scrollwheel: boolean;
  disableDoubleClickZoom: boolean;
  gestureHandling: 'auto' | 'greedy' | 'cooperative' | 'none';
  
  // Map type
  mapTypeId: MapType;
  
  // Styling
  styles?: MapStyle[];
  
  // Custom configuration
  markers?: {
    [key: string]: MapMarkerConfig;
  };
  
  routes?: {
    planned?: MapRouteConfig;
    actual?: MapRouteConfig;
    alternative?: MapRouteConfig;
  };
  
  clustering?: MapClusterConfig;
  
  // Performance
  maxTiles?: number;
  tileSize?: number;
}

// Default map configuration
export const DEFAULT_MAP_CONFIG: MapConfig = {
  center: { lat: 20.5937, lng: 78.9629 }, // Center of India
  zoom: 5,
  minZoom: 3,
  maxZoom: 18,
  
  mapTypeControl: true,
  streetViewControl: false,
  zoomControl: true,
  fullscreenControl: true,
  scaleControl: true,
  rotateControl: false,
  
  draggable: true,
  scrollwheel: true,
  disableDoubleClickZoom: false,
  gestureHandling: 'auto',
  
  mapTypeId: MapType.ROADMAP,
  
  routes: {
    planned: {
      strokeColor: '#4285F4',
      strokeOpacity: 0.8,
      strokeWeight: 4,
      geodesic: true
    },
    actual: {
      strokeColor: '#34A853',
      strokeOpacity: 1,
      strokeWeight: 4,
      geodesic: true
    },
    alternative: {
      strokeColor: '#FBBC05',
      strokeOpacity: 0.6,
      strokeWeight: 3,
      geodesic: true
    }
  }
};

// Factory function for creating map config
export function createMapConfig(overrides: Partial<MapConfig> = {}): MapConfig {
  return {
    ...DEFAULT_MAP_CONFIG,
    ...overrides
  };
}

// Type for map events
export interface MapEvent {
  type: string;
  latLng?: { lat: number; lng: number };
  target?: any;
  [key: string]: any;
}