import { AfterViewInit, Component, ElementRef, HostListener, OnDestroy, OnInit, Renderer2, ViewChild } from '@angular/core';
import { ToggleService } from './toggle.service';
import { DatePipe } from '@angular/common';
import { CustomizerSettingsService } from '../../customizer-settings/customizer-settings.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { FlexibleDashboardService } from 'src/app/shared/services/flexibledashboard.service';
import { NotificationService } from 'src/app/shared/components/notification/notification.service';
import { NotificationHistoryViewModel, NotificationStatus } from 'src/app/shared/interfaces/notification-master';
import { Subscription } from 'rxjs';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { VehicleTypeMasterService } from 'src/app/modules/vehicle-type-master/vehicle-type-master.service';
import { Router } from '@angular/router';
import { SampleModeData } from 'src/app/shared/interfaces/sample-mode';
import { AccountsService } from 'src/app/shared/components/accounts/accounts.service';
import { EmployeeMasterService } from 'src/app/modules/employee-master/employee-master.service';
import { UserProfileService } from 'src/app/modules/user-profile/user-profile.service';
import { Timestamp } from '@angular/fire/firestore';
import { LocationMasterService } from 'src/app/modules/location-master/location-master.service';
import { set } from 'lodash';
@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
})
export class HeaderComponent implements AfterViewInit, OnInit {
  isSticky = false;
  isMainHeaderActive = true;
  showMainHeader = true;
  // isSampleMode= false;
  isSampleMode: SampleModeData;
  isDashboardActive = false;
  notification_infos: any = [];
  subscriptions: Array<Subscription> = [];
  locationMaster: any = [];
  public notificationStatus = NotificationStatus;

  @HostListener('window:scroll', ['$event'])

  //-----------------------------------------------------
  // Google Translate Script
  //-----------------------------------------------------
  // ngOnInit(): void {
  //   if (!document.getElementById('google-translate-script')) {
  //     this.loadGoogleTranslateScript();
  //   }
  // }

  // private loadGoogleTranslateScript(): void {
  //   const scriptId = 'google-translate-script';
  //   const existingScript = document.getElementById(scriptId);
  //   if (existingScript) {
  //     existingScript.remove();
  //   }

  //   const script = document.createElement('script');
  //   script.id = scriptId;
  //   script.type = 'text/javascript';
  //   script.src =
  //     '//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
  //   script.onload = () => {
  //     (window as any).googleTranslateElementInit = () => {
  //       new (window as any).google.translate.TranslateElement(
  //         { pageLanguage: 'en' },
  //         'google_translate_element'
  //       );
  //     };
  //   };

  //   document.body.appendChild(script);
  // }
  //-----------------------------------------------------
  checkScroll(_event?: Event) {
    const scrollPosition =
      window.pageYOffset ||
      document.documentElement.scrollTop ||
      document.body.scrollTop ||
      0;
    if (scrollPosition >= 50) {
      this.isSticky = true;
    } else {
      this.isSticky = false;
    }
  }

  isToggled = false;
  UserName: string;
  Designation: string;
  ProfileImg: any;
  userDataExist = false;
  userData: any;
  renewalDays: number;
  renewalmsg: String;
  accountDetails: any;
  employeeDesignation: any;
  // @ViewChild('locationInput') locationInput: ElementRef;
  locationId: any = ['All'];
  isAllSelected = true;

  constructor(
    private toggleService: ToggleService,
    private datePipe: DatePipe,
    public themeService: CustomizerSettingsService,
    private auth: AuthService,
    private flexibleDashboardService: FlexibleDashboardService
    , public notificationService: NotificationService,
    public backendService: BackendService,
    private toasterService: ToasterService,
    private vtmService: VehicleTypeMasterService,
    private route: Router,
    private renderer: Renderer2,
    private employeeService: EmployeeMasterService,
    private accounts: AccountsService,
    private users: UserProfileService,
    private locationMasterService: LocationMasterService,
  ) {

    this.auth.getAccountId().then((data: any) => {
      /// console.log(data[0]);
      this.accountDetails = data[0];

    })
    this.employeeService.employeeDesignation$.subscribe((data: any) => {
      this.employeeDesignation = data;
      console.log("employeeDesignation", data);

    })
    this.toggleService.isToggled$.subscribe(isToggled => {
      this.isToggled = isToggled;
    });

    this.flexibleDashboardService.isMainHeaderActive$.subscribe(isMainHeaderActive => {
      this.isMainHeaderActive = isMainHeaderActive
    });
    // this.flexibleDashboardService.showMainHeader$.subscribe(showMainHeader => {
    //   this.showMainHeader = showMainHeader
    //   console.log(" this.showMainHeader", this.showMainHeader);
    //   // if (this.showMainHeader) {
    //   //   this.loadGoogleTranslateScript();
    //   // }

    // })


    // this.backendService.locationWiseData$.subscribe(data => {
    //   if (data) {
    //     this.route.navigate(['/profile']).then(() => {
    //       this.toasterService.showToasterWithAction(
    //         'Fetching Vehicles Based on Location',
    //         'Ok'
    //       );
    //     })
    //   }
    //   else {
    //     this.route.navigate(['/profile']);
    //     console.log("else this.route.navigate(['/profile'])");
    //   }
    //   console.log("this.backendService.locationWiseData.value", this.backendService.locationWiseData.value);
    // })


    this.backendService.isSampleMode$.subscribe(data => {
      this.isSampleMode = data;
      console.log("sampleMode data", data.isSampleMode);
      const url = this.route.url;
      console.log('Full URL:', url);

      // if (this.route.url === '/vehicle-dashboard') {
      //   this.route.navigateByUrl('/vehicle-dashboard');
      // }
      // else {
        this.route.navigate(['/vehicle-dashboard']).then(() => {
          const message = this.isSampleMode.isSampleMode === 'On'
            ? 'Sample Mode is On'
            : 'Sample Mode is Off';

          this.toasterService.showToasterWithAction(message, 'Ok');
        });
      // }


      // if (this.isSampleMode.isSampleMode == 'On') {
      //   this.route.navigate(['/vehicle-dashboard']).then(() => {
      //     this.toasterService.showToasterWithAction(
      //       'Sample Mode is On',
      //       'Ok'
      //     );
      //   })
      // } else {
      //   this.route.navigate(['/vehicle-dashboard']).then(() => {

      //     this.toasterService.showToasterWithAction(
      //       'Sample Mode is Off',
      //       'Ok'
      //     );
      //   })
      // }

      // console.log(" this.backendService.isSampleMode.value", this.backendService.isSampleMode.value);
    })

    this.flexibleDashboardService.isDashboardActive$.subscribe(isActive => {
      this.isDashboardActive = isActive;
    })
    this.notificationService.getAllNotificationHistory();
    this.subscriptions.push(this.notificationService.notificationInfos$.subscribe(notification_info => {
      this.notification_infos = notification_info.filter(x => x.status == NotificationStatus.New && x.channel === "DashBoard");
    }));
  }
  ngOnInit() {
    this.auth.getAccountId().then((data: any) => {
      //console.log(data[0]);
      this.accountDetails = data[0];
      this.getExpiryDate();
      this.getUserProfiles();
    })
  }

  ngAfterViewInit() {
    this.auth.getAccountId().then((data: any) => {
      //   console.log(data[0]);
      this.accountDetails = data[0];
      this.getExpiryDate();
      this.getUserProfiles();
    })
    // console.log("header ts file afterViewInit");
    // if (!document.getElementById('google-translate-script')) {
    //   setTimeout(() => {
    //     this.loadGoogleTranslateScript();
    //   }, 2000);

    // }

    this.getLocationData();
  }

  getLocationData() {
    this.locationMasterService.getAllLocationMaster("Office").subscribe(data => {
      console.log("LocaitonMasterData", data);
      this.locationMaster = data;
      let locationArrayId = this.locationMaster.map((item: any) => item.id);
      this.backendService.getLocationWiseVehicle(locationArrayId);
      this.locationId.push(...locationArrayId)
      console.log("this.locationId", this.locationId);

    });
  }

  async getUserProfiles() {
    try {
      //console.log(this.accountDetails.userID);
      if (this.accountDetails.userID === this.auth.userSubject.getValue()?.uid) {
        this.users.getUserProfile(this.accountDetails.userID).then(dt => {
          // console.log(dt);
          this.userData = dt;

          if (this.userData != undefined) {
            this.userDataExist = true;
            this.UserName = this.userData['fullName'] != undefined ? this.userData['fullName'] : this.userData['displayName'];
            this.Designation = 'Owner';
            // this.ProfileImg = this.userData['profileImg'] != undefined ? this.userData['profileImg'].toString() : "/assets/img/user/anonymous.png";
            // this.ProfileImg = this.userData['profileImg'] != undefined ? this.userData['profileImg'].toString() : "/src/assets/img/user/anonymous.png";
            this.ProfileImg = this.userData['profileImg'] != undefined ? this.userData['profileImg'].toString() : "../../../../assets/img/user/anonymous.png";
            localStorage.setItem('loginUserName', this.UserName);
          } else {
            this.userDataExist = false;
            // this.ProfileImg = "/assets/img/user/anonymous.png";
            this.ProfileImg = "/src/assets/img/user/anonymous.png";
          }
        })
      }
      else {
        this.employeeService.getEmployeeMasterByUserId().subscribe(data => {
          console.log('emp', data);
          this.userData = data;
          // console.log(this.userData.length);
          if (this.userData.length > 0) {
            this.userDataExist = true;
            this.UserName = data.map((doc) => doc['name']).toString();
            // const designation = data.map((doc) => doc['designation']).toString();
            const designation = data.map((doc) => doc['designationId']).toString();
            let designationData = this.employeeDesignation.find((value: any) => value?.id === designation)
            this.Designation = designationData.value != undefined || null ? designationData.value : '';
            //this.ProfileImg=data.map((doc) => doc['profileImg']).toString();
            this.ProfileImg = data.map((doc) => doc['profileImg']) != undefined ? data.map((doc) => doc['profileImg']).toString() : "/src/assets/img/user/anonymous.png";
            localStorage.setItem('loginUserName', this.UserName);
          } else {
            this.userDataExist = false;
            // this.ProfileImg = "/assets/img/user/anonymous.png";
            this.ProfileImg = "/src/assets/img/user/anonymous.png";
          }

        })

      }
    }
    catch (error) {
      console.error("Error processing profile data:", error);
    }


  }

  //get login user access pages
  async getExpiryDate() {
    try {
      const data: any =
        await this.auth.getAccountId();
      // console.log('accounts',data);
      if (data != false) {
        let today = new Date();
        let expirydate = new Date((data[0]['expiryDate'] as Timestamp).toDate());

        //  console.log(this.formatDate((data['expiryDate']  as Timestamp).toDate())); 
        this.renewalDays = Math.floor((Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.UTC(expirydate.getFullYear(), expirydate.getMonth(), expirydate.getDate())) / (1000 * 60 * 60 * 24));
        console.log(this.renewalDays);
        if (this.renewalDays < 0) {
          this.renewalDays = this.renewalDays * -1;
        }
        if ((new Date(expirydate) > new Date(today) || this.renewalDays === 0) && this.renewalDays <= 50) {

          this.renewalmsg = "within expiry";

        }
        else if (new Date(expirydate) < new Date(today)) {
          this.renewalDays = 7 - this.renewalDays;
          if (this.renewalDays >= 2 && this.renewalDays <= 7) {
            this.renewalmsg = "grace period between 2 to 7 days left";

          }
          else if (this.renewalDays > 0 && this.renewalDays <= 1) {
            this.renewalmsg = "grace period 1 day left";

          }

        }

      }

    }
    catch (error) {
      console.log('error while fetching expiry data' + error);
    }
  }


  toggleAllSelection(): void {
    this.isAllSelected = !this.isAllSelected;
    console.log("isAllSelected", this.isAllSelected);
    if (this.isAllSelected) {
      let locationArrayId = this.locationMaster.map((item: any) => item.id);
      this.backendService.getLocationWiseVehicle(locationArrayId);
      this.locationId = ['All'].concat(locationArrayId); // Select All locations
      console.log("this.locationId (All selected)", this.locationId);

    } else {
      this.locationId = [];
      this.backendService.getLocationWiseVehicle(this.locationId);

    }
  }


  onOptionSelected(event: any): void {
    const selectedValue = event.value;
    let locationArrayId = this.locationId.filter((item: any) => item !== "All");
    console.log("selectedValue", selectedValue);
    console.log("locationArrayId", locationArrayId);
    console.log("this.locationId", this.locationId);
    this.backendService.getLocationWiseVehicle(locationArrayId);

    // if (selectedValue.includes('All') && selectedValue.length == 1) {
    //   let locationArrayId = this.locationMaster.map((item: any) => item.id);
    //   this.locationId = ['All'].concat(locationArrayId); // Select All locations
    //   console.log("this.locationId (All selected)", this.locationId);
    // } 
    // else if (!selectedValue.includes('All')) {
    //   this.locationId = this.locationId.filter((id: any) => id !== 'All'); 
    //   if (this.locationId.length === 0) {
    //     this.locationId.push(selectedValue); 
    //   }
    //   console.log("this.locationId (specific location selected)", this.locationId);
    // }
    // else {
    // if (this.locationId.includes(selectedValue)) {
    //   this.locationId = this.locationId.filter((id: any) => id !== selectedValue);
    //   console.log("locationId after deselecting", this.locationId);
    // } else {
    //   this.locationId.push(selectedValue);
    //   console.log("locationId after selecting", this.locationId);
    // }
    // }
  }

  // toggleAllSelection(): void {
  //   this.isAllSelected = !this.isAllSelected;
  //   console.log("isAllSelected", this.isAllSelected);

  //   if (this.isAllSelected) {
  //     let locationArrayId = this.locationMaster.map((item: any) => item.id);
  //     this.locationId = ['All'].concat(locationArrayId); // Select All locations
  //     console.log("this.locationId (All selected)", this.locationId);
  //     this.backendService.getLocationWiseVehicle(locationArrayId);
  //   } else {
  //     this.locationId = []; // Deselect all locations
  //     this.backendService.getLocationWiseVehicle(this.locationId);
  //   }
  // }

  // onOptionSelected(event: any): void {
  //   const selectedValue = event.value;
  //   let locationArrayId = this.locationId.filter((item: any) => item !== 'All');

  //   // If 'All' is selected but not all individual options, select "All"
  //   if (locationArrayId.length === this.locationMaster.length && !this.locationId.includes('All')) {
  //     this.locationId = ['All'].concat(locationArrayId);
  //     console.log("this.locationId (All selected after individual selection)", this.locationId);
  //   }

  //   // If user selects "All" then select all the locations
  //   if (this.locationId.includes('All')) {
  //     locationArrayId = this.locationMaster.map((item: any) => item.id);
  //   }

  //   console.log("selectedValue", selectedValue);
  //   console.log("locationArrayId", locationArrayId);
  //   console.log("this.locationId", this.locationId);

  //   this.backendService.getLocationWiseVehicle(locationArrayId);
  // }


  // onOptionSelected(event: any) {
  //   const locationId = event?.value;
  //   if (locationId) {
  // this.backendService.getLocationWiseVehicle(this.isAllSelected);
  //   }
  // }



  // public loadGoogleTranslateScript(): void {
  //   const scriptId = 'google-translate-script';
  //   const existingScript = document.getElementById(scriptId);
  //   if (existingScript) {
  //     existingScript.remove();
  //   }

  //   const script = document.createElement('script');
  //   script.id = scriptId;
  //   script.type = 'text/javascript';
  //   script.src =
  //     '//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
  //   script.onload = () => {
  //     (window as any).googleTranslateElementInit = () => {
  //       new (window as any).google.translate.TranslateElement(
  //         {
  //           pageLanguage: 'hi',
  //           includedLanguages: 'en,hi',
  //         },
  //         'google_translate_element'
  //       );
  //     };
  //   };

  //   document.body.appendChild(script);
  // }

  async logout() {
    await this.auth.logout();
  }

  toggleTheme() {
    this.themeService.toggleTheme();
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

  toggleCardBorderTheme() {
    this.themeService.toggleCardBorderTheme();
  }

  toggleHeaderTheme() {
    this.themeService.toggleHeaderTheme();
  }

  toggleCardBorderRadiusTheme() {
    this.themeService.toggleCardBorderRadiusTheme();
  }

  toggleRTLEnabledTheme() {
    this.themeService.toggleRTLEnabledTheme();
  }

  setGridConfigOption(editDashboard: any) {
    this.flexibleDashboardService.setEditDashboardValues(editDashboard)
  }

  currentDate: Date = new Date();
  formattedDate: any = this.datePipe.transform(
    this.currentDate,
    'dd MMM yyyy'
  );

  toggleShowMainHeader() {
    this.flexibleDashboardService.toggleShowMainHeader();
  }

  ngOnDestroy(): void {
    if (this.subscriptions && this.subscriptions.length > 0) {
      this.subscriptions.forEach(subscription => {
        subscription.unsubscribe();
      })
    }
  }
  toggleIsSampleMode() {
    this.backendService.toggleIsSampleMode();
    // setTimeout(() => {
    this.getLocationData();
    // },500);
  }
}
