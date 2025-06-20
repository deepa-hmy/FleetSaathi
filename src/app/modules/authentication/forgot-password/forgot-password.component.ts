import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { co } from '@fullcalendar/core/internal-common';
import { AuthService } from 'src/app/shared/services/auth.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.scss'],
})
export class ForgotPasswordComponent implements OnInit {
  passForm: FormGroup;
  showForm = true;

  constructor(
    public fb: FormBuilder,
    public router: Router,
    public authService: AuthService,
    public toasterService: ToasterService,
    public backendService: BackendService
  ) {
    this.passForm = this.fb.group({
      email: [
        null,
        Validators.compose([Validators.required, Validators.email]),
      ],
    });
  }

  ngOnInit(): void {
    console.log('ForgotPasswordComponent ngOnInit');
  }

  async submitForm(form: FormGroup) {
    try {
      const email = form.getRawValue().email;
      console.log('email', email);
      // const userExists = await this.backendService.checkUserExists(email);
      // if (!userExists) {
      //   this.toasterService.showToasterWithAction(
      //     'User with this email does not exists',
      //     'Ok'
      //   );
      //   return false;
      // }
      const restPass = await this.authService.forgotPassword(email);
      console.log('restPass', restPass);
      this.toasterService.success('Password reset email sent');
      return true;
    } catch (error) {
      console.log('Error fetching user:', error);
      // this.toasterService.showToasterWithAction('Error fetching user', 'Ok');
      // return false;
      this.toasterService.showToasterWithAction(
        'User with this email does not exists',
        'Ok'
      );
      return false;
    }
  }

  navigateTo(route: string) {
    this.router.navigate(['/' + route]);
  }
}
