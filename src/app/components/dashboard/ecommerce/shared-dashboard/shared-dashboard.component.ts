import { Component, OnInit } from '@angular/core';
import { GridsterConfig, GridsterItem} from 'angular-gridster2';
import { FlexibleDashboardService } from 'src/app/shared/services/flexibledashboard.service';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { MatSelectChange } from '@angular/material/select';
import { ShareDashboardComponent } from '../../sharedashboard/sharedashboard.component';
import { CreateDashboardComponent } from '../createdashboard/createdashboard.component';
import { CustomizerSettingsService } from 'src/app/components/customizer-settings/customizer-settings.service';

@Component({
  selector: 'app-shared-dashboard',
  templateUrl: './shared-dashboard.component.html',
  styleUrls: ['./shared-dashboard.component.scss']
})
export class SharedDashboardComponent {
  public gridsterConfigOptions: GridsterConfig;
  public layoutItems: GridsterItem[];
  public sharedDashboardList:any=[];
  public lockedDashboard:boolean= true;
  public dashboardName:string=''
  
  constructor(public flexibleDashboardService:FlexibleDashboardService, 
    public themeService:CustomizerSettingsService,private dialog:MatDialog){
      this.flexibleDashboardService.sharedDashboardValue$.subscribe((sharedDashboardName)=>{
          this.dashboardName= sharedDashboardName
      })
      this.gridsterConfigOptions= this.flexibleDashboardService.optionsLocked;
      this.getSharedDashboards();
  }

  ngOnInit(): void {
    }

  deleteItem(layoutItemLabel:string){

  }

   getSharedDashboards(){
    this.flexibleDashboardService.getDashboardFromDatabase().subscribe((dashboardLayouts)=>{
      this.sharedDashboardList= dashboardLayouts.filter(dashboard=>dashboard['_owner']!=this.flexibleDashboardService.myuserName &&
      dashboard['_sharedUsers'].includes(this.flexibleDashboardService.myuserName) && dashboard['_name']!="") 
      const selectedDashboard= this.sharedDashboardList.filter((selectedDashboard: { [x: string]: string; })=>selectedDashboard['_name']==this.dashboardName);
      this.layoutItems= selectedDashboard[0]['_layout'];
    })
    
  }
}
