import { Injectable } from '@angular/core';
import { AbstractControl, ValidationErrors, Validators } from '@angular/forms';
import * as moment from 'moment';

@Injectable({
  providedIn: 'root',
})
export class UtilityService {
  // if (!moment(inputValue, DATE_FORMAT, true).isValid()) {
  //   return { invalidDate: true };
  // }
  // return null;

  dateValidator(control: AbstractControl): ValidationErrors | null {
    const nullValidation = Validators.nullValidator(control);

    if (nullValidation !== null) {
      return nullValidation;
    }

    // const DATE_FORMAT = 'D/M/YYYY';
    // const inputValue = control.value;
    // const isValid = inputValue
    //   ? moment(inputValue, DATE_FORMAT, true).isValid()
    //   : false;
    // console.log('controlValue', inputValue, isValid);
    // return isValid ? null : { invalidDate: true };
    const DATE_FORMAT = 'D/M/YYYY';
    const inputValue = control.value;
    const isValid = moment(inputValue, DATE_FORMAT, true).isValid();

    console.log('controlValue', inputValue, isValid);

    return isValid ? null : { invalidDate: true };
  }
}
