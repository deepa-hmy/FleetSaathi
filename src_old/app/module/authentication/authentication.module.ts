import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { AuthenticationRoutingModule } from './authentication-routing.module';
import { AuthenticationComponent } from './authentication.component';
import { RegisterComponent } from './register/register.component';
import { ForgotPasswordComponent } from './forgot-password/forgot-password.component';
import { SharedModule } from '../../shared/shared.module';
import { LoginComponent } from './login/login.component';
import { VerifyMobileComponent } from './verify-mobile/verify-mobile.component';

@NgModule({
  declarations: [
    AuthenticationComponent,
    RegisterComponent,
    ForgotPasswordComponent,
    LoginComponent,
    VerifyMobileComponent,
  ],
  imports: [CommonModule, AuthenticationRoutingModule, SharedModule],
})
export class AuthenticationModule {}
