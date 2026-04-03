import { AfterViewInit, Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { ToggleService } from '../header/toggle.service';
import { CustomizerSettingsService } from '../../customizer-settings/customizer-settings.service';
import { FlexibleDashboardService } from 'src/app/shared/services/flexibledashboard.service';
import { Router } from '@angular/router';
import { SubscriptionPackageService } from 'src/app/shared/services/subscription-package.service';
import { MatExpansionPanel } from '@angular/material/expansion';
import { ReportsService } from 'src/app/modules/report/report.service';

export interface SubscriptionPackage {
  name: string;
  modules: string[]; // Array of module names (strings)
}
@Component({
  selector: 'app-dynamic-sidebar',
  templateUrl: './dynamic-sidebar.component.html',
  styleUrls: ['./dynamic-sidebar.component.scss']
})

export class DynamicSidebarComponent implements OnInit {
  showSearchList: boolean = false;
  searchData: any;
  search: string;
  searchBarData: any;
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
    //   name: 'Vehicle Master',
    //   link: 'vehicleMaster'
    // },
    // {
    //   id: 2,
    //   name: 'Vehicle Issue',
    //   link: 'vehicleIssueEntry'
    // },
    // {
    //   id: 3,
    //   name: 'Maintenance Schedule',
    //   link: 'maintenanceSchedule'
    // },
    // {
    //   id: 4,
    //   name: 'Document Renewal',
    //   link: 'documentMaster'
    // },
    // {
    //   id: 5,
    //   name: 'Users',
    //   link: 'users'
    // },

    {
      id: 1,
      name: 'Document',
      icon: 'note',
      link: 'documentReports',
      pages: ['Document Expiration Report', 'Document Renewal Cost Analysis',
        'Renewal Frequency Analysis Report', 'Document Inventory', 'Document Renewal Register',
        'Upcoming Document Expiry', 'Missing / Expired Document']
    },
    {
      id: 3,
      name: 'Fuel',
      icon: 'ev_station',
      link: 'fuelReports',
      pages: ['Fuel Register', 'Fuel Summary']
    },
    {
      id: 3,
      name: 'Maintenance',
      icon: 'rubric',
      link: 'maintenanceReports',
      pages:['Maintenance Summary Report','Maintenance Cost Report',
            'Maintenance History Report', 'Maintenance Register','Upcoming Service Due Report','Maintenance Cost Analysis']
    }, 
    {
      id: 4,
      name: 'Trip',
      icon: 'rebase_edit',
      link: 'tripReports',
      pages: ['Trip Details', 'Trip Summary', 'Trip Cost Analysis Report'
      ]
    },
    {
      id: 5,
      name: 'Inventory',
      icon: 'transportation',
      link: 'inventoryReports',
      pages: ['Stock Inward Register', 'Stock Inward Register (Detailed)', 'Stock Outward Register', 'Stock Balance Report', 'Low Stock Report', 'Warehouse-wise Stock Movement Report']
    },
  ];

  visblePages = false;
  visibleModules: any;
  @ViewChild('panel1') panel1: MatExpansionPanel;
  @ViewChild('panel2') panel2: MatExpansionPanel;
  @ViewChild('panel3') panel3: MatExpansionPanel;
  @ViewChild('panel4') panel4: MatExpansionPanel;
  @ViewChild('toggleClick') toggleClick: ElementRef<HTMLAnchorElement>;
  @ViewChild('toggleClickMenu') toggleClickMenu: ElementRef<HTMLAnchorElement>;
  constructor(
    private toggleService: ToggleService,
    public themeService: CustomizerSettingsService,
    public flexibleDashboardService: FlexibleDashboardService,
    public subscriptionPackageService: SubscriptionPackageService,
    public reportService: ReportsService,
    private router: Router
  ) {
    this.getAccessPages();
    this.toggleService.isToggled$.subscribe(isToggled => {
      this.isToggled = isToggled;
    });

  }


  ngOnInit() {

    this.dashboardList = this.flexibleDashboardService.getMyDashboards();
    this.sharedDashboardList =
      this.flexibleDashboardService.getSharedDashboards();
    console.log("sharedDashboardList", this.sharedDashboardList);

    //this.visibleModules = ['Dashboard','Vehicle','Document','Maintenance Schedule','Vehicle Issue Entry','Maintenance Template'];


  }
  setActiveReportModule(module: any) {
    this.reportService.moduleName = module.name;
  }
  isReportActive(module: any): boolean {
    const url = this.router.url;

    // 🔒 Only apply for REPORT routes
    if (!url.includes('report')) return false;

    // ✅ Normal case (report list page)
    if (url.includes(module.link)) return true;

    // ✅ Inside report view page
    if (url.includes('/report') && this.reportService.moduleName === module.name) {
      return true;
    }

    return false;
  }
  //get login user access pages
  async getAccessPages() {
    try {
      const data: any =
        await this.subscriptionPackageService.getDynamicNav();
      console.log('dynamicNav', data)
      if (data != false) {
        const pages = data.map((entry: string) => {
          const [pageName, navigateUrl] = entry.split(',');
          return { pageName, navigateUrl };
        });

        const pageNames = pages.map((page: any) => page.pageName);
        // const navigateUrls = pages.map((page: any) => page.navigateUrl);

        this.searchBarData = pages;
        this.visibleModules = pageNames;
        this.visblePages = !this.visblePages;
      }

    }
    catch (error) {
      console.log('error while fetching data' + error);
    }
  }


  searchComponenet(event: any) {
    this.search = event.target.value.toLowerCase();
    this.showSearchList = this.search.length > 0;
    if (this.search.length > 0) {
      this.searchData = this.searchBarData.filter((data: { pageName: string, navigateUrl: string }) =>
        data.pageName.toLowerCase().includes(this.search)
      );

    } else {
      this.searchData = [];
      this.showSearchList = false;
    }

  }


  getSearchListData(item: any) {
    let navigateTo = item.navigateUrl;
    console.log("navigateTo", navigateTo);
    this.router.navigate([navigateTo])
    this.search = '';
    this.showSearchList = false;
    if (navigateTo === 'issue-dashboard' || navigateTo === 'service-dashboard') {
      if (this.toggleClickMenu) {
        this.toggleClickMenu.nativeElement.click();
      }
      setTimeout(() => {
        this.panel1.open();
      }, 10);
    }
    if (navigateTo === 'logs' || navigateTo === 'vehicle-register' || navigateTo === 'dashboard') {
      if (this.toggleClickMenu) {
        this.toggleClickMenu.nativeElement.click();
      }
    }
    if (navigateTo === 'report-issue-entry' || navigateTo === 'report-issue-tracker' || navigateTo === 'service-entry') {
      if (this.toggleClickMenu) {
        this.toggleClickMenu.nativeElement.click();
      }
      setTimeout(() => {
        this.panel2.open();
      }, 10);
    }
    if (navigateTo === 'vehicle-type-master' || navigateTo === 'document-master' || navigateTo === 'employee-master' || navigateTo === 'company-master' || navigateTo === 'location-master' || navigateTo === 'vendor-master' || navigateTo === 'labour-job-master' || navigateTo === 'part-master' || navigateTo === 'service-category-master' || navigateTo === 'service-item-master') {
      if (this.toggleClick) {
        this.toggleClick.nativeElement.click();
      }
      setTimeout(() => {
        this.panel3.open();
      }, 10);
    }

    if (navigateTo === 'maintenance-schedule') {
      if (this.toggleClick) {
        this.toggleClick.nativeElement.click();
      }
      setTimeout(() => {
        this.panel4.open();
      }, 10);
    }
  }


  toggleSettings() {
    this.showSettings = !this.showSettings;
    // this.showSettingIcon = !this.showSettingIcon;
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
    this.router.navigate(['/dashboard'])
    this.flexibleDashboardService.selectDashboard = dashboardName;
    const filteredDashboard = this.dashboardList.find((x: { [x: string]: any; }) => x['_name'] == this.flexibleDashboardService.selectDashboard)
    if (filteredDashboard != undefined)
      this.flexibleDashboardService.setLayout(filteredDashboard._layout);
  }

  selectSharedDashboard(dashboardName: string) {
    this.flexibleDashboardService.setSharedSelectedDashboard(dashboardName);
    this.router.navigate(['/shareddashboard'])
  }

  selectSystemDashboard(dashboardName: string) {
    //this.flexibleDashboardService.setSharedSelectedDashboard(dashboardName);
    this.router.navigate(['/dashboard'])
  }

  isVisibleModule(module: any): boolean {
    return module.pages.some((page: string) => this.visibleModules.includes(page));
  }

}

