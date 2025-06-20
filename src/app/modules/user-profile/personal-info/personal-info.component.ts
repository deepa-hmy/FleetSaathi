import { Component, Input } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { CustomizerSettingsService } from 'src/app/components/customizer-settings/customizer-settings.service';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { AuthService } from 'src/app/shared/services/auth.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Component({
  selector: 'app-personal-info',
  templateUrl: './personal-info.component.html',
  styleUrls: ['./personal-info.component.scss'],
})
export class PersonalInfoComponent {
  @Input() userData: any; // decorate the property with @Input()

  constructor(
    public themeService: CustomizerSettingsService,
    public authService: AuthService,
    public toasterService: ToasterService,
    public dialog: MatDialog
  ) {}

  toggleTheme() {
    this.themeService.toggleTheme();
  }
  resetPass() {
    //show confirmation dialog
    const enterAnimationDuration = '225ms';
    const exitAnimationDuration = '225ms';
    const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '350px',
      enterAnimationDuration,
      exitAnimationDuration,
      data: {
        title: 'Confrim Password Reset',
        message: 'Email will be sent to you with link to reset password',
        confirmButtonText: 'Continue',
        cancelButtonText: 'Cancel',
      },
    });
    consfirmDialogRef.afterClosed().subscribe((result: any) => {
      console.log(`Dialog result: ${result}`);
      if (result) {
        this.authService
          .forgotPassword(this.userData?.email)
          .then(res => {
            console.log('restPass mail sent');
            this.toasterService.success('Password reset email sent');
          })
          .catch(err => {
            console.log('resetPass', err);
            this.toasterService.showToasterWithAction(
              'Unable to reset password',
              'Ok'
            );
          });
      }
    });
  }
}
