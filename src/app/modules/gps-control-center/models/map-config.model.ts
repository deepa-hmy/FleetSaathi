export interface MapConfig {
  // Initial view
  center: {
    lat: number;
    lng: number;
  };
  zoom: number;
  
  // Limits
  minZoom: number;
  maxZoom: number;
  
  // Controls
  mapTypeControl: boolean;
  streetViewControl: boolean;
  zoomControl: boolean;
  fullscreenControl: boolean;
  
  // Map type
  mapTypeId: 'roadmap' | 'satellite' | 'hybrid' | 'terrain';
  
  // Styling
  styles?: any[];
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
  mapTypeId: 'roadmap'
};