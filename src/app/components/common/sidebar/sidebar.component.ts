import { Component, OnInit } from '@angular/core';
import { ToggleService } from '../header/toggle.service';
import { CustomizerSettingsService } from '../../customizer-settings/customizer-settings.service';
import { FlexibleDashboardService } from 'src/app/shared/services/flexibledashboard.service';
import { Router } from '@angular/router';
import { ReportsService } from 'src/app/modules/report/report.service';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss'],
})
export class SidebarComponent implements OnInit {
  panelOpenState = false;
  dashboardOpenState = false;
  myDashboardOpenState = false;
  mySharedDashboardOpenState = false;
  systemDashboardOpenState = false;
  sharedDashboardOpenState = false;
  dashboards: any[] = [];
  dashboardList: any[] = [];
  sharedDashboardList: any[] = [];
  systemDashboardList: any[] = [
    {
      id: '',
      _name: 'Vehicle',
      _layout: this.flexibleDashboardService.initialLayout,
      _sharedUsers: [''],
      _owner: 'default',
    },

    {
      id: '',
      _name: 'Maintenance',
      _layout: this.flexibleDashboardService.initialLayout,
      _sharedUsers: [''],
      _owner: 'default',
    },

    {
      id: '',
      _name: 'Service',
      _layout: this.flexibleDashboardService.initialLayout,
      _sharedUsers: [''],
      _owner: 'default',
    },

    {
      id: '',
      _name: 'Inspection',
      _layout: this.flexibleDashboardService.initialLayout,
      _sharedUsers: [''],
      _owner: 'default',
    },

    {
      id: '',
      _name: 'Tyre',
      _layout: this.flexibleDashboardService.initialLayout,
      _sharedUsers: [''],
      _owner: 'default',
    },

    {
      id: '',
      _name: 'Inventory',
      _layout: this.flexibleDashboardService.initialLayout,
      _sharedUsers: [''],
      _owner: 'default',
    },

    {
      id: '',
      _name: 'GPS',
      _layout: this.flexibleDashboardService.initialLayout,
      _sharedUsers: [''],
      _owner: 'default',
    },
  ];
  isToggled = false;
  showSettings = false;
  moduleList: any[] = [
    // {
    //   id: 1,
    //   name: 'Trip Summary',
    //   link:'tripSchedule'
    // },
    // {
    //   id: 2,
    //   name: 'Trip Details',
    //   link:'tripSchedule'
    // },
    // {
    //   id: 3,
    //   name: 'Missing / Expired Document',
    //   link:'documentSchedule'
    // },
    // {
    //   id: 4,
    //   name: 'Document Expiry Tracker',
    //   link:'documentSchedule'
    // },
    // {
    //   id: 5,
    //   name: 'Document Inventory',
    //   link:'documentSchedule'
    // }
    {
      id: 1,
      name: 'Trip',
      link: 'tripSchedule',
    },
    {
      id: 2,
      name: 'Document',
      link: 'documentSchedule',
    },
  ];

  constructor(
    private toggleService: ToggleService,
    public themeService: CustomizerSettingsService,
    public flexibleDashboardService: FlexibleDashboardService,
    public reportService: ReportsService,
    private router: Router
  ) {
    this.toggleService.isToggled$.subscribe(isToggled => {
      this.isToggled = isToggled;
    });
  }

  ngOnInit(): void {
    this.dashboardList = this.flexibleDashboardService.getMyDashboards();
    this.sharedDashboardList =
      this.flexibleDashboardService.getSharedDashboards();
  }

  toggleSettings() {
    this.showSettings = !this.showSettings;
  }

  toggle() {
    this.toggleService.toggle();
  }

  toggleSidebarTheme() {
    this.themeService.toggleSidebarTheme();
  }

  toggleHideSidebarTheme() {
    this.themeService.toggleHideSidebarTheme();
  }
  selectMyDashboard(dashboardName: string) {
    this.router.navigate(['/issue-dashboard']);
    this.flexibleDashboardService.selectDashboard = dashboardName;
    const filteredDashboard = this.dashboardList.find(
      (x: { [x: string]: any }) =>
        x['_name'] == this.flexibleDashboardService.selectDashboard
    );
    if (filteredDashboard != undefined){
       this.flexibleDashboardService.setLayout(filteredDashboard._layout);
      this.flexibleDashboardService.isSetDefault.next(filteredDashboard['isDefault']);
     }
  }

  selectSharedDashboard(dashboardName: string) {
    this.flexibleDashboardService.setSharedSelectedDashboard(dashboardName);
    this.router.navigate(['/shareddashboard']);
  }

  selectSystemDashboard(dashboardName: string) {
    //this.flexibleDashboardService.setSharedSelectedDashboard(dashboardName);
    this.router.navigate(['/issue-dashboard']);
  }
}
