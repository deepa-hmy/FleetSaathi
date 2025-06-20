import { CompanyMaster } from 'src/app/shared/interfaces/company-master';
import { CompanyMasterService } from './company-master.service';
import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  ViewChild,
} from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { DocumentData } from '@angular/fire/firestore';
import {
  FormGroup,
  FormBuilder,
  Validators,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { LocationMasterService } from '../location-master/location-master.service';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import {
  MomentDateAdapter,
  MAT_MOMENT_DATE_ADAPTER_OPTIONS,
} from '@angular/material-moment-adapter';
import {
  MAT_DATE_LOCALE,
  MAT_DATE_FORMATS,
  DateAdapter,
} from '@angular/material/core';
import * as moment from 'moment';
import { MatInput } from '@angular/material/input';
import { UtilityService } from 'src/app/shared/services/utility.service';
import { MatDatepickerInputEvent } from '@angular/material/datepicker';
import { map, startWith, switchMap } from 'rxjs';
import { ValidationService } from 'src/app/shared/services/validation.service';
export const MY_FORMATS = {
  parse: {
    dateInput: 'DD/MM/YYYY',
  },
  display: {
    dateInput: 'DD/MM/YYYY',
    monthYearLabel: 'MMM YYYY',
  },
};
@Component({
  selector: 'app-company-master',
  templateUrl: './company-master.component.html',
  styleUrls: ['./company-master.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class CompanyMasterComponent {
  @HostListener('keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
    }
  }
  action: string;
  showLoader = false;
  cmForm: FormGroup;
  hasChange: boolean;
  filesToUpload: { [k: string]: any } = {};
  enableCreateButton = true;
  data: any;
  id = `5zJa1iy83rEv30mwiMk2`;
  options: any[] = [];
  @ViewChild('firstInput') firstInput: ElementRef;
  websitePattern =
    /^(http:\/\/www\.|https:\/\/www\.|http:\/\/|https:\/\/)?[a-zA-Z0-9]+([.-]?[a-zA-Z0-9]+)*\.[a-zA-Z]{2,5}(:[0-9]{1,5})?(\/.*)?$/;
  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<any>,
    public cmService: CompanyMasterService,
    public lmService: LocationMasterService,
    public utilityService: UtilityService,
    public dialog: MatDialog,
    // @Inject(MAT_DIALOG_DATA) public data: any
    private cdRef: ChangeDetectorRef,
    private validationService: ValidationService,
  ) {
    setTimeout(() => {
      this.firstInput?.nativeElement.focus({ preventScroll: true });
    }, 200);
    this.lmService.cityStateLists$.subscribe(data => {
      this.options = data;
    });
    this.action = 'create';
    this.hasChange = false;
  }


  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    this.cmForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
    this.cmService.getCompanyMaster(this.id).then((cm: DocumentData | null) => {
      console.log('form data of cm', cm);
      if (!cm) {
        return;
      }
      this.formatDates(cm);
      this.cmForm.patchValue(cm as any);

      if (cm && cm['city']) {
        this.cmForm.patchValue({ city: cm['city'] });
        this.cmForm.patchValue({ state: cm['state'] });
      }
      this.cdRef.markForCheck();
      // console.log('get form data', this.cmForm.value, this.cmForm.valid);
      for (const control in this.cmForm.controls) {
        // eslint-disable-next-line no-prototype-builtins
        if (this.cmForm.controls.hasOwnProperty(control)) {
          console.log(control, this.cmForm.controls[control].valid);

          // If the control is invalid, you can also inspect the specific errors
          if (!this.cmForm.controls[control].valid) {
            console.log('invalid', this.cmForm.controls[control].errors);
          }
        }
      }
      this.hasChange = false;
    });
  }


  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngOnInit(): void {
    this.cmForm = this.fb.group({
      companyName: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(50)]),
      ],
      printingName: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(50)]),
      ],
      companyLogo: [null, Validators.compose([Validators.required])],
      address: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(200)]),
      ],
      state: [null, Validators.compose([Validators.required])],
      // this.validateCity.bind(this)
      city: [
        null,
        Validators.compose([Validators.required]),
      ],
      pincode: [
        null,
        Validators.compose([
          Validators.required,
          Validators.pattern(/^\d{6}$/),
        ]),
      ],
      primaryContactNumber: [
        null,
        Validators.compose([
          Validators.required,
          Validators.pattern(/^\d{10,}$/),
        ]),
      ],
      alternateContactNumber: [
        null,
        Validators.compose([Validators.pattern(/^\d{10,}$/)]),
      ],
      registeredEmailId: [
        null,
        Validators.compose([
          Validators.required,
          Validators.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/),
        ]),
      ],
      alternateEmailId: [
        null,
        Validators.compose([
          Validators.pattern(/^(?:[^\s@]+@[^\s@]+\.[^\s@]+)?$/),
        ]),
      ],
      website: [
        null,
        Validators.compose([Validators.pattern(this.websitePattern)]),
      ],
      gstNumber: [
        null,
        Validators.compose([
          Validators.pattern(
            /^(?:[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1})?$/
          ),
        ]),
      ],
      gstWEF: [null, [this.customDateValidator.bind(this)]],
      panNumber: [
        null,
        Validators.compose([
          Validators.pattern(/^(?:[A-Z]{5}[0-9]{4}[A-Z]{1})?$/),
        ]),
      ],
      tanNumber: [
        null,
        Validators.compose([
          Validators.pattern(/^(?:[A-Z]{4}[0-9]{5}[A-Z]{1})?$/),
        ]),
      ],
      professionalTaxNumber: [
        null,
        Validators.compose([Validators.pattern(/^(?:[0-9]{11}P)?$/)]),
      ],
      cinNumber: [
        null,
        Validators.compose([
          Validators.pattern(
            /^(?:([LUu]{1})([0-9]{5})([A-Za-z]{2})([0-9]{4})([A-Za-z]{3})([0-9]{6}))?$/
          ),
        ]),
      ],
      providentFundNumber: [
        null,
        Validators.compose([
          Validators.pattern(
            /^(?:[A-Z]{2}[\s/]?[A-Z]{3}[\s/]?[0-9]{7}[\s/]?[0-9]{3}[\s/]?[0-9]{7})?$/
          ),
        ]),
      ],
      esicNumber1: [
        null,
        Validators.compose([
          Validators.pattern(
            /^(?:(\d{2})[-–\s]?(\d{2})[-–\s]?(\d{1,6})[-–\s]?(\d{3})[-–\s]?(\d{4}))?$/
          ),
        ]),
      ],
      esicNumber2: [
        null,
        Validators.compose([
          Validators.pattern(
            /^(?:(\d{2})[-–\s]?(\d{2})[-–\s]?(\d{1,6})[-–\s]?(\d{3})[-–\s]?(\d{4}))?$/
          ),
        ]),
      ],
    });

    if (this.cmForm) {
      const companyNameControl = this.cmForm.get('companyName');
      const printingNameControl = this.cmForm.get('printingName');
      const cityControl = this.cmForm.get('city');
      if (companyNameControl && printingNameControl) {
        companyNameControl &&
          companyNameControl.valueChanges &&
          companyNameControl.valueChanges.subscribe(companyName => {
            printingNameControl.setValue(companyName);
          });
      }
      if (cityControl) {
        console.log("valuechanges of cityControl");
        // this.cmForm.get('state')?.disable();
        // cityControl.valueChanges.subscribe((city: any) => {
        //   this.onSelectCityChange(city);
        // });

        cityControl.valueChanges.subscribe(city => {
          this.lmService.cityStateLists$.subscribe(data => {
            this.options = this.filterOptions(data, city);
          });
        })
      

      }
    }

  }



  onDateChange(event: MatDatepickerInputEvent<Date>): void {
    console.log('event', event);
    this.cmForm.get('gstWEF')?.setValue(event.value);
  }

  onChange(event: any) {
    this.cmForm.controls['printingName'].setValue(event.target.value);
  }

  uploadImage(event: any, key: string) {
    if (event.target.files && event.target.files[0]) {
      const ctrl = this.cmForm.controls['companyLogo'];
      const name = 'companyLogo';
      const file: File = event.target.files[0];
      this.filesToUpload[name] = { name: name, file: file };
      const myReader: FileReader = new FileReader();

      myReader.readAsDataURL(file);

      myReader.onload = e => {
        ctrl.setValue(myReader.result);
        this.cdRef.detectChanges();
      };
    }
  }

  validateCity(control: { value: any }) {
    console.log('control', control, this.options);
    if (this.options.includes(control.value)) {
      return null;
    }
    const matchingOption = this.options.find(
      option => option['city'] === control.value
    );
    // Check if a matching option was found
    if (matchingOption) {
      console.log('Matching option found:', matchingOption);
      return null;
    } else {
      console.log('No matching option found');
      return { invalidCity: true };
    }
  }

  triggerFile(fileInput: HTMLElement) {
    fileInput.click();
  }

  submitForm() {
    if (!this.id) {
      this.create();
    } else {
      this.update();
    }
  }

  formatDates(cm: any) {
    if (cm!['gstWEF']) {
      cm!['gstWEF'] = cm!['gstWEF'].toDate();
    }
  }

  customDateValidator = (control: AbstractControl): ValidationErrors | null => {
    const DATE_FORMAT = 'D/M/YYYY';
    const inputValue = control.value;
    if (!inputValue) return null;
    const isValid = moment(inputValue, DATE_FORMAT, true).isValid();
    console.log('controlValue', inputValue, isValid);
    return isValid ? null : { invalidDate: { value: inputValue } };
  };

  create() {
    this.convertMomentToDate(this.cmForm.value);
    this.cmService
      .createCompanyMaster(<CompanyMaster>this.cmForm.value)
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.resetForm();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  update() {
    this.convertMomentToDate(this.cmForm.value);
    this.cmService
      .updateCompanyMaster(this.id, <CompanyMaster>this.cmForm.value)
      .then(success => {
        this.showLoader = false;
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  resetForm() {
    this.cmForm.reset();
  }

  convertMomentToDate(obj: any) {
    for (const prop in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, prop)) {
        if (obj[prop] instanceof moment) {
          obj[prop] = obj[prop].toDate();
        } else if (typeof obj[prop] === 'object') {
          this.convertMomentToDate(obj[prop]);
        }
      }
    }
  }

  getCropImage(event: any) {
    this.cmForm.patchValue({ companyLogo: event });
  }

  onlyNumericInput(event: any): void {
    const inputElement = event.target;
    const inputValue = inputElement.value;
    const numericValue = inputValue.replace(/[^0-9.]/g, ''); // Remove non-numeric characters
    inputElement.value = numericValue;
  }

  preventSpecialCharacter(event: any): void {
    const inputElement = event.target;
    const inputValue = inputElement.value;
    const numericValue = inputValue.replace(/[^a-zA-Z0-9 ]/g, ''); // Remove non-numeric characters
    inputElement.value = numericValue;
  }

  onSelectCityChange(event: any) {
    if (typeof event === 'string') {
      this.lmService.cityStateLists$.subscribe(
        async result => {
          if (result && result.length) {
            const obj: any = await result.find(
              (x: any) => event.toLowerCase() === x.city.toLowerCase()
            );
            const printingNameControl: any = this.cmForm.get('printingName');
            this.cmForm.patchValue({ printingName: printingNameControl.value });
            this.cmForm.patchValue({ state: obj.state });
          }
        },
        err => {
          console.log('err', err);
        }
      );
    }
  }

  filterOptions(options: any[], value: string): any[] {
    console.log('optionsss', options);
    if (value === null) return options;
    const filterValue = value.toLowerCase();
    return options.filter(option =>
      option['city'].toLowerCase().includes(filterValue)
    );
  }

  onOptionSelected(event: MatAutocompleteSelectedEvent): void {
    const tempValue = event.option.value;
    this.cmForm.patchValue({ city: tempValue });
    const obj: any = this.options.find(
      (x: any) => tempValue.toLowerCase() === x.city.toLowerCase()
    );
    this.cmForm.patchValue({ state: obj.state });
  }

  close(status?: string) {
    if (this.action != 'view') {
      //show confirmation dialog
      const enterAnimationDuration = '225ms';
      const exitAnimationDuration = '225ms';
      const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
        width: '350px',
        enterAnimationDuration,
        exitAnimationDuration,
        data: {
          title: 'Are you sure?',
          message: 'Do you want to discard the changes?',
          confirmButtonText: 'Yes',
          cancelButtonText: 'No',
        },
      });
      consfirmDialogRef.afterClosed().subscribe((result: any) => {
        if (result) {
          this.dialogRef.close(status);
        }
      });
    } else {
      this.dialogRef.close(status);
    }
  }

  checkInvalidCategory(value: any, data: any) {
    if (value) {
      const isInvalid = this.validationService.checkInvalidData(value, data);
      if (isInvalid) {
        return true;
      } else {
        return false;
      }
    } else {
      return false;
    }
  }

}
