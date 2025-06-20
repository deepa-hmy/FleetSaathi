import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  templateUrl: './confirm-dialog.component.html',
  styleUrls: ['./confirm-dialog.component.scss']
})
export class ConfirmDialogComponent {

  @Output() confirmDeleteEvent:EventEmitter<boolean>= new EventEmitter<boolean>()
  @Input() confirmMessage:string='';
  
  confirmDelete(){
   this.confirmDeleteEvent.emit(true)
  }

  close(){
   this.confirmDeleteEvent.emit(false)
  }

}
