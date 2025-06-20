import { Component, Input, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from 'src_old/app/shared/services/auth.service';

@Component({
  selector: 'app-verify-mobile',
  templateUrl: './verify-mobile.component.html',
  styleUrls: ['./verify-mobile.component.scss'],
})
export class VerifyMobileComponent implements OnInit {
  @Input() verificationId = ''; // decorate the property with @Input()

  otpForm!: FormGroup;
  isLoading = false;
  errorMessage!: string;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.otpForm = this.fb.group({
      otp: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  async onSubmit() {
    try {
      this.otpForm.disable();
      const otp = this.otpForm.value.otp;
      console.log('OTP', otp);
      this.authService.isRegistration = true;
      await this.authService.verifyMobileOTP(this.verificationId, otp);
    } catch (error) {
      console.log('Error verifying OTP');
      this.otpForm.enable();
    }

    // this.isLoading = true;
    // this.authService.verifyMobileOTP(otp).subscribe(
    //   () => {
    //     this.isLoading = false;
    //     this.router.navigate(['/dashboard']);
    //   },
    //   (error:any) => {
    //     this.isLoading = false;
    //     this.errorMessage = error.message;
    //   }
    // );
  }
}
