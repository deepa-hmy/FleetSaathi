import { Component, EventEmitter, Output } from '@angular/core';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { CustomizerSettingsService } from 'src/app/components/customizer-settings/customizer-settings.service';
import { FlexibleDashboardService } from 'src/app/shared/services/flexibledashboard.service';
import { CreateDashboardComponent } from '../createdashboard/createdashboard.component';
import { GridsterConfig } from 'angular-gridster2';
import { ShareDashboardComponent } from '../../sharedashboard/sharedashboard.component';
import { MatSelectChange } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { settings } from '@firebase/analytics';
import { ConfirmDialogComponent } from '../../confirm-dialog/confirm-dialog.component';
import { set } from '@angular/fire/database';

@Component({
  selector: 'app-dashboard-header',
  templateUrl: './dashboard-header.component.html',
  styleUrls: ['./dashboard-header.component.scss']
})
export class DashboardHeaderComponent {
  dashboardList:any[]=[];
  lockedDashboard:boolean=true;
  gridsterConfigOptions: GridsterConfig;

  @Output() gridsterConfigOptionsEvent:EventEmitter<any>= new EventEmitter<any>();
  
  constructor(private themeService:CustomizerSettingsService,
    public flexibleDashboardService:FlexibleDashboardService,
    private dialog:MatDialog, private _snackBar:MatSnackBar ){
      if(this.lockedDashboard==true){
        this.gridsterConfigOptions = this.flexibleDashboardService.optionsLocked;
      }   
      else{
        this.gridsterConfigOptions = this.flexibleDashboardService.optionsUnLocked;
      }
      this.gridsterConfigOptionsEvent.emit({gridsterConfigOptions: this.gridsterConfigOptions,lockedDashboard: this.lockedDashboard});
      this.getMyDashboards();
    }

  fullscreen(){
    console.log('full screen')
    this.themeService.toggleHideSidebarTheme();
    this._snackBar.open('Dashboard switched to full screen')
    setTimeout(()=>{
      this._snackBar.dismiss()
    },5000)
  }
  refreshscreen(){
    window.location.reload();
    this._snackBar.open('Dashboard Refreshed!')
    setTimeout(()=>{
     this._snackBar.dismiss()
    },5000)
  }

  factoryreset(){
   console.log('factory reset')
   if(this.flexibleDashboardService.selectDashboard!=undefined){
    //const filteredDashboard = this.dashboardList.find((x: { [x: string]: any; })=>x['_name']==this.flexibleDashboardService.selectDashboard)
    //this.flexibleDashboardService.setLayout(filteredDashboard._layout)
    this._snackBar.open('Dashboard Factory Resetted!')
    setTimeout(()=>{
     this._snackBar.dismiss()
    },5000)
  }
  }

  autoarrange(){
   console.log('auto arrange')
   this._snackBar.open('Dashboard Auto Arranged')
   setTimeout(()=>{

   },5000)
  }

  createNewDashboard(enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void{
    const dialogConfig= new MatDialogConfig();
    dialogConfig.width='600px'
    dialogConfig.height='auto';
    dialogConfig.disableClose=true;
    dialogConfig.autoFocus=true;
    dialogConfig.enterAnimationDuration=enterAnimationDuration;
    dialogConfig.exitAnimationDuration=exitAnimationDuration;
    let dialogRef= this.dialog.open(CreateDashboardComponent,dialogConfig)
    let instance= dialogRef.componentInstance;
    instance.cancelCreateEvent.subscribe(()=>{
      this.dialog.closeAll();
    })
    instance.saveDashboardEvent.subscribe((dashboardName)=>{
      const exisingDashboard=this.dashboardList.find((e: { _name: any; })=>e._name==dashboardName);
      if(exisingDashboard==undefined){
        console.log('adding new dashboard');
        this.flexibleDashboardService.addDashboardToDatabase(dashboardName);
      }
      else{
        console.log('updating existing dashboard');
        this.flexibleDashboardService.updateDashboardToDatabase(exisingDashboard);
      }
      this.dialog.closeAll();
    })
    this.getMyDashboards();
  }

  saveDashboard(){
      const filteredDashboard = this.dashboardList.find((x: { [x: string]: any; })=>x['_name']==this.flexibleDashboardService.selectDashboard)
      console.log('filtered dashboard ',filteredDashboard)
      this.flexibleDashboardService.updateDashboardToDatabase(filteredDashboard);
      this.toggleDashboardLock();
      this._snackBar.open('Dashboard Saved successfully')
      setTimeout(()=>{
        this._snackBar.dismiss()
      },5000)
    }

  editDashboard(){
    this.toggleDashboardLock();
    this._snackBar.open('Dashboard can now be edited')
    setTimeout(()=>{
      this._snackBar.dismiss()
    },5000)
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
    if(this.flexibleDashboardService.selectDashboard!=undefined){
      const dialogConfig= new MatDialogConfig();
      dialogConfig.width='300px'
      dialogConfig.height='auto';
      dialogConfig.disableClose=true;
      dialogConfig.autoFocus=true;
      dialogConfig.enterAnimationDuration=enterAnimationDuration;
      dialogConfig.exitAnimationDuration=exitAnimationDuration;
      let dialogRef= this.dialog.open(ConfirmDialogComponent,dialogConfig)
      let instance= dialogRef.componentInstance;
      instance.confirmMessage='Are you sure you want to delete '+this.flexibleDashboardService.selectDashboard +' Dashboard ?'
      instance.confirmDeleteEvent.subscribe((result)=>{
        if(result==true){
          const filteredDashboard = this.dashboardList.find((x: { [x: string]: any; })=>x['_name']==this.flexibleDashboardService.selectDashboard)
          const dashboardDocumentId= filteredDashboard.dashboardDocumentId;
          this.flexibleDashboardService.deleteDashboardFromDatabase(dashboardDocumentId)
          this._snackBar.open('Dashboard Deleted Successfully')
          setTimeout(()=>{
            this._snackBar.dismiss()
          },5000)
        }
        else{
          this._snackBar.open('Delete Operation Cancelled')
          setTimeout(()=>{
            this._snackBar.dismiss()
          },5000)
        }
        this.dialog.closeAll();
        this.getMyDashboards();
      })
    }
  }

  shareDashboard(enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void{
    const dialogConfig= new MatDialogConfig();
    dialogConfig.width='600px'
    dialogConfig.height='auto';
    dialogConfig.disableClose=true;
    dialogConfig.autoFocus=true;
    dialogConfig.enterAnimationDuration=enterAnimationDuration;
    dialogConfig.exitAnimationDuration=exitAnimationDuration;
    let dialogRef= this.dialog.open(ShareDashboardComponent,dialogConfig)
    let instance= dialogRef.componentInstance;
    instance.cancelShareEvent.subscribe(()=>{
      this.dialog.closeAll();
    })
    instance.shareDashboardEvent.subscribe((dashboardDetails)=>{
      const dashboardSelected= dashboardDetails.dashboardSelected;
      const userName= dashboardDetails.userName;
      if(dashboardSelected!=undefined){
        const exisitingUsers: string[] = dashboardSelected._users;
        exisitingUsers.push(userName);
        dashboardSelected._users = exisitingUsers;
        this.flexibleDashboardService.updateDashboardToDatabase(dashboardSelected);
      }
      this.dialog.closeAll();
    })
  }
  
  dashboardLayoutSelection(selectedItem:MatSelectChange){
    this.flexibleDashboardService.selectDashboard= selectedItem.value;
     const filteredDashboard = this.dashboardList.find((x: { [x: string]: any; })=>x['_name']==this.flexibleDashboardService.selectDashboard)
     if(filteredDashboard!=undefined)
     this.flexibleDashboardService.setLayout(filteredDashboard._layout)
  }
  
  getMyDashboards(){
    this.flexibleDashboardService.getDashboardFromDatabase().subscribe((dashboardLayouts)=>{
      this.dashboardList= dashboardLayouts.filter(dashboard=>dashboard['_owner']==this.flexibleDashboardService.myuserName
      && dashboard['_name']!="")
    })
    return this.dashboardList;
  }
}
