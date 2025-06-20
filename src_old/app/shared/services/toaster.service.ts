import { Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({ providedIn: 'root' })
export class ToasterService {
  constructor(private snackbar: MatSnackBar) {}

  showToaster(message: string) {
    this.snackbar.open(message, undefined, { duration: 3000 });
  }

  showToasterWithAction(message: string, action: string) {
    this.snackbar.open(message, action);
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
    });
  }

  success(message: string) {
    return this.snackbar.open(message, undefined, {
      panelClass: ['snackbar-success'],
    });
  }

  info(message: string) {
    return this.snackbar.open(message, undefined, {
      panelClass: ['snackbar-info'],
    });
  }
}
