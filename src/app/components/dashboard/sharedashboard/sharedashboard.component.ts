import { Component, EventEmitter, Output } from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatSelectChange } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { DashboardLayout, FlexibleDashboardService} from 'src/app/shared/services/flexibledashboard.service';

@Component({
  selector: 'app-sharedashboard',
  templateUrl: './sharedashboard.component.html',
  styleUrls: ['./sharedashboard.component.scss']
})
export class ShareDashboardComponent {
  dashboardList: DashboardLayout[]=[];
  usersList: any[] = [];
  dashboardToShare:string;
  usersToShared:string[];
  dashboardSharedUsers:any[]=[];
  selectedUsers= new FormControl();
  alreadyselecteduser:string[]=[];

  @Output() shareDashboardEvent= new EventEmitter<any>();
  @Output() cancelShareEvent= new EventEmitter<any>();

  constructor(private flexibleDashboardService: FlexibleDashboardService,
    private _snackBar:MatSnackBar) {
    this.dashboardList= this.flexibleDashboardService.getMyDashboards();
    this.flexibleDashboardService.getUsersList().subscribe((users)=>{
      this.usersList=users.filter(user=>user['email']!=null && user['email']!=undefined && user['email']!='');
    });
    
  }

  shareDashboard(formValues: any) {
    const dashboardName = this.dashboardToShare;
    const noOfUsers= this.usersToShared.length;
    for(let userIndex=0;userIndex<noOfUsers;userIndex++){
      const userName = this.usersToShared[userIndex];
      console.log('dashboardName '+dashboardName+' userName '+userName);
      const dashboardSelected = this.dashboardList.
        find((x: { _name: any; }) => x._name == dashboardName)
      this.shareDashboardEvent.emit({dashboardName,userName,userIndex,dashboardSelected})
    }
    this._snackBar.open('Share Dashboard Completed')
    setTimeout(()=>{
     this._snackBar.dismiss();
    },5000)
  }

  dashboardNameSelection(selectedItem:MatSelectChange){
    this.dashboardToShare= selectedItem.value;
    this.selectedUsers.reset();
    this.alreadyselecteduser=[];
    const filteredDashboard = this.dashboardList.find((x: { [x: string]: any; })=>x['_name']==this.dashboardToShare)
    if(filteredDashboard!=undefined){
     this.dashboardSharedUsers=filteredDashboard._sharedUsers.filter((x: any)=>x['name']!=null);
     for(let i=0;i<this.dashboardSharedUsers.length;i++){
      this.alreadyselecteduser.push(this.dashboardSharedUsers[i].name);
     }
     for(let i=0;i<this.alreadyselecteduser.length;i++){
      console.log('selected user '+this.alreadyselecteduser[i]);
     }
     this.selectedUsers.setValue(this.alreadyselecteduser);
    }
  }

  dashboardUserSelection(selectedItem:MatSelectChange){
    this.usersToShared= selectedItem.value;
  }
  
  clearForm() {
    this.cancelShareEvent.emit();
    this._snackBar.open('Share Dashbaord Cancelled')
    setTimeout(()=>{
     this._snackBar.dismiss()
    },5000)
  }
  isDropdownClosed = false;

  onDropdownClosed() {
    this.isDropdownClosed = true;
  }

  isDashboardDropdownClosed = false;

  onUserDropdownClosed() {
    this.isDashboardDropdownClosed = true;
  }

}
