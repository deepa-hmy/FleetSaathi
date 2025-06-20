import { Component, OnChanges, OnDestroy, OnInit, SimpleChanges, ViewChild } from '@angular/core';
import { GridsterConfig, GridsterItem, GridsterItemComponent } from 'angular-gridster2';
import { FlexibleDashboardService } from 'src/app/shared/services/flexibledashboard.service';
import { CustomizerSettingsService } from '../customizer-settings/customizer-settings.service';
import { MatDialog } from '@angular/material/dialog';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
})
export class DashboardComponent implements OnInit,OnDestroy,OnChanges{

  public layoutItems: GridsterItem[];
  public gridsterConfigOptions:GridsterConfig;
  public lockedDashboard:boolean=true;
  @ViewChild('gridsterItem') gridItem!: GridsterItemComponent;


  constructor(public flexibleDashboardService:FlexibleDashboardService, 
    public themeService:CustomizerSettingsService,private dialog:MatDialog){
      this.flexibleDashboardService.layout$?.subscribe((response: GridsterItem[])=>{
        this.layoutItems=response
      })
      this.flexibleDashboardService.editDashboardValues$.subscribe((dashboardConfigValues: any)=>{
         this.setGridConfigOption(dashboardConfigValues)
      })

      if(this.lockedDashboard==true){
        this.gridsterConfigOptions = this.flexibleDashboardService.optionsLocked;
      }   
      else{
        this.gridsterConfigOptions = this.flexibleDashboardService.optionsUnLocked;
      }
    }

  ngOnInit(): void {
    this.flexibleDashboardService.layout$?.subscribe((response: GridsterItem[])=>{
      this.layoutItems=response
    })
    this.flexibleDashboardService.toggleMainHeaderActive();
    this.flexibleDashboardService.toggleIsDashboardActive();
    }

  deleteItem(label:string){
    console.log('delete item called ',label)
    this.flexibleDashboardService.deleteItemByLabel(label)
  }

  setGridConfigOption(editDashboardValues:any){
   this.gridsterConfigOptions=editDashboardValues?.gridsterConfigOptions;
   this.lockedDashboard= editDashboardValues?.lockedDashboard;
  }

  ngOnDestroy(): void {
      this.flexibleDashboardService.toggleMainHeaderActive();
      this.flexibleDashboardService.toggleIsDashboardActive();
  }

  public ngOnChanges(changes: SimpleChanges): void {
    if(this.gridsterConfigOptions!=undefined&& this.gridsterConfigOptions.api!=undefined){
         this.gridsterConfigOptions.api.optionsChanged;
    }
 }
}
