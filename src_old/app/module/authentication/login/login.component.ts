import {
  Component,
  ElementRef,
  Inject,
  Renderer2,
  ViewChild,
} from '@angular/core';
import { RecaptchaVerifier } from '@angular/fire/auth';
import { AuthService } from 'src_old/app/shared/services/auth.service';
import { WindowService } from 'src_old/app/shared/services/window.service';
import { DOCUMENT } from '@angular/common';

let grecaptcha: any;

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent {
  email!: string;
  password!: string;
  error!: string;
  phoneNumber!: string;
  verificationId!: string;
  verificationCode!: string;
  recaptchaWidgetId!: any;
  grecaptcha!: any;

  windowRef: any;

  constructor(
    private authService: AuthService,
    private win: WindowService,
    private renderer: Renderer2,
    @Inject(DOCUMENT) document: Document
  ) {}

  ngOnInit() {
    this.windowRef = this.win.windowRef;
    this.setRecaptcha();
  }

  loginWithEmail() {
    this.authService
      .loginWithEmail(this.email, this.password)
      .then(() => {
        // User is logged in
      })
      .catch((error: { message: string }) => {
        this.error = error.message;
      });
  }

  async setRecaptcha() {
    const el = document.getElementById('recaptcha-container');
    if (el) {
      el.remove();
    }

    this.createRecaptchaContainer();
    this.windowRef.recaptchaVerifier = new RecaptchaVerifier(
      'recaptcha-container',
      {
        size: 'invisible',
        callback: (response: any) => {
          // reCAPTCHA solved, allow signInWithPhoneNumber.
          console.log('reCaptha response:', response);
          // this.loginWithMobile();
        },
      },
      this.authService.auth
    );
    this.recaptchaWidgetId = await this.windowRef.recaptchaVerifier.render();
  }

  createRecaptchaContainer() {
    // Use Angular's Renderer2 to create the div element
    const recaptchaContainer = this.renderer.createElement('div');
    // Set the id of the div
    this.renderer.setProperty(recaptchaContainer, 'id', 'recaptcha-container');
    // Append the created div to the body element
    this.renderer.appendChild(document.body, recaptchaContainer);

    return recaptchaContainer;
  }

  /**
   * Re-initializes the ReCaptacha widget.
   */
  // resetReCaptcha() {
  //   console.log('grecaptcha', grecaptcha);
  //   this.windowRef.recaptchaVerifier._reset();
  //   if (typeof grecaptcha !== 'undefined'
  //       && typeof this.recaptchaWidgetId !== 'undefined') {
  //     grecaptcha.reset(this.recaptchaWidgetId);
  //   }
  // }

  async loginWithMobile() {
    // verify the phone number with the reCAPTCHA token
    try {
      const appVerifier = this.windowRef.recaptchaVerifier;
      console.log('appVerifier', appVerifier);
      const result = await this.authService.loginWithMobile(
        this.phoneNumber,
        appVerifier
      );
      this.verificationId = result.verificationId;
      this.setRecaptcha();
    } catch (error) {
      console.log('loginWithMobile error', error);
      this.setRecaptcha();
    }
  }

  async verifyMobileOTP() {
    await this.authService.verifyMobileOTP(
      this.verificationId,
      this.verificationCode
    );
    this.setRecaptcha();
  }

  loginWithGoogle() {
    this.authService
      .loginWithGoogle()
      .then(() => {
        // User is logged in
      })
      .catch((error: { message: string }) => {
        this.error = error.message;
      });
  }

  loginWithFacebook() {
    this.authService
      .loginWithFacebook()
      .then(result => {
        // User is logged in
        // The signed-in user info.
      })
      .catch((error: { message: string }) => {
        this.error = error.message;
      });
  }
}
