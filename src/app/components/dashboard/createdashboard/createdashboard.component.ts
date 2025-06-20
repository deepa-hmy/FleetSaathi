import { Component, EventEmitter, Output } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-createdashboard',
  templateUrl: './createdashboard.component.html',
  styleUrls: ['./createdashboard.component.scss']
})
export class CreateDashboardComponent {
 @Output() cancelCreateEvent= new EventEmitter<any>();
 @Output() saveDashboardEvent= new EventEmitter<any>();

 constructor(private _snackBar:MatSnackBar){}

 cancelCreate(){
  this.cancelCreateEvent.emit();
  this._snackBar.open('Create dashboard cancelled');
  setTimeout(()=>{
    this._snackBar.dismiss();
  },5000)
 }

 saveDashboard(dashboardName:string){
  this.saveDashboardEvent.emit(dashboardName)
  this._snackBar.open('Create dashboard completed');
  setTimeout(()=>{
    this._snackBar.dismiss();
  },5000)
 }
 
}
