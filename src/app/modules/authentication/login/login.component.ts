import { Component } from '@angular/core';
import { CustomizerSettingsService } from '../../../components/customizer-settings/customizer-settings.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from 'src/app/shared/services/auth.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { collection, doc, Firestore, setDoc, updateDoc, } from '@angular/fire/firestore';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent {
  enableLogin: boolean = false;
  hide = true;
  loginForm: FormGroup;
  userdata: any;
  datenew: any;
  renewalDays: number;
  constructor(
    public themeService: CustomizerSettingsService,
    private fb: FormBuilder,
    private authService: AuthService,
    private toasterService: ToasterService,
    private db: Firestore
  ) {
    this.loginForm = this.fb.group({
      email: [
        null,
        Validators.compose([Validators.required, Validators.email]),
      ],
      password: [
        null,
        Validators.compose([Validators.required, Validators.minLength(6)]),
      ],
    });
  }

  login() {
    this.getdata().then(res => {
      //console.log('userData',this.userdata);
      if (this.userdata != undefined) {
        if (this.enableLogin === true) {
          this.authService
            .loginWithEmail(this.loginForm.value.email, this.loginForm.value.password)
            .then(async res => {
              await this.authService.getUserLocation(true,this.authService.userSubject.getValue()?.uid);
              console.log("res log din", res);
              console.log("this.authService.userSubject.getValue()", this.authService.userSubject.getValue());
              const objdata = this.userdata;
              const obj = objdata.user;
              const AID = objdata.AID;
              console.log(AID)
              localStorage.setItem('AID', AID);
              localStorage.setItem('AccountuserID', obj['userID']);
              localStorage.setItem('ExpiryDate', obj['expiryDate']);
              this.toasterService.success('Welcome back!');
            })
            .catch(err => {
              console.log('err', err);
              console.log('err.code', err?.code);
              let errMsg = '';
              switch (err.code) {
                case 'auth/invalid-email':
                  errMsg = 'Invalid email or password.';
                  break;
                case 'auth/missing-email':
                  errMsg = 'Invalid email or password.';
                  break;
                case 'auth/user-disabled':
                  errMsg = 'User disabled.';
                  break;
                case 'auth/user-not-found':
                  errMsg = 'Invalid email or password.';
                  break;
                case 'auth/wrong-password':
                  errMsg = 'Invalid email or password.';
                  break;
                case 'auth/invalid-login-credentials':
                  errMsg = 'Invalid email or password.';
                  break;
                default:
                  errMsg = 'Something went wrong. Please try again later.';
                  break;
              }
              this.toasterService.showToaster(errMsg);
            });
        } else {
          this.toasterService.error('accounts grace period expired');
        }
      }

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


  async getdata() {
    try {
      console.log("this.loginForm.value",this.loginForm.value);
      await this.authService.addUser(this.loginForm.value.email)
        .then(res => {
          console.log("res.data",res) 
          if (!res.data || Object.keys(res.data).length === 0 || (res.data as any).error == "Account not found"){ 
            this.toasterService.showToaster("User Not Exist With This Email");
            return;
          }  
          this.userdata = res.data;
          const objdata = this.userdata;
          const obj = objdata.user;
          //console.log('date',obj['expiryDate']);

          if (obj.expiryDate != undefined) {
            let seconds = obj['expiryDate']['_seconds'];
            let nanoseconds = obj['expiryDate']['_nanoseconds'];
            let today = new Date();
            let expirydate = new Date(seconds * 1000 + nanoseconds / 1000000);
            this.renewalDays = Math.floor((Date.UTC(expirydate.getFullYear(), today.getMonth(), today.getDate()) - Date.UTC(today.getFullYear(), expirydate.getMonth(), expirydate.getDate())) / (1000 * 60 * 60 * 24));
            console.log(this.renewalDays);
            if (this.renewalDays < 0) {
              this.renewalDays = this.renewalDays * -1;
            }
            if (new Date(expirydate) > new Date(today) || this.renewalDays === 0 && this.renewalDays <= 50) {

              console.log("within expiry");
              this.enableLogin = true;
            }
            else if (new Date(expirydate) < new Date(today)) {
              this.renewalDays = 7 - this.renewalDays;
              // console.log(this.renewalDays);  
              if (this.renewalDays >= 2 && this.renewalDays <= 7) {
                console.log("grace period between 2 to 7 days left");
                this.enableLogin = true;
              }
              else if (this.renewalDays > 0 && this.renewalDays <= 1) {
                console.log("grace period 1 day left");
                this.enableLogin = true;
              }
              else {
                this.enableLogin = false;
              }

            }
          }

        });
    }
    catch (e) {
      console.log('error while fetching expiry data', e);
      throw new Error('error while fetching expiry data');
    }

  }




}
