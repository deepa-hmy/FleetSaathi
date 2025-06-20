import { Component, Inject, OnInit, Renderer2 } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { UserAccount } from 'src_old/app/shared/interfaces/userAccount';
import { RecaptchaVerifier } from '@angular/fire/auth';
import { AuthService } from 'src_old/app/shared/services/auth.service';
import { WindowService } from 'src_old/app/shared/services/window.service';
import { DOCUMENT } from '@angular/common';
import { MomentDateAdapter } from '@angular/material-moment-adapter';
import {
  DateAdapter,
  MAT_DATE_FORMATS,
  MAT_DATE_LOCALE,
} from '@angular/material/core';
import { Observable, map, startWith } from 'rxjs';

export const MY_FORMATS = {
  parse: {
    dateInput: 'DD-MM-YYYY',
  },
  display: {
    dateInput: 'DD-MMM-YYYY',
    monthYearLabel: 'MMM YYYY',
    dateA11yLabel: 'LL',
    monthYearA11yLabel: 'MMMM-YYYY',
  },
};

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class RegisterComponent implements OnInit {
  registrationForm!: FormGroup;
  today = new Date();
  twoCenturiesAgo = new Date();
  formSubmitted: boolean;
  verificationId!: string;
  verificationCode!: string;
  recaptchaWidgetId!: any;
  windowRef: any;

  mhDistricts = [
    'Ahmednagar',
    'Akola',
    'Amravati',
    'Aurangabad',
    'Beed',
    'Bhandara',
    'Buldhana',
    'Chandrapur',
    'Dhule',
    'Gadchiroli',
    'Gondia',
    'Hingoli',
    'Jalgaon',
    'Jalna',
    'Kolhapur',
    'Latur',
    'Mumbai City',
    'Mumbai Suburban',
    'Nagpur',
    'Nanded',
    'Nandurbar',
    'Nashik',
    'Osmanabad',
    'Palghar',
    'Parbhani',
    'Pune',
    'Raigad',
    'Ratnagiri',
    'Sangli',
    'Satara',
    'Sindhudurg',
    'Solapur',
    'Thane',
    'Wardha',
    'Washim',
    'Yavatmal',
  ];
  filteredDistricts!: Observable<string[]>;

  // showContactsForm:boolean = true;
  // showEventsForm: boolean = true;
  // imageUploaded: boolean = false;
  // refId: any;
  // invId: any;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    public router: Router,
    private route: ActivatedRoute,
    private win: WindowService,
    private renderer: Renderer2,
    @Inject(DOCUMENT) document: Document
    // public toasterService: ToasterService,
    // private inviteService: InvitationService,
    // private contact: ContactsService,
    // private eventService: EventService
  ) {
    this.formSubmitted = false;
    this.twoCenturiesAgo.setFullYear(this.today.getFullYear() - 200);
    this.registrationForm = this.fb.group({
      profile: this.fb.group({
        firstName: [null, Validators.compose([Validators.required])],
        lastName: [null, Validators.compose([Validators.required])],
        // dob: [null, Validators.compose([Validators.required])],
        // email: [null, Validators.compose([Validators.required, Validators.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)])],
        // gender: [null, Validators.compose([Validators.required])],
        // password: [null, Validators.compose([Validators.required, Validators.minLength(5)])],
        phone: [
          null,
          Validators.compose([
            Validators.required,
            Validators.pattern(/^\d{10}$/),
          ]),
        ],
        district: [
          null,
          Validators.compose([
            Validators.required,
            this.requireMatch.bind(this),
          ]),
        ],
        // description: [null, Validators.compose([Validators.required])],
        // image: [null],
        // imageFile: [null]
      }),
    });
  }

  ngOnInit(): void {
    this.windowRef = this.win.windowRef;
    this.setRecaptcha();
    this.filteredDistricts = this.registrationForm
      .get('profile.district')!
      .valueChanges.pipe(
        startWith(''),
        map(value => this._filter(value || ''))
      );

    this.route.queryParams.subscribe(params => {
      // this.refId = params['refId'];
      // this.invId = params['invId'];
      // console.log('refId',this.refId);
      // console.log('invId',this.invId);
      // console.log('invId',!!this.invId);
    });
    // throw new Error('Method not implemented.');
  }

  private _filter(value: string): string[] {
    const filterValue = value.toLowerCase();

    return this.mhDistricts.filter(option =>
      option.toLowerCase().includes(filterValue)
    );
  }

  private requireMatch(control: FormControl): ValidationErrors | null {
    const selection: any = control.value;
    if (
      selection &&
      this.mhDistricts &&
      this.mhDistricts.findIndex(
        item => selection.toLowerCase() === item.toLowerCase()
      ) < 0
    ) {
      return { requireMatch: true };
    }
    return null;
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

  async submitRegistrationForm(form: FormGroup) {
    try {
      form.disable();
      console.log('submit registration form:', form.getRawValue());
      form.value.profile.phoneNumber = '+91' + form.get('profile.phone')?.value;
      form.value.profile.uid = this.authService.userSubject.value?.uid;
      delete form.value.profile.phone;
      // form.value.profile.dob = form.value.profile.dob.format('DD-MM-YYYY');;
      const appVerifier = this.windowRef.recaptchaVerifier;
      const result = await this.authService.loginWithMobile(
        form.value.profile.phoneNumber,
        appVerifier
      );
      this.verificationId = result.verificationId;
      this.authService.registrationData = form.value.profile;
      this.formSubmitted = true;
    } catch (error) {
      console.log('submit registration form error:', error);
      form.enable();
      this.setRecaptcha();
    }

    // let registered = await this.authService.registerUserWithEmail(form.value.profile as UserAccount);
    // if(registered) this.formSubmitted = true;
    // this.toasterService.showLoader('Registering...');
    // this.authService.register(form)
    //   .then(() => {
    //     console.log('user registered');
    //     // invite contacts
    //     if(form.getRawValue().contacts?.length > 0){
    //       this.inviteService.inviteContacts(form.getRawValue().contacts)
    //     }

    //     // add events
    //     this.eventService.addEvent('Birth Day', form.getRawValue()?.profile?.dob);
    //     if(form.getRawValue().events?.length > 0){
    //       console.log('bday', form.getRawValue().events);
    //       form.getRawValue().events.forEach((event:{name:string,date:Date}) => {

    //         this.eventService.addEvent(event.name,event.date);

    //       });
    //     }

    //     //connecting by refId and invId for now, later there will be separte logic for both
    //     if(!!this.invId || !!this.refId){
    //       console.log('connecting');
    //       this.contact.connectUsersByInvite(this.refId,this.invId)
    //     }

    //     this.toasterService.showToaster("Registraion Successfull!");
    //     // this.navigateTo('home');
    //   })
    //   .catch((_e: FirebaseError) => {
    //     console.log('Error registering user',_e);
    //     if(_e.code == 'auth/email-already-in-use'){
    //       this.toasterService.showToaster('User with email already exists. Try signin in');
    //     }
    //     else {
    //       this.toasterService.showToaster('Error registering user');
    //      }
    //   });
  }

  navigateTo(route: string) {
    this.router.navigate(['/' + route]);
  }
}
