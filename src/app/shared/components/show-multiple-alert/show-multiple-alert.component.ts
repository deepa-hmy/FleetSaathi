import {Component, Inject} from '@angular/core';
import {MAT_SNACK_BAR_DATA, MatSnackBarRef} from "@angular/material/snack-bar";

interface NotificationData{
  messages:string[];
  duration:number;
}
@Component({
  selector: 'app-show-multiple-alert',
  templateUrl: './show-multiple-alert.component.html',
  styleUrls: ['./show-multiple-alert.component.scss']
})


export class ShowMultipleAlertComponent {
    messages: string[] = [];

    constructor(public snackBarRef: MatSnackBarRef<ShowMultipleAlertComponent>,
                @Inject(MAT_SNACK_BAR_DATA) public data: NotificationData) {
        this.messages = this.data.messages;
    }

   public removeMessage(message: string) {
        this.messages.splice(this.messages.indexOf(message), 1);
        if (this.messages.length === 0) {
            this.snackBarRef.dismiss();
        }
    }
}


