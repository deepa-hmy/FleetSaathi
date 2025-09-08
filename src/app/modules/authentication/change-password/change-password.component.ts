import { Component } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/shared/services/auth.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';

@Component({
  selector: 'app-change-password',
  templateUrl: './change-password.component.html',
  styleUrls: ['./change-password.component.scss']
})
export class ChangePasswordComponent {
  changePassword: FormGroup;
  showForm = true;

  constructor(
    public fb: FormBuilder,
    public router: Router,
    public authService: AuthService,
    public toasterService: ToasterService,
    public backendService: BackendService,
    public auth: Auth
  ) {
    this.changePassword = this.fb.group({
      email: [
        null,
        Validators.compose([
          Validators.required,
          Validators.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/),
        ]),
      ],
      newPassword: [
        null,
        Validators.compose([Validators.required]),
      ],
      confirmPassword: [
        null,
        Validators.compose([Validators.required]),
      ],
    });
  }

  ngOnInit(): void {
    // console.log('ngOnInit');
    const user = this.auth.currentUser;
    console.log("user",user)
    console.log("user.email",user?.email)

    this.changePassword.patchValue({email:user?.email})
  }

  async submitForm() {
    try {
      const formData = this.changePassword.value;
      console.log('formData', formData);
      const restPass = await this.authService.changePassword(formData.newPassword);
      console.log('restPass', restPass);
    } catch (error) {
      console.log('Error fetching user:', error);
      this.toasterService.showToasterWithAction(
        'User with this email does not exists',
        'Ok'
      );
    }
  }

  navigateTo(route: string) {
    this.router.navigate(['/' + route]);
  }
}
