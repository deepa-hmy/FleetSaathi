import { Component } from '@angular/core';
import { CustomizerSettingsService } from './customizer-settings.service';
import { FlexibleDashboardService,CheckBoxFields } from 'src/app/shared/services/flexibledashboard.service';

@Component({
  selector: 'app-customizer-settings',
  templateUrl: './customizer-settings.component.html',
  styleUrls: ['./customizer-settings.component.scss'],
})
export class CustomizerSettingsComponent {
  isToggled = false;
  isMainHeaderActive=false;
  isDashboardOpen=false;

  constructor(public themeService: CustomizerSettingsService, 
    public flexibleDashboardService:FlexibleDashboardService) {
    this.themeService.isToggled$.subscribe(isToggled => {
      this.isToggled = isToggled;
    });
  }

  toggleTheme() {
    this.themeService.toggleTheme();
  }

  toggleSidebarTheme() {
    this.themeService.toggleSidebarTheme();
  }

  toggleRightSidebarTheme() {
    this.themeService.toggleRightSidebarTheme();
  }

  toggleHideSidebarTheme() {
    this.themeService.toggleHideSidebarTheme();
  }

  toggleHeaderTheme() {
    this.themeService.toggleHeaderTheme();
  }

  toggleCardBorderTheme() {
    this.themeService.toggleCardBorderTheme();
  }

  toggleCardBorderRadiusTheme() {
    this.themeService.toggleCardBorderRadiusTheme();
  }

  toggle() {
    this.themeService.toggle();
    this.isDashboardOpen= location.href.includes('/dashboard');
  }

  toggleRTLEnabledTheme() {
    this.themeService.toggleRTLEnabledTheme();
  }

  toggleMainHeader(){
    this.isMainHeaderActive=!this.isMainHeaderActive;
    this.flexibleDashboardService.toggleMainHeaderActive();
  }
  
}
