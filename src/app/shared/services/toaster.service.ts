import { Injectable } from '@angular/core';
import { MatSnackBar, MatSnackBarConfig, MatSnackBarRef } from '@angular/material/snack-bar';
import { ShowMultipleAlertComponent } from '../components/show-multiple-alert/show-multiple-alert.component';

@Injectable({ providedIn: 'root' })
export class ToasterService {
  constructor(private snackbar: MatSnackBar) {}  
  // private snackBars: MatSnackBarRef<any>[] = []; // Store references to open snack bars
  private messages: string[] = [];
  private snackBarRef: MatSnackBarRef<ShowMultipleAlertComponent>;
  private snackBarIsDisplayed: boolean = false;

  showToaster(message: string) {
    this.snackbar.open(message, undefined, { duration: 3000 });
  }

  showToasterWithAction(message: string, action: string) {
    this.snackbar.open(message, action, { duration: 5000 });
  }

  showLoader(message: string) {
    this.snackbar.open(message, undefined);
  }

  closeLoader() {
    this.snackbar.dismiss();
  }

  error(message: string) {
    return this.snackbar.open(message, undefined, {
      panelClass: ['snackbar-error'],
      duration: 3000,
    });
  }

  success(message: string) {
    return this.snackbar.open(message, undefined, {
      panelClass: ['snackbar-success'],
      duration: 3000,
    });
  }

  info(message: string) {
    return this.snackbar.open(message, undefined, {
      panelClass: ['snackbar-info'],
      duration: 3000,
    });
  }

  // showNotificationMessage(message: string, action: string = 'Close', duration: number = 5000): void {
  //   const config: MatSnackBarConfig = {
  //     duration: duration,
  //     horizontalPosition: 'end', // Position the snackbar to the right
  //     verticalPosition: 'top', // Position the snackbar at the bottom
  //     panelClass: ['app-notification-success'] // Custom class for additional styling
  //   };

  //   this.snackbar.open(message, action, config);
  // }/
  //show multiple notifications
  public showNotificationMessage(message: string,  duration: number = 10000): void {   
     this.messages.push(message);
    if (!this.snackBarIsDisplayed) {
        this.snackBarRef = this.snackbar.openFromComponent(ShowMultipleAlertComponent, {
            horizontalPosition: 'end',
            verticalPosition: 'top',
            panelClass:['multipleNotification']   ,                       
            data: {
                messages: this.messages,
                duration: duration,
               
            }
        });
        this.snackBarIsDisplayed = true;
    }
    setTimeout(() => {
    if(this.snackBarRef?.instance){
    this.snackBarRef.instance.removeMessage(message)
    }
  },
     duration);
   

    this.snackBarRef.afterDismissed().subscribe(() => {
        this.snackBarIsDisplayed = false;
    });
  
}

 


}
