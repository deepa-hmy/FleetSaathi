import { AfterViewInit, Component, EventEmitter, OnDestroy, OnInit, Output } from '@angular/core';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { CustomizerSettingsService } from 'src/app/components/customizer-settings/customizer-settings.service';
import { FlexibleDashboardService } from 'src/app/shared/services/flexibledashboard.service';
import { CreateDashboardComponent } from '../createdashboard/createdashboard.component';
import { GridsterConfig } from 'angular-gridster2';
import { MatSelectChange } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';
import { ShareDashboardComponent } from '../sharedashboard/sharedashboard.component';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/shared/services/auth.service';
import { skip } from 'rxjs';
import { User } from '@angular/fire/auth';
declare const google: any;
@Component({
  selector: 'app-dashboard-header',
  templateUrl: './dashboard-header.component.html',
  styleUrls: ['./dashboard-header.component.scss']
})
export class DashboardHeaderComponent implements OnDestroy, OnInit, AfterViewInit {
  dashboardList: any[] = [];
  userDashboardRoles: any;
  lockedDashboard: boolean = true;
  gridsterConfigOptions: GridsterConfig;
  showMainHeader = false;
  user!: User | null;
  canAdd: boolean;
  canEdit: boolean;
  canView: boolean;
  canShare: boolean;
  canDelete: boolean;
  isSetAsDefault: boolean;
  public myuserName!: string | null | undefined;
  dashboardSharedUsers: any[] = [];
  @Output() gridsterConfigOptionsEvent: EventEmitter<any> = new EventEmitter<any>();

  constructor(private themeService: CustomizerSettingsService,
    public flexibleDashboardService: FlexibleDashboardService,
    private dialog: MatDialog, private _snackBar: MatSnackBar,
    private router: Router, private auth: AuthService) {
    if (this.lockedDashboard == true) {
      this.gridsterConfigOptions = this.flexibleDashboardService.optionsLocked;
    }
    else {
      this.gridsterConfigOptions = this.flexibleDashboardService.optionsUnLocked;
    }
    this.gridsterConfigOptionsEvent.emit({ gridsterConfigOptions: this.gridsterConfigOptions, lockedDashboard: this.lockedDashboard });
    this.dashboardList = this.flexibleDashboardService.getMyDashboards();
    this.flexibleDashboardService.showMainHeader$.subscribe(showMainHeader => {
      this.showMainHeader = showMainHeader
    })
  }
  ngOnInit(): void {
    this.auth.user$.pipe(skip(1)).subscribe(user => {
      this.user = user;
      this.myuserName = user?.email;
    })
    this.flexibleDashboardService.canAdd.subscribe((value) => {
      this.canAdd = value;
      console.log(' canEdit ' + this.canAdd)
    });
    this.flexibleDashboardService.canEdit.subscribe((value) => {
      this.canEdit = value;
      console.log('canEdit values ' + this.canEdit)
    });
    this.flexibleDashboardService.canDelete.subscribe((value) => {
      this.canDelete = value;
      console.log('canDelete values ' + this.canDelete)
    });
    this.flexibleDashboardService.canView.subscribe((value) => {
      this.canView = value;
      console.log('canView values ' + this.canView)
    });
    this.flexibleDashboardService.canShare.subscribe((value) => {
      this.canShare = value;
      console.log('canShare values ' + this.canShare)
    });
    this.flexibleDashboardService.isSetDefault.subscribe((value) => {
      this.isSetAsDefault = value;
    })
  }
  ngOnDestroy(): void {
    if (this.themeService.isHideSidebar() == true) {
      this.fullscreen()
    }
  }

  ngAfterViewInit(): void {
  }


  fullscreen() {
    console.log('full screen')
    this.themeService.toggleHideSidebarTheme();
    this._snackBar.open('Full screen mode toggled')
    setTimeout(() => {
      this._snackBar.dismiss()
    }, 5000)
  }
  refreshscreen() {
    let currentUrl = this.router.url;
    this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
      this.router.navigate([currentUrl]);
    });
    this._snackBar.open('Dashboard Refreshed!')
    setTimeout(() => {
      this._snackBar.dismiss()
    }, 5000)
  }

  factoryreset() {
    console.log('factory reset')
    if (this.flexibleDashboardService.selectDashboard != undefined) {
      this.restDefaultLayout();
      this._snackBar.open('Dashboard Factory Resetted!');
      setTimeout(() => {
        this._snackBar.dismiss()
      }, 5000)
    }
  }

  autoarrange() {
    console.log('auto arrange')
    this._snackBar.open('Dashboard Auto Arranged')
    setTimeout(() => {

    }, 5000)
  }

  createNewDashboard(enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '600px'
    dialogConfig.height = 'auto';
    dialogConfig.disableClose = true;
    dialogConfig.autoFocus = true;
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    let dialogRef = this.dialog.open(CreateDashboardComponent, dialogConfig)
    let instance = dialogRef.componentInstance;
    instance.cancelCreateEvent.subscribe(() => {
      this.dialog.closeAll();
    })
    instance.saveDashboardEvent.subscribe((dashboardName) => {
      const exisingDashboard = this.dashboardList.find((e: { _name: any; }) => e._name == dashboardName);
      if (exisingDashboard == undefined) {
        console.log('adding new dashboard');
        this.flexibleDashboardService.addDashboardToDatabase(dashboardName);
      }
      else {
        console.log('updating existing dashboard');
        this.flexibleDashboardService.updateDashboardToDatabase(exisingDashboard);
      }
      this.dialog.closeAll();
    })
    this.dashboardList = this.flexibleDashboardService.getMyDashboards();
  }

  saveDashboard() {
    const filteredDashboard = this.dashboardList.find((x: { [x: string]: any; }) => x['_name'] == this.flexibleDashboardService.selectDashboard)
    console.log('filtered dashboard ', filteredDashboard)
    this.flexibleDashboardService.updateDashboardToDatabase(filteredDashboard);
    this.toggleDashboardLock();
    this._snackBar.open('Dashboard Saved successfully')
    setTimeout(() => {
      this._snackBar.dismiss()
    }, 5000)
  }

  editDashboard() {
    this.toggleDashboardLock();
    this._snackBar.open('Dashboard can now be edited')
    setTimeout(() => {
      this._snackBar.dismiss()
    }, 5000)
  }

  private toggleDashboardLock() {
    this.lockedDashboard = !this.lockedDashboard;
    if (this.lockedDashboard == true) {
      this.gridsterConfigOptions = this.flexibleDashboardService.optionsLocked;
    }
    else {
      this.gridsterConfigOptions = this.flexibleDashboardService.optionsUnLocked;
    }
    this.gridsterConfigOptionsEvent.emit({ gridsterConfigOptions: this.gridsterConfigOptions, lockedDashboard: this.lockedDashboard });
  }

  deleteDashboard(enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    if (this.flexibleDashboardService.selectDashboard != undefined) {
      const dialogConfig = new MatDialogConfig();
      dialogConfig.width = '300px'
      dialogConfig.height = 'auto';
      dialogConfig.disableClose = true;
      dialogConfig.autoFocus = true;
      dialogConfig.enterAnimationDuration = enterAnimationDuration;
      dialogConfig.exitAnimationDuration = exitAnimationDuration;
      let dialogRef = this.dialog.open(ConfirmDialogComponent, dialogConfig)
      let instance = dialogRef.componentInstance;
      instance.confirmMessage = 'Are you sure you want to delete ' + this.flexibleDashboardService.selectDashboard + ' Dashboard ?'
      instance.confirmDeleteEvent.subscribe((result) => {
        if (result == true) {
          const filteredDashboard = this.dashboardList.find((x: { [x: string]: any; }) => x['_name'] == this.flexibleDashboardService.selectDashboard)
          const id = filteredDashboard.id;
          this.flexibleDashboardService.deleteDashboardFromDatabase(id)
          this._snackBar.open('Dashboard Deleted Successfully')
          this.dashboardList = this.flexibleDashboardService.getMyDashboards();
          this.defaultDashboardLayoutSelection();
          setTimeout(() => {
            this._snackBar.dismiss()
            window.location.reload();
          }, 3000)
        }
        else {
          this._snackBar.open('Delete Operation Cancelled')
          setTimeout(() => {
            this._snackBar.dismiss()
          }, 5000)
        }
        this.dialog.closeAll();
      })
    }
  }

  shareDashboard(enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '600px'
    dialogConfig.height = 'auto';
    dialogConfig.disableClose = true;
    dialogConfig.autoFocus = true;
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    let dialogRef = this.dialog.open(ShareDashboardComponent, dialogConfig)
    let instance = dialogRef.componentInstance;
    instance.cancelShareEvent.subscribe(() => {
      this.dialog.closeAll();
    })
    instance.shareDashboardEvent.subscribe((dashboardDetails) => {
      const dashboardSelected = dashboardDetails.dashboardSelected;
      const userName = dashboardDetails.userName;
      const userIndex = dashboardDetails.userIndex;
      if (dashboardSelected != undefined) {
        let sharedUsersLength = dashboardSelected._sharedUsers.length;
        dashboardSelected._sharedUsers[sharedUsersLength + userIndex] = { name: userName };
        console.log('userName ' + dashboardSelected._sharedUsers[sharedUsersLength + userIndex] + '-' + sharedUsersLength + userIndex + ' dashboard seelected ' + dashboardSelected.value);
        this.flexibleDashboardService.updateDashboardToDatabase(dashboardSelected);
      }
      this.dialog.closeAll();
    })
  }

  dashboardLayoutSelection(selectedItem: MatSelectChange) {
    this.flexibleDashboardService.selectDashboard = selectedItem.value;
    const filteredDashboard = this.dashboardList.find((x: { [x: string]: any; }) => x['_name'] == this.flexibleDashboardService.selectDashboard)
    if (filteredDashboard != undefined) {
      this.flexibleDashboardService.setLayout(filteredDashboard._layout);
      this.dashboardSharedUsers = filteredDashboard._sharedUsers.filter((x: any) => x['name'] != null);
      this.flexibleDashboardService.isSetDefault.next(filteredDashboard['isDefault']);
      this.flexibleDashboardService.isSetDefault.subscribe((value) => {
        this.isSetAsDefault = value;
      });
    }
  }

  defaultDashboardLayoutSelection() {
    this.flexibleDashboardService.selectDashboard = 'Default';
    let filteredDashboard = this.dashboardList.find((x: { [x: string]: any; }) => x['_name'] == this.flexibleDashboardService.selectDashboard)
    if (filteredDashboard == undefined) {
      this.flexibleDashboardService.selectDashboard = 'Default (System)';
      filteredDashboard = this.dashboardList.find((x: { [x: string]: any; }) => x['_name'] == this.flexibleDashboardService.selectDashboard)
    }
    if (filteredDashboard != undefined)
      this.flexibleDashboardService.setLayout(filteredDashboard._layout)
  }

  restDefaultLayout() {
    let filteredDashboard = this.dashboardList.find((x: { [x: string]: any; }) => x['_name'] == 'Default')
    if (filteredDashboard == undefined) {
      filteredDashboard = this.dashboardList.find((x: { [x: string]: any; }) => x['_name'] == 'Default (System)')
    }
    if (filteredDashboard != undefined) {
      console.log(filteredDashboard._name);
      this.flexibleDashboardService.setLayout(filteredDashboard._layout)
    }
  }
  toggleShowMainHeader() {
    this.flexibleDashboardService.toggleShowMainHeader();
  }

}
