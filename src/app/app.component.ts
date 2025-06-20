import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CustomizerSettingsService } from '../app/components/customizer-settings/customizer-settings.service';
import { ToggleService } from '../app/components/common/header/toggle.service';
import { AuthService } from './shared/services/auth.service';
import { skip } from 'rxjs/internal/operators/skip';
import { LocationService } from './shared/services/location.service';
import { VehicleTypeMasterService } from './modules/vehicle-type-master/vehicle-type-master.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent implements OnInit {
  title = 'VMS -  Complete Fleet Management System';

  isToggled = false;
  isUserLoggedIn = false;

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

  ngOnInit(): void {
    console.log('App Component init');
    this.auth.user$.pipe(skip(1)).subscribe(user => {
      //   console.log('app component init path:', this.location.path());
      // console.log('app component init user:', user);

      if (!!user && !user.isAnonymous) {
      //if (true) {
        this.isUserLoggedIn = true;
        //fetch location every 5 minutes
        this.locationService.getLocationAtInterval(1000 * 60 * 5); 
          
        // const storedRoute = localStorage.getItem('currentRoute');
        // if (storedRoute) {
        //   this.router.navigateByUrl(storedRoute);
        // } else {
        this.router.navigate(['/issue-dashboard']);  
        // this.auth.getAccountId();   
        
        // }
      } else {
        // else if (this.location.path().split('/')[2] !== 'login') {
        // this.auth.anonymousLogin();
        // console.log('eseif',this.location.path().split('/')[2]);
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
