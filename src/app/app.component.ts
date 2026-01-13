import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CustomizerSettingsService } from '../app/components/customizer-settings/customizer-settings.service';
import { ToggleService } from '../app/components/common/header/toggle.service';
import { AuthService } from './shared/services/auth.service';
import { skip } from 'rxjs/internal/operators/skip';
import { LocationService } from './shared/services/location.service';
import { environment } from '../environments/environment';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent implements OnInit {
  title = 'VMS - Complete Fleet Management System';
  
  isToggled = false;
  isUserLoggedIn = false;
  isGoogleMapsLoading = false;
  googleMapsLoadError = false;

  constructor(
    public router: Router,
    private toggleService: ToggleService,
    public themeService: CustomizerSettingsService,
    private auth: AuthService,
    private locationService: LocationService
  ) {
    this.toggleService.isToggled$.subscribe(isToggled => {
      this.isToggled = isToggled;
    });
  }

  async ngOnInit(): Promise<void> {
    console.log('App Component init');
    
    // Initialize Google Maps API in background
    this.initializeGoogleMaps();
    
    this.auth.user$.pipe(skip(1)).subscribe(user => {
      if (!!user && !user.isAnonymous) {
        this.isUserLoggedIn = true;
        // Fetch location every 5 minutes
        this.locationService.getLocationAtInterval(1000 * 60 * 5); 
        this.router.navigate(['/issue-dashboard']);  
      } else {
        this.isUserLoggedIn = false;
        this.locationService.stopLocationFetch();
        this.router.navigate(['/auth']);
        localStorage.setItem('AID','');
        localStorage.setItem('AccountuserID', '');   
        localStorage.setItem('ExpiryDate', '');
        localStorage.setItem('loginUserName', '');   
      }
    });
  }

  private async initializeGoogleMaps(): Promise<void> {
    // Only initialize if API key exists
    if (!environment.googleMapsApiKey) {
      console.warn('Google Maps API key not configured in environment');
      return;
    }

    this.isGoogleMapsLoading = true;
    
    try {
      // Dynamically import the Google Maps loader
      const { setOptions, importLibrary } = await import('@googlemaps/js-api-loader');
      
      // Set global options (called only once)
      setOptions({
        key: environment.googleMapsApiKey,
        v: 'weekly',
        libraries: ['maps', 'marker', 'places', 'geometry']
      });

      // Pre-load essential libraries in background
      // Don't await - let it load in background
      importLibrary('maps').then(() => {
        console.log('Google Maps core library loaded');
      });
      
      importLibrary('marker').then(() => {
        console.log('Google Maps marker library loaded');
      });

      console.log('Google Maps API initialization started');
      this.isGoogleMapsLoading = false;
      
    } catch (error) {
      console.error('Failed to initialize Google Maps:', error);
      this.isGoogleMapsLoading = false;
      this.googleMapsLoadError = true;
      
      // You might want to show a toast notification here
      // this.notificationService.showError('Failed to load Google Maps');
    }
  }

  // Optional: Method to manually retry Google Maps loading
  retryGoogleMapsLoad() {
    this.googleMapsLoadError = false;
    this.initializeGoogleMaps();
  }

  // Check if Google Maps is available
  isGoogleMapsAvailable(): boolean {
    return !this.isGoogleMapsLoading && !this.googleMapsLoadError && !!window.google?.maps;
  }

  toggleRightSidebarTheme() {
    this.themeService.toggleRightSidebarTheme();
  }

  toggleHideSidebarTheme() {
    this.themeService.toggleHideSidebarTheme();
  }

  toggleCardBorderTheme() {
    this.themeService.toggleCardBorderTheme();
  }

  toggleTheme() {
    this.themeService.toggleTheme();
  }

  toggleCardBorderRadiusTheme() {
    this.themeService.toggleCardBorderRadiusTheme();
  }

  toggleRTLEnabledTheme() {
    this.themeService.toggleRTLEnabledTheme();
  }
}