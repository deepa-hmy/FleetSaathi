import { Component } from '@angular/core';
import { CustomizerSettingsService } from '../../../customizer-settings/customizer-settings.service';

@Component({
  selector: 'app-lms-planning',
  templateUrl: './lms-planning.component.html',
  styleUrls: ['./lms-planning.component.scss'],
})
export class LmsPlanningComponent {
  constructor(public themeService: CustomizerSettingsService) {}

  toggleRTLEnabledTheme() {
    this.themeService.toggleRTLEnabledTheme();
  }
}
