import { Component, OnInit } from '@angular/core';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { CustomizerSettingsService } from 'src/app/components/customizer-settings/customizer-settings.service';
import { UserProfileFormComponent } from './user-profile-form/user-profile-form.component';
import { UserProfileService } from './user-profile.service';
import { DocumentData } from '@angular/fire/firestore';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { AuthService } from 'src/app/shared/services/auth.service';

@Component({
  selector: 'app-user-profile',
  templateUrl: './user-profile.component.html',
  styleUrls: ['./user-profile.component.scss'],
})
export class UserProfileComponent implements OnInit {
  // @ViewChild('chart') chart: ChartComponent;
  // public chartOptions: Partial<ChartOptions>;

  userData: any;
  uid: string;

  constructor(
    public dialog: MatDialog,
    public themeService: CustomizerSettingsService,
    public profileServidce: UserProfileService,
    public toasterService: ToasterService,
    private authService: AuthService
  ) {
    // this.chartOptions = {
    //   series: [50],
    //   chart: {
    //     height: 110,
    //     width: 110,
    //     offsetX: 2.5,
    //     type: 'radialBar',
    //     sparkline: {
    //       enabled: true,
    //     },
    //   },
    //   colors: ['#00B69B'],
    //   plotOptions: {
    //     radialBar: {
    //       startAngle: -120,
    //       endAngle: 120,
    //       dataLabels: {
    //         name: {
    //           show: false,
    //         },
    //         value: {
    //           offsetY: 3,
    //           fontSize: '14px',
    //           fontWeight: '700',
    //         },
    //       },
    //     },
    //   },
    // };
  }

  ngOnInit(): void {
    this.uid = this.authService.userSubject.getValue()?.uid as string;
    this.fetchProfile();
  }

  fetchProfile() {
    this.profileServidce
      .getUserProfile(this.uid)
      .then((u: DocumentData | null) => {
        if (!u) {
          this.toasterService.error('User not found');
          return;
        }
        console.log('USER PROFILE:', u);
        this.userData = u;
        // this.docMasterForm.patchValue(vtm as any);
        // this.hasChange = false;
      });
  }

  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    //open vehicly type master form dialog
    //if mobile then open router link instead of dialog

    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.width = '90vw';
    // dialogConfig.height = '100vh';
    dialogConfig.maxWidth = '90vw';
    // dialogConfig.maxHeight = '100vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      id: this.uid,
    };

    const dialogRef = this.dialog.open(UserProfileFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`User Profile Form Dialog result: ${result}`);
      this.fetchProfile();
    });
  }

  toggleTheme() {
    this.themeService.toggleTheme();
  }

  toggleCardBorderTheme() {
    this.themeService.toggleCardBorderTheme();
  }

  toggleCardBorderRadiusTheme() {
    this.themeService.toggleCardBorderRadiusTheme();
  }

  toggleRTLEnabledTheme() {
    this.themeService.toggleRTLEnabledTheme();
  }
}
